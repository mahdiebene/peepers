import { describe, expect, it } from 'vitest';
import { buildConfigFromPreset } from '../src/config/presets.js';
import {
  parseExaBuyerResponse,
  resetExaKeyHealthForTests,
  resolveExaApiKeys,
  runWithExaFallback
} from '../src/sources/exa-buyers.js';
import { parseGitHubBountyIssues } from '../src/sources/github-bounties.js';
import { parseHnAlgoliaHits } from '../src/sources/hn-buyers.js';
import {
  buildCandidateFromNominatimPoi,
  buildOsmCandidateFromElement,
  resolveOsmRules
} from '../src/sources/local-business.js';
import { parseRedditAtomFeed } from '../src/sources/reddit-buyers.js';
import { parseRssOrAtomFeed } from '../src/sources/rss-signals.js';

describe('Free Customer Lead Source Parsers', () => {
  it('maps friendly business categories to OpenStreetMap rules and builds SMB candidates', () => {
    expect(resolveOsmRules('dentist')).toEqual([{ key: 'amenity', value: 'dentist' }]);
    expect(resolveOsmRules('salon').length).toBe(2);

    const candidate = buildOsmCandidateFromElement(
      {
        type: 'node',
        id: 123456,
        tags: {
          name: 'Oakwood Bakery',
          phone: '+1 512-555-0102',
          'addr:housenumber': '402',
          'addr:street': 'Congress Ave',
          'addr:city': 'Austin'
        }
      },
      'bakery',
      'Austin, Texas'
    );

    expect(candidate).not.toBeNull();
    expect(candidate?.customerType).toBe('smb-business');
    expect(candidate?.noWebsite).toBe(true);
    expect(candidate?.contacts?.phone).toBe('+1 512-555-0102');
    expect(candidate?.location).toContain('402 Congress Ave');

    // Generic unnamed placeholder rejected; real Nominatim POI accepted with address
    expect(buildCandidateFromNominatimPoi({ name: 'Dentist', osm_type: 'node', osm_id: 1 }, 'dentist', 'Austin')).toBeNull();
    const nomCandidate = buildCandidateFromNominatimPoi(
      {
        name: 'Euro Dental Care',
        osm_type: 'node',
        osm_id: 4539399892,
        address: { road: 'Road 14', suburb: 'Kallyanpur', city: 'Dhaka' },
        extratags: { phone: '+880 1711-000000' }
      },
      'dentist',
      'Dhaka'
    );
    expect(nomCandidate).not.toBeNull();
    expect(nomCandidate?.title).toBe('Euro Dental Care (dentist)');
    expect(nomCandidate?.location).toContain('Dhaka');
    expect(nomCandidate?.noWebsite).toBe(true);
    expect(nomCandidate?.contacts?.phone).toBe('+880 1711-000000');
  });

  it('parses Reddit public Atom XML feeds cleanly', () => {
    const nowIso = new Date().toISOString();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <title>[Hiring] Need a Shopify developer to fix checkout ($800)</title>
          <link href="https://www.reddit.com/r/forhire/comments/xyz/shopify_help/" />
          <updated>${nowIso}</updated>
          <author><name>/u/store_owner_99</name></author>
          <content type="html">&lt;p&gt;Looking for someone to fix our Shopify store cart ASAP.&lt;/p&gt;</content>
        </entry>
      </feed>`;

    const items = parseRedditAtomFeed(xml, 'forhire', 14);
    expect(items).toHaveLength(1);
    expect(items[0].author).toBe('store_owner_99');
    expect(items[0].description).toContain('Shopify store cart ASAP');
    expect(items[0].customerType).toBe('founder-buyer');
  });

  it('parses Hacker News Algolia hits while excluding Who-is-Hiring W2 threads', () => {
    const candidates = parseHnAlgoliaHits([
      {
        objectID: '111',
        title: 'Ask HN: Who is hiring? (December 2026)',
        story_text: 'Post your full-time roles here',
        author: 'whoishiring',
        created_at: new Date().toISOString()
      },
      {
        objectID: '222',
        title: 'Ask HN: Looking for a freelance Next.js developer to build our B2B MVP',
        story_text: 'We have a $5k budget to ship a prototype this month.',
        author: 'founder_jane',
        created_at: new Date().toISOString()
      }
    ]);

    expect(candidates).toHaveLength(1);
    expect(candidates[0].url).toBe('https://news.ycombinator.com/item?id=222');
    expect(candidates[0].author).toBe('founder_jane');
  });

  it('parses GitHub paid/bounty issues into paid-bounty candidates', () => {
    const items = parseGitHubBountyIssues([
      {
        id: 10,
        html_url: 'https://github.com/acme/sdk/issues/42',
        title: 'Add Stripe webhook signature helper ($400 bounty)',
        body: 'Paying $400 bounty upon merged PR with tests.',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        repository_url: 'https://api.github.com/repos/acme/sdk',
        user: { login: 'acme-cto', html_url: 'https://github.com/acme-cto' },
        labels: [{ name: 'bounty' }, { name: 'typescript' }]
      }
    ]);

    expect(items).toHaveLength(1);
    expect(items[0].customerType).toBe('paid-bounty');
    expect(items[0].title).toBe('[acme/sdk] Add Stripe webhook signature helper ($400 bounty)');
  });

  it('parses standard RSS 2.0 feeds with product audit mode', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0"><channel>
        <item>
          <title>Acme Invoice App</title>
          <link>https://acme-invoice.example</link>
          <pubDate>${new Date().toUTCString()}</pubDate>
          <description><![CDATA[<p>New invoicing app for freelancers.</p>]]></description>
        </item>
      </channel></rss>`;

    const items = parseRssOrAtomFeed(xml, 'Launches', 7, true);
    expect(items).toHaveLength(1);
    expect(items[0].customerType).toBe('product-audit');
    expect(items[0].websiteUrl).toBe('https://acme-invoice.example/');
  });

  it('parses Exa structured buyer output and merges result highlights and contacts', () => {
    const items = parseExaBuyerResponse(
      {
        results: [
          {
            url: 'https://indieforum.example/threads/need-nextjs-dev',
            title: 'Need Next.js developer for dental booking portal',
            author: 'dr_maya',
            publishedDate: new Date().toISOString(),
            highlights: ['Looking for a freelance Next.js developer with a $3,000 budget.']
          }
        ],
        output: {
          content: {
            customers: [
              {
                title: 'Dental clinic needs Next.js booking portal',
                url: 'https://indieforum.example/threads/need-nextjs-dev',
                customerName: 'Dr. Maya',
                needSummary: 'Needs a freelance Next.js developer to build a mobile-friendly booking portal.',
                budget: '$3,000',
                contact: 'maya@smileclinic.test'
              }
            ]
          }
        }
      },
      ['Next.js', 'React']
    );

    expect(items).toHaveLength(1);
    expect(items[0].sourceId).toBe('exa-buyers');
    expect(items[0].budgetText).toBe('$3,000');
    expect(items[0].contacts?.email).toBe('maya@smileclinic.test');
    expect(items[0].description).toContain('booking portal');
  });

  it('falls back cleanly to Exa raw highlights when structured output is absent', () => {
    const items = parseExaBuyerResponse(
      {
        results: [
          {
            url: 'https://community.example/post/42',
            title: 'Looking to hire a React freelancer to fix our store',
            publishedDate: new Date().toISOString(),
            highlights: ['Willing to pay $1,200 to rebuild our slow checkout page.']
          }
        ]
      },
      ['React']
    );

    expect(items).toHaveLength(1);
    expect(items[0].url).toBe('https://community.example/post/42');
    expect(items[0].description).toContain('$1,200');
  });

  it('resolves multiple Exa API keys in priority order and automatically fails over on key errors', async () => {
    resetExaKeyHealthForTests();
    const cfg = buildConfigFromPreset('web-dev');
    const keys = resolveExaApiKeys(cfg, {
      EXA_API_KEY: 'key-primary, key-inline-2',
      EXA_API_KEYS: 'key-inline-2,key-list-3',
      EXA_API_KEY_FALLBACK: 'key-fallback-4',
      EXA_API_KEY_2: 'key-numbered-5'
    });
    expect(keys).toEqual([
      'key-primary',
      'key-inline-2',
      'key-list-3',
      'key-fallback-4',
      'key-numbered-5'
    ]);

    const logs: string[] = [];
    const triedFirstRun: string[] = [];
    const result1 = await runWithExaFallback(
      ['secret-key-alpha', 'secret-key-beta', 'secret-key-gamma'],
      async (apiKey) => {
        triedFirstRun.push(apiKey);
        if (apiKey === 'secret-key-alpha') {
          throw new Error('HTTP 402 Payment Required: insufficient credits');
        }
        return `ok:${apiKey}`;
      },
      { logger: (m) => logs.push(m), nowMs: () => 1_000_000 }
    );

    expect(result1).toBe('ok:secret-key-beta');
    expect(triedFirstRun).toEqual(['secret-key-alpha', 'secret-key-beta']);
    expect(logs.join('\n')).toContain('falling back to key #2/3');
    // Never leak raw secret keys into logs
    expect(logs.join('\n')).not.toContain('secret-key-alpha');
    expect(logs.join('\n')).not.toContain('secret-key-beta');

    // Next call within cooldown skips dead key #1 and goes straight to healthy key #2
    const triedSecondRun: string[] = [];
    const result2 = await runWithExaFallback(
      ['secret-key-alpha', 'secret-key-beta', 'secret-key-gamma'],
      async (apiKey) => {
        triedSecondRun.push(apiKey);
        return `ok:${apiKey}`;
      },
      { nowMs: () => 1_005_000 }
    );
    expect(result2).toBe('ok:secret-key-beta');
    expect(triedSecondRun).toEqual(['secret-key-beta']);
    resetExaKeyHealthForTests();
  });
});
