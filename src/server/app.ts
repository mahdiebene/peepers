import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CustomerType, LeadStatus, LeadTier, PeepersConfig } from '../types.js';
import { saveConfig } from '../config/loader.js';
import { buildConfigFromPreset, listPresets } from '../config/presets.js';
import { geocodeLocation, LocationError } from '../sources/geography.js';
import { CATEGORY_SEARCH_LABEL, findLocalBusinesses } from '../sources/local-business.js';
import { auditSingleWebsiteAsLead, runCustomerScan, selectScanSources } from '../core/engine.js';
import { exportLeadsAsCsv, exportLeadsAsJson, exportLeadsAsMarkdown } from '../exporters/index.js';
import { resolveExaApiKey } from '../sources/exa-buyers.js';
import { createDefaultSourceRegistry, type SourceRegistry } from '../sources/registry.js';
import { PeepersDatabase } from '../storage/database.js';
import { DEMO_LEADS, DEMO_SCAN_RUNS, getDemoStats, queryDemoLeads } from '../storage/demo-data.js';
import { SupabaseLeadStore } from '../storage/supabase-store.js';
import type { LeadQueryFilters, LeadStore } from '../storage/types.js';
import {
  clearAuthCookies,
  createPublicSupabaseClient,
  getAuthRedirectUrl,
  resolveAuthenticatedSession,
  resolveSupabaseEnv,
  setAuthCookies,
  type AuthenticatedUser,
  type SupabaseEnvConfig
} from './auth.js';
import { renderLandingHtml } from './landing.js';
import {
  applySecurityHeaders,
  ExaQuotaTracker,
  getClientIp,
  SlidingWindowLimiter
} from './security.js';
import { renderDashboardHtml } from './ui.js';

export interface DashboardServerOptions {
  config: PeepersConfig;
  configPath: string;
  configured?: boolean;
  db: PeepersDatabase;
  registry?: SourceRegistry;
  logger?: (msg: string) => void;
  supabaseEnv?: SupabaseEnvConfig | null;
  disableRateLimit?: boolean;
}

const VALID_STATUSES = new Set<LeadStatus>(['new', 'saved', 'contacted', 'replied', 'won', 'dismissed']);

const STATIC_ASSETS: Record<string, { file: string; contentType: string }> = {
  '/assets/bg-light.jpg': { file: 'bg-light.jpg', contentType: 'image/jpeg' },
  '/assets/bg-dark.jpg': { file: 'bg-dark.jpg', contentType: 'image/jpeg' },
  '/assets/peepers-logo.svg': { file: 'peepers-logo.svg', contentType: 'image/svg+xml; charset=utf-8' },
  '/assets/peepers-icon.svg': { file: 'peepers-icon.svg', contentType: 'image/svg+xml; charset=utf-8' },
  '/favicon.svg': { file: 'peepers-icon.svg', contentType: 'image/svg+xml; charset=utf-8' }
};

function resolveAssetsDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidate = path.resolve(here, '../../assets');
  if (fs.existsSync(candidate)) return candidate;
  return path.resolve(process.cwd(), 'assets');
}

async function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > 1_000_000) {
      throw new Error('Request body too large');
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {};
  return JSON.parse(text);
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

interface ResolvedWorkspace {
  hostedMode: boolean;
  demoMode: boolean;
  user: AuthenticatedUser | null;
  store: LeadStore | null;
  supabaseStore: SupabaseLeadStore | null;
  config: PeepersConfig;
  configured: boolean;
  scanKey: string;
}

export function createDashboardServer(options: DashboardServerOptions): http.Server {
  let localConfig = options.config;
  let localConfigured = options.configured ?? true;
  const registry = options.registry ?? createDefaultSourceRegistry();
  const logger = options.logger ?? ((msg) => console.log(msg));
  const supabaseEnv =
    options.supabaseEnv !== undefined ? options.supabaseEnv : resolveSupabaseEnv();
  const hostedMode = Boolean(supabaseEnv);

  const activeScans = new Set<string>();
  const auditLimiter = new SlidingWindowLimiter(
    Number(process.env.PEEPERS_AUDIT_RATE_LIMIT) || 20,
    10 * 60 * 1000
  );
  const localLimiter = new SlidingWindowLimiter(18, 10 * 60 * 1000);
  const scanLimiter = new SlidingWindowLimiter(
    Number(process.env.PEEPERS_SCAN_RATE_LIMIT) || 12,
    10 * 60 * 1000
  );
  const authLimiter = new SlidingWindowLimiter(20, 10 * 60 * 1000);
  const exaQuota = new ExaQuotaTracker();
  async function reserveLocalExa(ws: ResolvedWorkspace) {
    if (!resolveExaApiKey(ws.config)) return false;
    if (!ws.hostedMode && !process.env.EXA_DAILY_USER_LIMIT) return true;
    const used = ws.supabaseStore ? await ws.supabaseStore.getExaUsageToday() : 0;
    if (!exaQuota.inspect(ws.scanKey, used).allowed) return false;
    exaQuota.consume(ws.scanKey, used);
    if (ws.supabaseStore) await ws.supabaseStore.incrementExaUsageToday();
    return true;
  }

  const enforceRateLimit = (
    limiter: SlidingWindowLimiter,
    key: string,
    res: http.ServerResponse
  ): boolean => {
    if (options.disableRateLimit) return true;
    const decision = limiter.check(key);
    if (!decision.allowed) {
      res.setHeader('Retry-After', String(decision.retryAfterSec));
      sendJson(res, 429, {
        error: `Too many requests. Please try again in ${decision.retryAfterSec}s.`,
        retryAfterSec: decision.retryAfterSec
      });
      return false;
    }
    return true;
  };

  const resolveWorkspace = async (
    req: http.IncomingMessage,
    res: http.ServerResponse,
    needsConfig: boolean
  ): Promise<ResolvedWorkspace> => {
    if (!hostedMode || !supabaseEnv) {
      return {
        hostedMode: false,
        demoMode: false,
        user: null,
        store: options.db,
        supabaseStore: null,
        config: localConfig,
        configured: localConfigured,
        scanKey: 'local'
      };
    }

    const auth = await resolveAuthenticatedSession(supabaseEnv, req, res);
    if (!auth) {
      const demoCfg = buildConfigFromPreset('web-dev', { name: 'Demo Studio' });
      return {
        hostedMode: true,
        demoMode: true,
        user: null,
        store: null,
        supabaseStore: null,
        config: demoCfg,
        configured: true,
        scanKey: `anon:${getClientIp(req)}`
      };
    }

    const supabaseStore = new SupabaseLeadStore(auth.client, auth.user.id);
    const saved = needsConfig ? await supabaseStore.loadUserConfig() : null;
    if (saved) {
      return {
        hostedMode: true,
        demoMode: false,
        user: auth.user,
        store: supabaseStore,
        supabaseStore,
        config: saved.config,
        configured: saved.configured,
        scanKey: `user:${auth.user.id}`
      };
    }

    const starter = buildConfigFromPreset('web-dev', {
      name: auth.user.name || auth.user.email.split('@')[0] || 'Your Name / Studio',
      locations: []
    });
    return {
      hostedMode: true,
      demoMode: false,
      user: auth.user,
      store: supabaseStore,
      supabaseStore,
      config: starter,
      configured: false,
      scanKey: `user:${auth.user.id}`
    };
  };

  return http.createServer(async (req, res) => {
    applySecurityHeaders(res);
    try {
      const method = req.method ?? 'GET';
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = url.pathname;
      const clientIp = getClientIp(req);

      // Landing & App HTML routes
      if ((method === 'GET' || method === 'HEAD') && pathname === '/') {
        const html = hostedMode ? renderLandingHtml() : renderDashboardHtml();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(method === 'HEAD' ? undefined : html);
        return;
      }

      if ((method === 'GET' || method === 'HEAD') && pathname === '/landing') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(method === 'HEAD' ? undefined : renderLandingHtml());
        return;
      }

      if ((method === 'GET' || method === 'HEAD') && (pathname === '/app' || pathname === '/app/')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(method === 'HEAD' ? undefined : renderDashboardHtml());
        return;
      }

      if (method === 'GET' && pathname in STATIC_ASSETS) {
        const asset = STATIC_ASSETS[pathname];
        const filePath = path.join(resolveAssetsDir(), asset.file);
        if (fs.existsSync(filePath)) {
          res.writeHead(200, {
            'Content-Type': asset.contentType,
            'Cache-Control': 'public, max-age=3600'
          });
          res.end(fs.readFileSync(filePath));
          return;
        }
      }

      if ((method === 'GET' || method === 'HEAD') && pathname === '/api/health') {
        if (method === 'HEAD') {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
          });
          res.end();
          return;
        }
        sendJson(res, 200, {
          ok: true,
          mode: hostedMode ? 'hosted' : 'local',
          scanInProgress: activeScans.size > 0
        });
        return;
      }

      // ==================== AUTH ENDPOINTS (HOSTED MODE) ====================
      if (pathname === '/api/auth/me' && method === 'GET') {
        if (!hostedMode || !supabaseEnv) {
          sendJson(res, 200, { hostedMode: false, user: null });
          return;
        }
        const auth = await resolveAuthenticatedSession(supabaseEnv, req, res);
        sendJson(res, 200, { hostedMode: true, user: auth?.user ?? null });
        return;
      }

      if (pathname === '/api/auth/signup' && method === 'POST') {
        if (!hostedMode || !supabaseEnv) {
          sendJson(res, 400, { error: 'Auth is only active in hosted mode.' });
          return;
        }
        if (!enforceRateLimit(authLimiter, `auth:${clientIp}`, res)) return;
        const body = (await readJsonBody(req)) as { email?: string; password?: string; name?: string };
        const email = (body.email ?? '').trim().toLowerCase();
        const password = body.password ?? '';
        const name = (body.name ?? '').trim();
        if (!email || !email.includes('@')) {
          sendJson(res, 400, { error: 'Enter a valid email address.' });
          return;
        }
        if (password.length < 6) {
          sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
          return;
        }

        const supa = createPublicSupabaseClient(supabaseEnv);
        const { data, error } = await supa.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getAuthRedirectUrl(req),
            data: name ? { name } : undefined
          }
        });

        if (error) {
          sendJson(res, 400, { error: error.message });
          return;
        }

        if (data.session && data.user) {
          setAuthCookies(req, res, data.session.access_token, data.session.refresh_token);
          sendJson(res, 200, {
            authenticated: true,
            needsEmailConfirmation: false,
            user: {
              id: data.user.id,
              email: data.user.email ?? email,
              name: name || undefined
            }
          });
          return;
        }

        sendJson(res, 200, {
          authenticated: false,
          needsEmailConfirmation: true,
          message: 'Check your email to confirm your account, then sign in.'
        });
        return;
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        if (!hostedMode || !supabaseEnv) {
          sendJson(res, 400, { error: 'Auth is only active in hosted mode.' });
          return;
        }
        if (!enforceRateLimit(authLimiter, `auth:${clientIp}`, res)) return;
        const body = (await readJsonBody(req)) as { email?: string; password?: string };
        const email = (body.email ?? '').trim().toLowerCase();
        const password = body.password ?? '';
        if (!email || !password) {
          sendJson(res, 400, { error: 'Email and password are required.' });
          return;
        }

        const supa = createPublicSupabaseClient(supabaseEnv);
        const { data, error } = await supa.auth.signInWithPassword({ email, password });
        if (error || !data.session || !data.user) {
          sendJson(res, 401, { error: error?.message || 'Invalid email or password.' });
          return;
        }

        setAuthCookies(req, res, data.session.access_token, data.session.refresh_token);
        const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
        sendJson(res, 200, {
          authenticated: true,
          user: {
            id: data.user.id,
            email: data.user.email ?? email,
            name: typeof meta.name === 'string' ? meta.name : undefined
          }
        });
        return;
      }

      if (pathname === '/api/auth/session' && method === 'POST') {
        if (!hostedMode || !supabaseEnv) {
          sendJson(res, 400, { error: 'Auth is only active in hosted mode.' });
          return;
        }
        const body = (await readJsonBody(req)) as { accessToken?: string; refreshToken?: string };
        if (!body.accessToken) {
          sendJson(res, 400, { error: 'Missing accessToken' });
          return;
        }
        const supa = createPublicSupabaseClient(supabaseEnv);
        const { data, error } = await supa.auth.getUser(body.accessToken);
        if (error || !data.user) {
          sendJson(res, 401, { error: 'Invalid session token' });
          return;
        }
        setAuthCookies(req, res, body.accessToken, body.refreshToken);
        const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
        sendJson(res, 200, {
          authenticated: true,
          user: {
            id: data.user.id,
            email: data.user.email ?? '',
            name: typeof meta.name === 'string' ? meta.name : undefined
          }
        });
        return;
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        if (hostedMode && supabaseEnv) {
          const auth = await resolveAuthenticatedSession(supabaseEnv, req, res);
          if (auth) {
            await auth.client.auth.signOut().catch(() => undefined);
          }
          clearAuthCookies(req, res);
        }
        sendJson(res, 200, { loggedOut: true });
        return;
      }

      if (method === 'GET' && pathname === '/api/local-search') {
        if (!enforceRateLimit(localLimiter, clientIp, res)) return;
        const location = url.searchParams.get('location')?.trim();
        const category = url.searchParams.get('category') ?? '';
        if (!location || location.length > 160 || location.includes(';') || !Object.hasOwn(CATEGORY_SEARCH_LABEL, category)) {
          sendJson(res, 400, { error: 'Enter one place and choose a business category.' });
          return;
        }
        const controller = new AbortController();
        res.on('close', () => controller.abort());
        try {
          const area = await geocodeLocation(location, controller.signal);
          if (res.destroyed) return;
          const matches = await findLocalBusinesses(area, category, 15, controller.signal);
          sendJson(res, 200, {
            label: area.label, method: area.polygons.length ? 'boundary' : 'address',
            businesses: matches.map(b => ({
              title: b.title, address: b.location, osmUrl: b.contacts?.area?.osmUrl,
              website: b.websiteUrl, phone: b.contacts?.phone
            }))
          });
        } catch (error) {
          if (error instanceof LocationError) sendJson(res, 422, { error: error.message });
          else sendJson(res, 503, { error: 'Map service unavailable. Please try again shortly.' });
        }
        return;
      }

      // ==================== WORKSPACE API ROUTES ====================
      const needsConfig = !pathname.startsWith('/api/leads');
      const ws = await resolveWorkspace(req, res, needsConfig);
      const exaServerConfigured = Boolean(resolveExaApiKey(ws.config));

      if (method === 'GET' && pathname === '/api/overview') {
        if (ws.demoMode) {
          sendJson(res, 200, {
            hostedMode: true,
            demoMode: true,
            user: null,
            configured: true,
            exaConfigured: exaServerConfigured,
            exaQuota: null,
            profile: ws.config.profile,
            config: ws.config,
            presets: listPresets(),
            stats: getDemoStats(),
            sources: registry.list().map((s) => ({
              id: s.id,
              name: s.name,
              description: s.description,
              enabled: s.isEnabled(ws.config)
            })),
            recentRuns: DEMO_SCAN_RUNS,
            scanInProgress: false
          });
          return;
        }

        const [stats, recentRuns, used] = await Promise.all([
          ws.store!.getStats(),
          ws.store!.listScanRuns(10),
          exaServerConfigured && ws.supabaseStore ? ws.supabaseStore.getExaUsageToday() : 0
        ]);
        const exaQuotaInfo = exaServerConfigured ? exaQuota.inspect(ws.scanKey, used) : null;
        sendJson(res, 200, {
          hostedMode: ws.hostedMode,
          demoMode: false,
          user: ws.user,
          configured: ws.configured,
          exaConfigured: exaServerConfigured,
          exaQuota: exaQuotaInfo,
          profile: ws.config.profile,
          config: ws.config,
          presets: listPresets(),
          stats,
          sources: registry.list().map((s) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            enabled: s.isEnabled(ws.config)
          })),
          recentRuns,
          scanInProgress: activeScans.has(ws.scanKey)
        });
        return;
      }

      if (method === 'DELETE' && pathname === '/api/leads') {
        if (ws.demoMode) {
          sendJson(res, 401, {
            error: 'Sign in free to manage or clear your own leads.',
            authRequired: true
          });
          return;
        }
        const scope = url.searchParams.get('scope')?.toLowerCase();
        if (scope !== 'all' && scope !== 'last_scan' && scope !== 'dismissed') {
          sendJson(res, 400, { error: 'Specify all, last_scan, or dismissed to clear prospects.' });
          return;
        }
        if (activeScans.has(ws.scanKey)) {
          sendJson(res, 409, { error: 'Stop the current scan before clearing prospects.' });
          return;
        }
        const removed = await ws.store!.clearLeads(scope);
        sendJson(res, 200, { removed, scope });
        return;
      }

      if (method === 'GET' && pathname === '/api/leads') {
        const status = (url.searchParams.get('status') ?? 'all') as LeadStatus | 'all';
        const tier = (url.searchParams.get('tier') ?? 'all') as LeadTier | 'all';
        const customerType = (url.searchParams.get('customerType') ?? 'all') as CustomerType | 'all';
        const sourceId = url.searchParams.get('sourceId') ?? 'all';
        const search = url.searchParams.get('search') ?? undefined;
        const minScoreParam = url.searchParams.get('minScore');
        const minScore = minScoreParam ? Number(minScoreParam) : undefined;
        const limit = Math.min(Number(url.searchParams.get('limit') ?? 200), 500);
        const offset = Number(url.searchParams.get('offset') ?? 0);
        const statuses = url.searchParams.get('statuses')?.split(',') as LeadStatus[] | undefined;
        if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 ||
            statuses?.some((value) => !VALID_STATUSES.has(value)) ||
            (status !== 'all' && !VALID_STATUSES.has(status))) {
          sendJson(res, 400, { error: 'Invalid page or prospect stage.' });
          return;
        }
        const filters: LeadQueryFilters = {
          areaRun: url.searchParams.get('areaRun') ?? undefined,
          status, statuses, tier, customerType, sourceId, search, minScore, offset,
          sort: url.searchParams.get('sort') === 'newest' ? 'newest' : 'score',
          limit: limit + 1
        };

        const results = ws.demoMode ? queryDemoLeads(filters) : await ws.store!.listLeads(filters);
        const leads = results.slice(0, limit);
        sendJson(res, 200, { leads, total: leads.length, hasMore: results.length > limit });
        return;
      }

      const leadMatch = pathname.match(/^\/api\/leads\/([^/]+)$/);
      if (leadMatch) {
        const id = decodeURIComponent(leadMatch[1]);
        if (method === 'GET') {
          const lead = ws.demoMode
            ? DEMO_LEADS.find((l) => l.id === id) ?? null
            : await ws.store!.getLead(id);
          if (!lead) {
            sendJson(res, 404, { error: 'Lead not found' });
            return;
          }
          sendJson(res, 200, { lead });
          return;
        }
        if (ws.demoMode) {
          sendJson(res, 401, {
            error: 'Create a free account or sign in to save and update prospects.',
            authRequired: true
          });
          return;
        }
        if (method === 'PATCH') {
          const body = (await readJsonBody(req)) as {
            status?: LeadStatus;
            notes?: string;
            pitchDraft?: string;
          };
          if (body.status !== undefined && !VALID_STATUSES.has(body.status)) {
            sendJson(res, 400, { error: `Invalid lead status "${body.status}"` });
            return;
          }
          const updated = await ws.store!.updateLeadCrm(id, {
            status: body.status,
            notes: typeof body.notes === 'string' ? body.notes : undefined,
            pitchDraft: typeof body.pitchDraft === 'string' ? body.pitchDraft : undefined
          });
          if (!updated) {
            sendJson(res, 404, { error: 'Lead not found' });
            return;
          }
          sendJson(res, 200, { lead: updated });
          return;
        }
        if (method === 'DELETE') {
          const deleted = await ws.store!.deleteLead(id);
          if (!deleted) {
            sendJson(res, 404, { error: 'Lead not found' });
            return;
          }
          sendJson(res, 200, { deleted: true });
          return;
        }
      }

      if (method === 'GET' && pathname === '/api/scan/stream') {
        if (ws.demoMode) {
          sendJson(res, 401, {
            error: 'Create a free account or sign in to run live customer scans.',
            authRequired: true
          });
          return;
        }
        if (!ws.configured) {
          sendJson(res, 400, {
            error: 'Set up your profile first so Peepers knows what customers to scan for.',
            needsSetup: true
          });
          return;
        }
        if (!enforceRateLimit(scanLimiter, `scan:${ws.scanKey}`, res)) return;

        const sourcesParam = url.searchParams.get('sources');
        let onlySources = sourcesParam
          ? sourcesParam.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined;
        const focusParam = (url.searchParams.get('focus') ?? '').trim();
        const citiesParam = (url.searchParams.get('cities') ?? '')
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean);
        const categoriesParam = (url.searchParams.get('categories') ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const domainsParam = (url.searchParams.get('domains') ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const clearFirst = url.searchParams.get('clear') === 'true';

        let scanConfig: PeepersConfig = {
          ...ws.config,
          sources: {
            ...ws.config.sources,
            localBusiness: {
              ...ws.config.sources.localBusiness,
              ...(citiesParam.length > 0 ? { enabled: true, locations: citiesParam } : {}),
              ...(categoriesParam.length > 0 ? { categories: categoriesParam } : {})
            },
            domainAudit: {
              ...ws.config.sources.domainAudit,
              ...(domainsParam.length > 0 ? { enabled: true, domains: domainsParam } : {})
            }
          }
        };

        if (focusParam) {
          const extraTerms = focusParam
            .split(/[,;]+/)
            .map((t) => t.trim())
            .filter(Boolean);
          scanConfig = {
            ...scanConfig,
            profile: {
              ...scanConfig.profile,
              expertise: focusParam,
              skills: Array.from(new Set([...extraTerms, ...scanConfig.profile.skills])),
              includeKeywords: Array.from(
                new Set([
                  focusParam.toLowerCase(),
                  ...extraTerms.map((t) => t.toLowerCase()),
                  ...scanConfig.profile.includeKeywords
                ])
              )
            }
          };
        }

        if (url.searchParams.has('cities')) {
          if (!citiesParam.length) {
            sendJson(res, 400, { error: 'Enter a location.' });
            return;
          }
          onlySources = ['local-business'];
        }
        let activeSources = selectScanSources(registry, scanConfig, onlySources);

        // Enforce Exa daily quota in hosted mode (or whenever EXA_DAILY_USER_LIMIT applies)
        let consumeExaThisRun = false;
        let persistedUsed = 0;
        const wantsExa = activeSources.some((s) => s.id === 'exa-buyers') && exaServerConfigured;
        if (wantsExa && (ws.hostedMode || Boolean(process.env.EXA_DAILY_USER_LIMIT))) {
          persistedUsed = ws.supabaseStore ? await ws.supabaseStore.getExaUsageToday() : 0;
          const check = exaQuota.inspect(ws.scanKey, persistedUsed);
          if (!check.allowed) {
            if (activeSources.length === 1) {
              sendJson(res, 429, { error: check.reason, exaLimitReached: true });
              return;
            }
            // Strip Exa and continue with free sources
            activeSources = activeSources.filter((s) => s.id !== 'exa-buyers');
            onlySources = activeSources.map((s) => s.id);
          } else {
            consumeExaThisRun = true;
          }
        }

        if (activeSources.length === 0) {
          sendJson(res, 400, {
            error: 'Select at least one customer source before scanning.',
            needsSetup: true
          });
          return;
        }

        if (activeScans.has(ws.scanKey)) {
          sendJson(res, 409, { error: 'A customer scan is already running.' });
          return;
        }
        if (res.destroyed) return;
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no'
        });

        const sendEvent = (payload: unknown) => {
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify(payload)}\n\n`);
          }
        };

        const abortController = new AbortController();
        res.on('close', () => abortController.abort());
        res.flushHeaders();
        const heartbeat = setInterval(() => {
          if (!res.destroyed && !res.writableEnded) res.write(': keep-alive\n\n');
        }, 15000);

        activeScans.add(ws.scanKey);
        try {
          if (consumeExaThisRun) {
            exaQuota.consume(ws.scanKey, persistedUsed);
            if (ws.supabaseStore) {
              await ws.supabaseStore.incrementExaUsageToday().catch(() => undefined);
            }
          }

          if (abortController.signal.aborted) return;
          if (clearFirst) {
            await ws.store!.clearLeads('all');
          }

          await runCustomerScan({
            config: scanConfig,
            db: ws.store!,
            registry,
            onlySources,
            reserveExa: () => reserveLocalExa(ws),
            notify: url.searchParams.get('notify') !== 'false',
            logger,
            signal: abortController.signal,
            onEvent: (event) => sendEvent(event)
          });
        } catch (err) {
          sendEvent({
            type: 'scan_error',
            message: err instanceof Error ? err.message : 'Scan failed'
          });
        } finally {
          clearInterval(heartbeat);
          activeScans.delete(ws.scanKey);
          if (!res.writableEnded) {
            res.end();
          }
        }
        return;
      }

      if (method === 'POST' && pathname === '/api/scan') {
        if (ws.demoMode) {
          sendJson(res, 401, {
            error: 'Create a free account or sign in to run live customer scans.',
            authRequired: true
          });
          return;
        }
        if (!ws.configured) {
          sendJson(res, 400, {
            error: 'Set up your profile first so Peepers knows what customers to scan for.',
            needsSetup: true
          });
          return;
        }
        if (!enforceRateLimit(scanLimiter, 'scan:' + ws.scanKey, res)) return;
        const body = (await readJsonBody(req)) as {
          sources?: string[]; notify?: boolean; cities?: string[]; categories?: string[];
        };
        let onlySources = Array.isArray(body.sources) ? body.sources : undefined;
        let scanConfig = ws.config;
        if (body.cities !== undefined) {
          if (!Array.isArray(body.cities) || !body.cities.length ||
              !body.cities.every(v => typeof v === 'string' && v.trim()) ||
              (body.categories !== undefined && (!Array.isArray(body.categories) ||
                !body.categories.length || !body.categories.every(v => typeof v === 'string' && v.trim())))) {
            sendJson(res, 400, { error: 'Specify locations and categories as nonempty lists.' });
            return;
          }
          onlySources = ['local-business'];
          scanConfig = { ...ws.config, sources: { ...ws.config.sources, localBusiness: {
            ...ws.config.sources.localBusiness, enabled: true, locations: body.cities,
            categories: body.categories ?? ws.config.sources.localBusiness.categories
          } } };
        }
        const selected = selectScanSources(registry, scanConfig, onlySources);

        if (selected.length === 0) {
          sendJson(res, 400, { error: 'Select a valid customer source.' });
          return;
        }
        let consumeExa = false;
        let persistedUsed = 0;
        if (
          selected.some((s) => s.id === 'exa-buyers') &&
          exaServerConfigured &&
          (ws.hostedMode || Boolean(process.env.EXA_DAILY_USER_LIMIT))
        ) {
          persistedUsed = ws.supabaseStore ? await ws.supabaseStore.getExaUsageToday() : 0;
          const check = exaQuota.inspect(ws.scanKey, persistedUsed);
          if (!check.allowed) {
            if (selected.length === 1) {
              sendJson(res, 429, { error: check.reason, exaLimitReached: true });
              return;
            }
            onlySources = selected.filter((s) => s.id !== 'exa-buyers').map((s) => s.id);
          } else {
            consumeExa = true;
          }
        }

        if (activeScans.has(ws.scanKey)) {
          sendJson(res, 409, { error: 'A customer scan is already running.' });
          return;
        }
        activeScans.add(ws.scanKey);
        try {
          if (consumeExa) {
            exaQuota.consume(ws.scanKey, persistedUsed);
            if (ws.supabaseStore) {
              await ws.supabaseStore.incrementExaUsageToday().catch(() => undefined);
            }
          }
          const summary = await runCustomerScan({
            config: scanConfig,
            db: ws.store!,
            registry,
            onlySources,
            reserveExa: () => reserveLocalExa(ws),
            notify: body.notify !== false,
            logger
          });
          sendJson(res, 200, summary);
        } finally {
          activeScans.delete(ws.scanKey);
        }
        return;
      }

      if (method === 'POST' && pathname === '/api/audit') {
        if (!enforceRateLimit(auditLimiter, `audit:${ws.user?.id ?? clientIp}`, res)) return;
        const body = (await readJsonBody(req)) as {
          url?: string;
          businessCategory?: string;
          saveToDb?: boolean;
          recheckId?: string;
        };
        const recheck = typeof body.recheckId === 'string' ? await ws.store?.getLead(body.recheckId) : undefined;
        if (body.recheckId !== undefined) {
          if (!recheck?.audit?.url || !['smb-business', 'product-audit'].includes(recheck.customerType)) {
            sendJson(res, 404, { error: 'Website record unavailable.' });
            return;
          }
          body.url = recheck.audit.url;
          body.businessCategory = recheck.category;
        }
        if (!body.url || typeof body.url !== 'string') {
          sendJson(res, 400, { error: 'Missing "url" field' });
          return;
        }
        const canSave = !ws.demoMode && Boolean(ws.store) && body.saveToDb !== false;
        const result = await auditSingleWebsiteAsLead(body.url, ws.config, canSave ? ws.store! : undefined, {
          businessCategory: body.businessCategory,
          saveToDb: canSave, recheck: recheck ?? undefined
        });
        sendJson(res, 200, { ...result, demoMode: ws.demoMode });
        return;
      }

      if (method === 'PUT' && pathname === '/api/config') {
        if (ws.demoMode) {
          sendJson(res, 401, {
            error: 'Create a free account or sign in to customize and save your profile.',
            authRequired: true
          });
          return;
        }
        const body = (await readJsonBody(req)) as PeepersConfig;
        if (!body || !body.profile || !body.sources) {
          sendJson(res, 400, { error: 'Invalid configuration payload' });
          return;
        }
        if (ws.supabaseStore) {
          await ws.supabaseStore.saveUserConfig(body);
          sendJson(res, 200, {
            saved: true,
            configured: true,
            config: body
          });
          return;
        }
        localConfig = body;
        localConfigured = true;
        saveConfig(localConfig, options.configPath);
        sendJson(res, 200, {
          saved: true,
          configured: true,
          configPath: options.configPath,
          config: localConfig
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/export') {
        const format = (url.searchParams.get('format') ?? 'csv').toLowerCase();
        const status = (url.searchParams.get('status') ?? 'all') as LeadStatus | 'all';
        const areaRun = url.searchParams.get('areaRun') ?? undefined;
        const leads = ws.demoMode
          ? queryDemoLeads({ status, areaRun, limit: Number.MAX_SAFE_INTEGER })
          : await ws.store!.listLeads({ status, areaRun, limit: Number.MAX_SAFE_INTEGER });

        if (format === 'json') {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': 'attachment; filename="peepers-customers.json"'
          });
          res.end(exportLeadsAsJson(leads));
          return;
        }
        if (format === 'md' || format === 'markdown') {
          res.writeHead(200, {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Content-Disposition': 'attachment; filename="peepers-customers.md"'
          });
          res.end(exportLeadsAsMarkdown(leads, `Peepers Customers — ${ws.config.profile.expertise}`));
          return;
        }
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="peepers-customers.csv"'
        });
        res.end(exportLeadsAsCsv(leads));
        return;
      }

      sendJson(res, 404, { error: 'Route not found' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal server error';
      sendJson(res, 500, { error: msg });
    }
  });
}

export async function startDashboardServer(
  options: DashboardServerOptions & { port?: number; host?: string }
): Promise<{ server: http.Server; url: string; port: number }> {
  const server = createDashboardServer(options);
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? 4173;

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });

  const addr = server.address() as AddressInfo;
  return {
    server,
    port: addr.port,
    url: `http://${host}:${addr.port}`
  };
}
