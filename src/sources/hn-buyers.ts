import type { LeadSourceContext, LeadSourcePlugin, RawCandidate } from '../types.js';
import { safeFetchText, sleep } from '../utils/http.js';

interface HnHit {
  objectID: string;
  title?: string;
  story_title?: string;
  story_text?: string;
  comment_text?: string;
  author?: string;
  url?: string;
  created_at?: string;
  created_at_i?: number;
  _tags?: string[];
}

interface HnAlgoliaResponse {
  hits?: HnHit[];
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseHnAlgoliaHits(hits: HnHit[]): RawCandidate[] {
  const results: RawCandidate[] = [];
  for (const hit of hits) {
    const title = (hit.title || hit.story_title || '').trim();
    if (!title) continue;
    // Explicitly skip standard HN W2 employment threads
    if (/ask hn:\s*who is hiring/i.test(title) || /who wants to be hired/i.test(title)) {
      continue;
    }
    const rawBody = hit.story_text || hit.comment_text || '';
    const description = stripHtmlTags(rawBody).slice(0, 1500);
    const hnUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;

    results.push({
      sourceId: 'hn-buyers',
      sourceName: 'Hacker News (Algolia)',
      customerType: 'founder-buyer',
      title,
      description: description || title,
      url: hnUrl,
      websiteUrl: hit.url || undefined,
      publishedAt: hit.created_at ?? new Date((hit.created_at_i ?? Date.now() / 1000) * 1000).toISOString(),
      author: hit.author,
      contacts: {
        authorHandle: hit.author ? `hn:${hit.author}` : undefined,
        website: hit.url || undefined,
        socialLinks: [hnUrl]
      },
      tags: ['hacker-news', ...(hit._tags ?? [])]
    });
  }
  return results;
}

export const hnBuyersSource: LeadSourcePlugin = {
  id: 'hn-buyers',
  name: 'Hacker News Buyer Signals',
  description:
    'Searches Hacker News via the free Algolia API for founders asking for technical builders, audits, or contractors (excludes W2 Who-is-Hiring threads).',
  isEnabled(config) {
    return config.sources.hnBuyers.enabled && config.sources.hnBuyers.queries.length > 0;
  },
  async collect(context: LeadSourceContext): Promise<RawCandidate[]> {
    const cfg = context.config.sources.hnBuyers;
    const cutoffSec = Math.floor((Date.now() - cfg.maxAgeDays * 24 * 60 * 60 * 1000) / 1000);
    const seenIds = new Set<string>();
    const all: RawCandidate[] = [];

    for (const query of cfg.queries) {
      context.logger(`[hn-buyers] Querying HN Algolia for "${query}"...`);
      const params = new URLSearchParams({
        query,
        tags: '(story,ask_hn)',
        numericFilters: `created_at_i>${cutoffSec}`,
        hitsPerPage: String(Math.min(cfg.limit, 30))
      });
      const url = `https://hn.algolia.com/api/v1/search_by_date?${params.toString()}`;

      try {
        const res = await safeFetchText(url, {
          timeoutMs: 9000,
          headers: { Accept: 'application/json' },
          signal: context.signal
        });
        if (!res.ok) {
          context.logger(`[hn-buyers] Algolia returned HTTP ${res.status} for "${query}"`);
          continue;
        }
        const payload = JSON.parse(res.text) as HnAlgoliaResponse;
        for (const candidate of parseHnAlgoliaHits(payload.hits ?? [])) {
          if (seenIds.has(candidate.url)) continue;
          seenIds.add(candidate.url);
          all.push(candidate);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        context.logger(`[hn-buyers] Error querying "${query}": ${msg}`);
      }

      await sleep(350);
    }

    return all;
  }
};
