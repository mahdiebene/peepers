import * as cheerio from 'cheerio';
import type { LeadSourceContext, LeadSourcePlugin, RawCandidate } from '../types.js';
import { auditWebsite } from '../core/auditor.js';
import { mapWithConcurrency, normalizeUrl, safeFetchText, sleep } from '../utils/http.js';

export function parseRssOrAtomFeed(
  xml: string,
  feedName: string,
  maxAgeDays: number,
  auditLinks: boolean
): RawCandidate[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  const cutoffMs = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  const items: RawCandidate[] = [];

  // RSS 2.0 <item>
  $('item').each((_, el) => {
    const title = $(el).find('title').first().text().trim();
    const link = $(el).find('link').first().text().trim();
    const pubDate = $(el).find('pubDate').first().text().trim();
    const rawDesc =
      $(el).find('content\\:encoded').first().text() || $(el).find('description').first().text();
    const author = $(el).find('author').first().text().trim() || $(el).find('dc\\:creator').first().text().trim();

    if (!title || !link) return;
    const ts = pubDate ? new Date(pubDate).getTime() : Date.now();
    if (!Number.isNaN(ts) && ts < cutoffMs) return;

    const cleanDesc = cheerio.load(rawDesc).text().replace(/\s+/g, ' ').trim();
    items.push({
      sourceId: 'rss-signals',
      sourceName: `RSS: ${feedName}`,
      customerType: auditLinks ? 'product-audit' : 'founder-buyer',
      title,
      description: cleanDesc.slice(0, 1500) || title,
      url: link,
      websiteUrl: auditLinks ? normalizeUrl(link) ?? undefined : undefined,
      publishedAt: new Date(Number.isNaN(ts) ? Date.now() : ts).toISOString(),
      author: author || undefined,
      tags: ['rss', feedName]
    });
  });

  // Atom <entry>
  if (items.length === 0) {
    $('entry').each((_, el) => {
      const title = $(el).find('title').first().text().trim();
      const link =
        $(el).find('link[rel="alternate"]').attr('href')?.trim() ||
        $(el).find('link').first().attr('href')?.trim() ||
        '';
      const updated =
        $(el).find('updated').first().text().trim() || $(el).find('published').first().text().trim();
      const rawDesc = $(el).find('content').first().text() || $(el).find('summary').first().text();
      const author = $(el).find('author > name').first().text().trim();

      if (!title || !link) return;
      const ts = updated ? new Date(updated).getTime() : Date.now();
      if (!Number.isNaN(ts) && ts < cutoffMs) return;

      const cleanDesc = cheerio.load(rawDesc).text().replace(/\s+/g, ' ').trim();
      items.push({
        sourceId: 'rss-signals',
        sourceName: `RSS: ${feedName}`,
        customerType: auditLinks ? 'product-audit' : 'founder-buyer',
        title,
        description: cleanDesc.slice(0, 1500) || title,
        url: link,
        websiteUrl: auditLinks ? normalizeUrl(link) ?? undefined : undefined,
        publishedAt: new Date(Number.isNaN(ts) ? Date.now() : ts).toISOString(),
        author: author || undefined,
        tags: ['rss', feedName]
      });
    });
  }

  return items;
}

export const rssSignalsSource: LeadSourcePlugin = {
  id: 'rss-signals',
  name: 'Custom RSS/Atom Customer Feeds',
  description:
    'Monitors any public RSS/Atom feeds (startup launches, niche forums, buyer boards) and optionally audits linked websites.',
  isEnabled(config) {
    return config.sources.rssSignals.enabled && config.sources.rssSignals.feeds.length > 0;
  },
  async collect(context: LeadSourceContext): Promise<RawCandidate[]> {
    const cfg = context.config.sources.rssSignals;
    const all: RawCandidate[] = [];

    for (const feed of cfg.feeds) {
      context.logger(`[rss-signals] Fetching feed "${feed.name}" (${feed.url})...`);
      try {
        const res = await safeFetchText(feed.url, {
          timeoutMs: 9000,
          headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
          signal: context.signal
        });
        if (!res.ok) {
          context.logger(`[rss-signals] Feed "${feed.name}" returned HTTP ${res.status}`);
          continue;
        }
        const parsed = parseRssOrAtomFeed(res.text, feed.name, cfg.maxAgeDays, Boolean(feed.auditLinks));
        const limited = parsed.slice(0, 15);

        if (feed.auditLinks && limited.length > 0) {
          context.logger(`[rss-signals] Auditing ${limited.length} product link(s) from "${feed.name}"...`);
          await mapWithConcurrency(limited, 3, async (candidate) => {
            if (!candidate.websiteUrl) return;
            const audit = await auditWebsite(candidate.websiteUrl, {
              timeoutMs: 8000,
              signal: context.signal
            });
            candidate.audit = audit;
            candidate.contacts = audit.contacts;
          });
        }

        all.push(...limited);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        context.logger(`[rss-signals] Failed reading "${feed.name}": ${msg}`);
      }
      await sleep(400);
    }

    return all;
  }
};
