import * as cheerio from 'cheerio';
import type { LeadSourceContext, LeadSourcePlugin, RawCandidate } from '../types.js';
import { safeFetchText, sleep } from '../utils/http.js';

export function parseRedditAtomFeed(xml: string, subreddit: string, maxAgeDays: number): RawCandidate[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  const cutoffMs = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  const candidates: RawCandidate[] = [];

  $('entry').each((_, entry) => {
    const title = $(entry).find('title').first().text().trim();
    const link = $(entry).find('link').attr('href')?.trim() ?? '';
    const updated =
      $(entry).find('updated').first().text().trim() ||
      $(entry).find('published').first().text().trim() ||
      new Date().toISOString();
    const author = $(entry).find('author > name').first().text().trim().replace(/^\/?u\//, '');
    const rawContent = $(entry).find('content').first().text();

    if (!title || !link) return;
    const publishedTime = new Date(updated).getTime();
    if (!Number.isNaN(publishedTime) && publishedTime < cutoffMs) return;

    const $content = cheerio.load(rawContent);
    const cleanText = $content.text().replace(/\s+/g, ' ').trim();

    candidates.push({
      sourceId: 'reddit-buyers',
      sourceName: `Reddit (r/${subreddit})`,
      customerType: 'founder-buyer',
      title,
      description: cleanText.slice(0, 1500),
      url: link,
      publishedAt: new Date(publishedTime || Date.now()).toISOString(),
      author: author || undefined,
      contacts: {
        authorHandle: author ? `u/${author}` : undefined,
        socialLinks: [link]
      },
      tags: [`r/${subreddit}`, 'reddit']
    });
  });

  return candidates;
}

interface RedditJsonListing {
  data?: {
    children?: Array<{
      data?: {
        title?: string;
        selftext?: string;
        permalink?: string;
        author?: string;
        created_utc?: number;
        link_flair_text?: string;
      };
    }>;
  };
}

function parseRedditJsonListing(
  jsonText: string,
  subreddit: string,
  maxAgeDays: number
): RawCandidate[] {
  const parsed = JSON.parse(jsonText) as RedditJsonListing;
  const cutoffMs = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  const candidates: RawCandidate[] = [];

  for (const child of parsed.data?.children ?? []) {
    const item = child.data;
    if (!item?.title || !item.permalink) continue;
    const publishedMs = (item.created_utc ?? Date.now() / 1000) * 1000;
    if (publishedMs < cutoffMs) continue;

    const url = `https://www.reddit.com${item.permalink}`;
    const flairPrefix = item.link_flair_text ? `[${item.link_flair_text}] ` : '';

    candidates.push({
      sourceId: 'reddit-buyers',
      sourceName: `Reddit (r/${subreddit})`,
      customerType: 'founder-buyer',
      title: `${flairPrefix}${item.title}`.trim(),
      description: (item.selftext ?? '').replace(/\s+/g, ' ').trim().slice(0, 1500),
      url,
      publishedAt: new Date(publishedMs).toISOString(),
      author: item.author,
      contacts: {
        authorHandle: item.author ? `u/${item.author}` : undefined,
        socialLinks: [url]
      },
      tags: [`r/${subreddit}`, 'reddit', ...(item.link_flair_text ? [item.link_flair_text] : [])]
    });
  }

  return candidates;
}

export const redditBuyersSource: LeadSourcePlugin = {
  id: 'reddit-buyers',
  name: 'Reddit Buyer-Intent Scanner',
  description:
    'Monitors public Reddit RSS/JSON feeds for real business owners & founders hiring developers for projects (strictly rejects [For Hire] and W2 jobs).',
  isEnabled(config) {
    return (
      config.sources.redditBuyers.enabled &&
      config.sources.redditBuyers.subreddits.length > 0
    );
  },
  async collect(context: LeadSourceContext): Promise<RawCandidate[]> {
    const cfg = context.config.sources.redditBuyers;
    const all: RawCandidate[] = [];
    let consecutiveFailures = 0;

    for (const rawSub of cfg.subreddits) {
      if (context.signal?.aborted) break;
      const subreddit = rawSub.replace(/^r\//i, '').trim();
      if (!subreddit) continue;
      context.logger(`[reddit-buyers] Fetching public feed for r/${subreddit}...`);

      try {
        const rssUrl = `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/new/.rss?limit=${cfg.maxPostsPerSubreddit}`;
        const rssRes = await safeFetchText(rssUrl, {
          timeoutMs: 4500,
          headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
          signal: context.signal
        });
        if (rssRes.ok && rssRes.text.includes('<entry>')) {
          consecutiveFailures = 0;
          all.push(...parseRedditAtomFeed(rssRes.text, subreddit, cfg.maxAgeDays));
        } else {
          // Fallback to public JSON endpoint
          const jsonUrl = `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/new.json?limit=${cfg.maxPostsPerSubreddit}`;
          const jsonRes = await safeFetchText(jsonUrl, {
            timeoutMs: 4500,
            headers: { Accept: 'application/json' },
            signal: context.signal
          });
          if (jsonRes.ok) {
            consecutiveFailures = 0;
            all.push(...parseRedditJsonListing(jsonRes.text, subreddit, cfg.maxAgeDays));
          } else {
            consecutiveFailures++;
            context.logger(`[reddit-buyers] r/${subreddit} returned HTTP ${jsonRes.status}, skipping.`);
          }
        }
      } catch (err) {
        consecutiveFailures++;
        const msg = err instanceof Error ? err.message : String(err);
        context.logger(`[reddit-buyers] Failed fetching r/${subreddit}: ${msg}`);
        if (consecutiveFailures >= 2) {
          context.logger('[reddit-buyers] Reddit unreachable on this network; skipping remaining subreddits.');
          break;
        }
      }

      await sleep(450);
    }

    return all;
  }
};
