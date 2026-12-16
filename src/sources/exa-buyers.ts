import crypto from 'node:crypto';
import Exa from 'exa-js';
import type {
  ContactInfo,
  LeadSourceContext,
  LeadSourcePlugin,
  PeepersConfig,
  RawCandidate
} from '../types.js';
import { auditWebsite } from '../core/auditor.js';
import { mapWithConcurrency, normalizeUrl } from '../utils/http.js';

export interface ExaStructuredCustomer {
  title?: string;
  url?: string;
  customerName?: string;
  needSummary?: string;
  budget?: string;
  contact?: string;
}

export interface ExaSearchResultItem {
  title?: string | null;
  url: string;
  author?: string | null;
  publishedDate?: string | null;
  highlights?: string[];
}

export interface ExaBuyerResponseLike {
  results: ExaSearchResultItem[];
  output?: {
    content?: string | Record<string, unknown>;
  };
}

const BUYER_OUTPUT_SCHEMA = {
  type: 'object' as const,
  properties: {
    customers: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        properties: {
          title: { type: 'string' as const },
          url: { type: 'string' as const },
          customerName: { type: 'string' as const },
          needSummary: { type: 'string' as const },
          budget: { type: 'string' as const },
          contact: { type: 'string' as const }
        },
        required: ['title', 'url', 'needSummary']
      }
    }
  },
  required: ['customers']
};

const AGGREGATOR_HOSTS = new Set([
  'yelp.com',
  'tripadvisor.com',
  'yellowpages.com',
  'mapquest.com',
  'foursquare.com',
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'wikipedia.org',
  'reddit.com',
  'x.com',
  'twitter.com',
  'youtube.com',
  'tiktok.com',
  'thumbtack.com',
  'angi.com',
  'bbb.org',
  'glassdoor.com',
  'indeed.com',
  'clutch.co',
  'upwork.com',
  'fiverr.com'
]);

const keyCooldownUntil = new Map<string, number>();

function hashKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 16);
}

function splitApiKeyList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\r\n,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);
}

export function resolveExaApiKeys(
  config: PeepersConfig,
  env: Record<string, string | undefined> = process.env
): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  const pushAll = (raw: string | undefined) => {
    for (const key of splitApiKeyList(raw)) {
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
      }
    }
  };

  const configuredEnvName = config.sources.exaBuyers?.apiKeyEnv || 'EXA_API_KEY';
  pushAll(env[configuredEnvName]);
  pushAll(env.EXA_API_KEY);
  pushAll(env.EXA_API_KEYS);
  pushAll(env.EXA_API_KEY_FALLBACK);
  for (let i = 1; i <= 10; i++) {
    pushAll(env[`EXA_API_KEY_${i}`]);
  }
  return keys;
}

export function resolveExaApiKey(
  config: PeepersConfig,
  env: Record<string, string | undefined> = process.env
): string | undefined {
  return resolveExaApiKeys(config, env)[0];
}

export function resetExaKeyHealthForTests(): void {
  keyCooldownUntil.clear();
}

function computeExaFailureCooldownMs(error: unknown): number {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  const status =
    typeof error === 'object' && error !== null && 'statusCode' in error
      ? Number((error as { statusCode?: unknown }).statusCode)
      : typeof error === 'object' && error !== null && 'status' in error
        ? Number((error as { status?: unknown }).status)
        : 0;

  if (
    status === 401 ||
    status === 402 ||
    status === 403 ||
    /401|402|403|unauthorized|invalid api key|insufficient|credit|quota|payment required|exhausted/.test(msg)
  ) {
    return 6 * 60 * 60 * 1000; // 6 hours for auth/exhausted credits
  }
  if (status === 429 || /429|rate limit|too many requests/.test(msg)) {
    return 15 * 60 * 1000; // 15 minutes for rate limiting
  }
  return 2 * 60 * 1000; // 2 minutes for transient network/5xx errors
}

export async function runWithExaFallback<T>(
  keys: string[],
  runner: (apiKey: string, slot: number) => Promise<T>,
  options?: {
    logger?: (message: string) => void;
    signal?: AbortSignal;
    nowMs?: () => number;
  }
): Promise<T> {
  if (keys.length === 0) {
    throw new Error('No Exa API keys configured.');
  }

  const now = (options?.nowMs ?? Date.now)();
  const indexed = keys.map((key, idx) => ({
    key,
    slot: idx + 1,
    hash: hashKey(key),
    cooldownUntil: keyCooldownUntil.get(hashKey(key)) ?? 0
  }));

  const healthy = indexed.filter((item) => item.cooldownUntil <= now);
  const cooling = indexed
    .filter((item) => item.cooldownUntil > now)
    .sort((a, b) => a.cooldownUntil - b.cooldownUntil);
  const ordered = [...healthy, ...cooling];

  let lastError: unknown;
  for (let i = 0; i < ordered.length; i++) {
    if (options?.signal?.aborted) {
      throw new Error('Scan aborted');
    }
    const candidate = ordered[i];
    try {
      const result = await runner(candidate.key, candidate.slot);
      keyCooldownUntil.delete(candidate.hash);
      return result;
    } catch (err) {
      if (options?.signal?.aborted) {
        throw err;
      }
      lastError = err;
      const cooldownMs = computeExaFailureCooldownMs(err);
      keyCooldownUntil.set(candidate.hash, (options?.nowMs ?? Date.now)() + cooldownMs);

      const errMsg = err instanceof Error ? err.message : String(err);
      const next = ordered[i + 1];
      if (next) {
        options?.logger?.(
          `[exa-buyers] Key #${candidate.slot}/${keys.length} failed (${errMsg.slice(0, 90)}), falling back to key #${next.slot}/${keys.length}...`
        );
      }
    }
  }

  const finalMsg = lastError instanceof Error ? lastError.message : String(lastError ?? 'Unknown Exa error');
  throw new Error(
    keys.length > 1
      ? `All ${keys.length} Exa API keys failed (last error: ${finalMsg})`
      : finalMsg
  );
}

function parseStructuredCustomers(content: string | Record<string, unknown> | undefined): ExaStructuredCustomer[] {
  if (!content) return [];
  let obj: unknown = content;
  if (typeof content === 'string') {
    const start = content.indexOf('{');
    const end = content.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) return [];
    try {
      obj = JSON.parse(content.slice(start, end + 1));
    } catch {
      return [];
    }
  }
  if (!obj || typeof obj !== 'object') return [];
  const customers = (obj as { customers?: unknown }).customers;
  return Array.isArray(customers) ? (customers as ExaStructuredCustomer[]) : [];
}

function parseContactField(rawContact: string | undefined, url: string, author?: string): Partial<ContactInfo> {
  const contacts: Partial<ContactInfo> = {
    authorHandle: author || undefined,
    socialLinks: [url]
  };
  if (!rawContact) return contacts;
  const trimmed = rawContact.trim();
  const emailMatch = trimmed.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    contacts.email = emailMatch[0].toLowerCase();
  } else if (/^https?:\/\//i.test(trimmed)) {
    contacts.contactPage = trimmed;
  } else if (trimmed.replace(/\D/g, '').length >= 7 && /^[+\d().\s-]+$/.test(trimmed)) {
    contacts.phone = trimmed;
  } else if (!contacts.authorHandle && trimmed.length <= 60) {
    contacts.authorHandle = trimmed;
  }
  return contacts;
}

function cleanCustomerName(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || /^(?:unknown|n\/a|none|anonymous|not\s+(?:explicitly\s+)?(?:named|specified|stated|provided|available))/i.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

function cleanBudgetText(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  // Only keep budgets that contain an actual number (skip vague text like "To be proposed by contractor" or "Negotiable")
  if (!/\d/.test(trimmed) || trimmed.length > 40) return undefined;
  return trimmed;
}

export function parseExaBuyerResponse(
  response: ExaBuyerResponseLike,
  skills: string[]
): RawCandidate[] {
  const byUrl = new Map<string, ExaSearchResultItem>();
  for (const r of response.results ?? []) {
    if (r.url) byUrl.set(r.url.replace(/\/+$/, ''), r);
  }

  const structured = parseStructuredCustomers(response.output?.content);
  const candidates: RawCandidate[] = [];
  const seenUrls = new Set<string>();

  for (const item of structured) {
    const cleanUrl = item.url ? normalizeUrl(item.url) : null;
    if (!cleanUrl || !item.title?.trim() || !item.needSummary?.trim()) continue;
    const key = cleanUrl.replace(/\/+$/, '');
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);

    const matchedResult = byUrl.get(key);
    const highlightsText = (matchedResult?.highlights ?? []).join(' ').replace(/\s+/g, ' ').trim();
    const author = cleanCustomerName(item.customerName) || cleanCustomerName(matchedResult?.author);
    const description = [item.needSummary.trim(), highlightsText].filter(Boolean).join('\n\n').slice(0, 1500);

    candidates.push({
      sourceId: 'exa-buyers',
      sourceName: 'Exa AI Search',
      customerType: 'founder-buyer',
      title: item.title.trim(),
      description,
      url: cleanUrl,
      publishedAt: matchedResult?.publishedDate || new Date().toISOString(),
      author,
      budgetText: cleanBudgetText(item.budget),
      contacts: parseContactField(item.contact, cleanUrl, author),
      tags: ['exa', 'buyer-intent', ...skills.slice(0, 3)]
    });
  }

  // Fallback to raw Exa search results with highlights if structured output yielded no entries
  if (candidates.length === 0) {
    for (const r of response.results ?? []) {
      const cleanUrl = normalizeUrl(r.url);
      if (!cleanUrl) continue;
      const key = cleanUrl.replace(/\/+$/, '');
      if (seenUrls.has(key)) continue;
      seenUrls.add(key);

      const highlightsText = (r.highlights ?? []).join(' ').replace(/\s+/g, ' ').trim();
      const title = r.title?.trim() || new URL(cleanUrl).hostname;

      candidates.push({
        sourceId: 'exa-buyers',
        sourceName: 'Exa AI Search',
        customerType: 'founder-buyer',
        title,
        description: highlightsText.slice(0, 1500) || title,
        url: cleanUrl,
        publishedAt: r.publishedDate || new Date().toISOString(),
        author: r.author?.trim() || undefined,
        contacts: {
          authorHandle: r.author?.trim() || undefined,
          socialLinks: [cleanUrl]
        },
        tags: ['exa', ...skills.slice(0, 3)]
      });
    }
  }

  return candidates;
}

function isLikelyBusinessHomepage(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    for (const agg of AGGREGATOR_HOSTS) {
      if (host === agg || host.endsWith(`.${agg}`)) return false;
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments.length <= 2;
  } catch {
    return false;
  }
}

export const exaBuyersSource: LeadSourcePlugin = {
  id: 'exa-buyers',
  name: 'Exa AI Search',
  description:
    'Semantic web search via Exa API with structured customer extraction and optional live website auditing.',
  isEnabled(config) {
    return Boolean(config.sources.exaBuyers?.enabled && resolveExaApiKey(config));
  },
  async collect(context: LeadSourceContext): Promise<RawCandidate[]> {
    const apiKeys = resolveExaApiKeys(context.config);
    if (apiKeys.length === 0) return [];

    const profile = context.config.profile;
    const skillsText = profile.skills.slice(0, 4).join(', ') || profile.expertise;
    const all: RawCandidate[] = [];

    // 1. Semantic buyer-intent search with structured output (strictly following build-with-exa)
    const localCfg = context.config.sources.localBusiness;
    const selectedCities =
      localCfg.enabled && localCfg.locations.length > 0 ? localCfg.locations.slice(0, 3) : [];
    const areaPhrase = selectedCities.length > 0 ? ` in ${selectedCities.join(' or ')}` : '';
    const buyerQuery = `recent posts from founders, startups, or business owners${areaPhrase} looking to hire a freelance ${skillsText} developer or agency for a project`;
    context.logger(
      `[exa-buyers] Searching live web for ${skillsText} buyer requests${areaPhrase}...`
    );

    const buyerResponse = await runWithExaFallback(
      apiKeys,
      async (apiKey) => {
        const exa = new Exa(apiKey);
        return exa.search(
          buyerQuery,
          {
            type: 'auto',
            objective:
              `Find real paying customers${areaPhrase} who need ${profile.expertise} (${skillsText}). ` +
              'Rank recent posts from founders, small business owners, and companies commissioning freelance or agency project work first. ' +
              'Exclude full-time W2 job boards, recruiter listings, tutorials, and developers promoting their own services. ' +
              'Extract the customer need, stated budget if present, and any public contact info.',
            systemPrompt:
              'Include a result only when the page shows a real buyer, founder, or business owner looking to hire or pay for freelance/agency development or technical help. ' +
              'Drop full-time W2 employment posts, ATS job boards (Greenhouse, Lever, Ashby, Workday), recruiters, blog tutorials, and [For Hire] developer self-promotion. ' +
              'Omit budget and contact when not explicitly verified on the page; never fabricate values.',
            outputSchema: BUYER_OUTPUT_SCHEMA,
            contents: { highlights: true }
          },
          { signal: context.signal }
        );
      },
      { logger: context.logger, signal: context.signal }
    );

    const buyerCandidates = parseExaBuyerResponse(
      buyerResponse as unknown as ExaBuyerResponseLike,
      profile.skills
    );
    context.logger(`[exa-buyers] Extracted ${buyerCandidates.length} buyer-intent candidate(s).`);
    all.push(...buyerCandidates);

    // 2. Semantic business discovery + live website audit across ALL selected cities
    if (
      context.config.sources.exaBuyers.auditDiscoveredSites &&
      selectedCities.length > 0 &&
      localCfg.categories.length > 0 &&
      !context.signal?.aborted
    ) {
      const targetCats = localCfg.categories.slice(0, 2).join(' or ');
      const perCityLimit = selectedCities.length > 1 ? 4 : 6;

      for (const targetCity of selectedCities) {
        if (context.signal?.aborted) break;
        const bizQuery = `independent local ${targetCats} businesses in ${targetCity} official website`;
        context.logger(`[exa-buyers] Discovering ${targetCats} business websites in ${targetCity}...`);

        try {
          const bizResponse = await runWithExaFallback(
            apiKeys,
            async (apiKey) => {
              const exa = new Exa(apiKey);
              return exa.search(
                bizQuery,
                {
                  type: 'auto',
                  objective:
                    `Find official websites of independent local ${targetCats} businesses in ${targetCity} so they can be audited for website, mobile, SEO, booking, or security gaps. ` +
                    'Rank individual business homepages first and exclude review directories, aggregators, and social media profiles.',
                  contents: { highlights: true }
                },
                { signal: context.signal }
              );
            },
            { logger: context.logger, signal: context.signal }
          );

          const businessUrls = Array.from(
            new Set(
              (bizResponse.results ?? [])
                .map((r) => normalizeUrl(r.url))
                .filter((u): u is string => Boolean(u && isLikelyBusinessHomepage(u)))
            )
          ).slice(0, perCityLimit);

          if (businessUrls.length > 0) {
            context.logger(
              `[exa-buyers] Auditing ${businessUrls.length} ${targetCity} business website(s)...`
            );
            const audited = await mapWithConcurrency(businessUrls, 3, async (url): Promise<RawCandidate> => {
              const audit = await auditWebsite(url, {
                businessCategory: localCfg.categories[0],
                timeoutMs: 7500,
                signal: context.signal
              });
              const hostname = new URL(url).hostname.replace(/^www\./, '');
              const cleanedTitle = audit.title?.replace(/^https?:\/\//i, '').replace(/\/$/, '').trim();
              const title =
                cleanedTitle && cleanedTitle.toLowerCase() !== hostname.toLowerCase()
                  ? `${hostname} — ${audit.title!.slice(0, 55)}`
                  : hostname;
              return {
                sourceId: 'exa-buyers',
                sourceName: 'Exa AI Search',
                customerType: 'smb-business',
                title,
                description:
                  audit.issues.length > 0
                    ? `Local ${localCfg.categories[0]} in ${targetCity}. ${audit.issues.map((i) => i.label).join('; ')}.`
                    : `Local ${localCfg.categories[0]} in ${targetCity}.`,
                url: audit.finalUrl || url,
                websiteUrl: audit.finalUrl || url,
                location: targetCity,
                category: localCfg.categories[0],
                publishedAt: new Date().toISOString(),
                audit,
                contacts: { ...audit.contacts, location: targetCity },
                tags: ['exa', 'local-smb', localCfg.categories[0], targetCity]
              };
            });
            all.push(...audited);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          context.logger(`[exa-buyers] Business website discovery skipped for ${targetCity}: ${msg}`);
        }
      }
    }

    return all;
  }
};
