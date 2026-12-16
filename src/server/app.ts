import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CustomerType, LeadStatus, LeadTier, PeepersConfig } from '../types.js';
import { saveConfig } from '../config/loader.js';
import { listPresets } from '../config/presets.js';
import { auditSingleWebsiteAsLead, runCustomerScan } from '../core/engine.js';
import { exportLeadsAsCsv, exportLeadsAsJson, exportLeadsAsMarkdown } from '../exporters/index.js';
import { resolveExaApiKey } from '../sources/exa-buyers.js';
import { createDefaultSourceRegistry, type SourceRegistry } from '../sources/registry.js';
import { PeepersDatabase } from '../storage/database.js';
import { renderDashboardHtml } from './ui.js';

export interface DashboardServerOptions {
  config: PeepersConfig;
  configPath: string;
  configured?: boolean;
  db: PeepersDatabase;
  registry?: SourceRegistry;
  logger?: (msg: string) => void;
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

export function createDashboardServer(options: DashboardServerOptions): http.Server {
  let currentConfig = options.config;
  let isConfigured = options.configured ?? true;
  const registry = options.registry ?? createDefaultSourceRegistry();
  const logger = options.logger ?? ((msg) => console.log(msg));
  let scanInProgress = false;

  return http.createServer(async (req, res) => {
    try {
      const method = req.method ?? 'GET';
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = url.pathname;

      if ((method === 'GET' || method === 'HEAD') && pathname === '/') {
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
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end();
          return;
        }
        sendJson(res, 200, { ok: true, scanInProgress });
        return;
      }

      if (method === 'GET' && pathname === '/api/overview') {
        sendJson(res, 200, {
          configured: isConfigured,
          exaConfigured: Boolean(resolveExaApiKey(currentConfig)),
          profile: currentConfig.profile,
          config: currentConfig,
          presets: listPresets(),
          stats: options.db.getStats(),
          sources: registry.list().map((s) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            enabled: s.isEnabled(currentConfig)
          })),
          recentRuns: options.db.listScanRuns(10),
          scanInProgress
        });
        return;
      }

      if (method === 'DELETE' && pathname === '/api/leads') {
        const rawScope = (url.searchParams.get('scope') ?? 'all').toLowerCase();
        const scope: 'all' | 'last_scan' | 'dismissed' =
          rawScope === 'last_scan' || rawScope === 'dismissed' ? rawScope : 'all';
        const removed = options.db.clearLeads(scope);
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
        const limit = Number(url.searchParams.get('limit') ?? 200);

        const leads = options.db.listLeads({
          status,
          tier,
          customerType,
          sourceId,
          search,
          minScore,
          limit: Number.isNaN(limit) ? 200 : Math.min(limit, 500)
        });
        sendJson(res, 200, { leads, total: leads.length });
        return;
      }

      const leadMatch = pathname.match(/^\/api\/leads\/([^/]+)$/);
      if (leadMatch) {
        const id = decodeURIComponent(leadMatch[1]);
        if (method === 'GET') {
          const lead = options.db.getLead(id);
          if (!lead) {
            sendJson(res, 404, { error: 'Lead not found' });
            return;
          }
          sendJson(res, 200, { lead });
          return;
        }
        if (method === 'PATCH') {
          const body = (await readJsonBody(req)) as {
            status?: LeadStatus;
            notes?: string;
            pitchDraft?: string;
          };
          if (body.status && !VALID_STATUSES.has(body.status)) {
            sendJson(res, 400, { error: `Invalid lead status "${body.status}"` });
            return;
          }
          const updated = options.db.updateLeadCrm(id, {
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
          const deleted = options.db.deleteLead(id);
          if (!deleted) {
            sendJson(res, 404, { error: 'Lead not found' });
            return;
          }
          sendJson(res, 200, { deleted: true });
          return;
        }
      }

      if (method === 'GET' && pathname === '/api/scan/stream') {
        if (!isConfigured) {
          sendJson(res, 400, {
            error: 'Set up your profile first so Peepers knows what customers to scan for.',
            needsSetup: true
          });
          return;
        }
        if (scanInProgress) {
          sendJson(res, 409, { error: 'A customer scan is already running.' });
          return;
        }

        const sourcesParam = url.searchParams.get('sources');
        const onlySources = sourcesParam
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
          ...currentConfig,
          sources: {
            ...currentConfig.sources,
            localBusiness: {
              ...currentConfig.sources.localBusiness,
              ...(citiesParam.length > 0 ? { enabled: true, locations: citiesParam } : {}),
              ...(categoriesParam.length > 0 ? { categories: categoriesParam } : {})
            },
            domainAudit: {
              ...currentConfig.sources.domainAudit,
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

        const activeSources = onlySources
          ? registry.list().filter((s) => onlySources.includes(s.id))
          : registry.list().filter((s) => s.isEnabled(scanConfig));

        if (activeSources.length === 0) {
          sendJson(res, 400, {
            error: 'Select at least one customer source before scanning.',
            needsSetup: true
          });
          return;
        }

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
        req.on('close', () => abortController.abort());

        scanInProgress = true;
        try {
          if (clearFirst) {
            options.db.clearLeads('all');
          }

          await runCustomerScan({
            config: scanConfig,
            db: options.db,
            registry,
            onlySources,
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
          scanInProgress = false;
          if (!res.writableEnded) {
            res.end();
          }
        }
        return;
      }

      if (method === 'POST' && pathname === '/api/scan') {
        if (!isConfigured) {
          sendJson(res, 400, {
            error: 'Set up your profile first so Peepers knows what customers to scan for.',
            needsSetup: true
          });
          return;
        }
        const enabledSources = registry.list().filter((s) => s.isEnabled(currentConfig));
        if (enabledSources.length === 0) {
          sendJson(res, 400, {
            error: 'No customer sources are active. Enable at least one source (and add a city for local businesses).',
            needsSetup: true
          });
          return;
        }
        if (scanInProgress) {
          sendJson(res, 409, { error: 'A customer scan is already running.' });
          return;
        }
        const body = (await readJsonBody(req)) as { sources?: string[]; notify?: boolean };
        scanInProgress = true;
        try {
          const summary = await runCustomerScan({
            config: currentConfig,
            db: options.db,
            registry,
            onlySources: Array.isArray(body.sources) ? body.sources : undefined,
            notify: body.notify !== false,
            logger
          });
          sendJson(res, 200, summary);
        } finally {
          scanInProgress = false;
        }
        return;
      }

      if (method === 'POST' && pathname === '/api/audit') {
        const body = (await readJsonBody(req)) as {
          url?: string;
          businessCategory?: string;
          saveToDb?: boolean;
        };
        if (!body.url || typeof body.url !== 'string') {
          sendJson(res, 400, { error: 'Missing "url" field' });
          return;
        }
        const result = await auditSingleWebsiteAsLead(body.url, currentConfig, options.db, {
          businessCategory: body.businessCategory,
          saveToDb: body.saveToDb !== false
        });
        sendJson(res, 200, result);
        return;
      }

      if (method === 'PUT' && pathname === '/api/config') {
        const body = (await readJsonBody(req)) as PeepersConfig;
        if (!body || !body.profile || !body.sources) {
          sendJson(res, 400, { error: 'Invalid configuration payload' });
          return;
        }
        currentConfig = body;
        isConfigured = true;
        saveConfig(currentConfig, options.configPath);
        sendJson(res, 200, {
          saved: true,
          configured: true,
          configPath: options.configPath,
          config: currentConfig
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/export') {
        const format = (url.searchParams.get('format') ?? 'csv').toLowerCase();
        const status = (url.searchParams.get('status') ?? 'all') as LeadStatus | 'all';
        const leads = options.db.listLeads({ status, limit: 2000 });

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
          res.end(exportLeadsAsMarkdown(leads, `Peepers Customers — ${currentConfig.profile.expertise}`));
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
