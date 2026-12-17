import type { CustomerLead } from '../types.js';
import { matchesLeadSearch, computeLeadStats, type LeadQueryFilters, type LeadStats, type ScanRunRecord } from './types.js';

const DEMO_NOW = '2026-12-16T09:00:00.000Z';

export const DEMO_LEADS: CustomerLead[] = [
  {
    id: 'demo_northside_dental',
    fingerprint: 'demo_northside_dental',
    sourceId: 'local-business',
    sourceName: 'Local Business Opportunity Finder',
    customerType: 'smb-business',
    title: 'Northside Dental Studio — Missing HTTPS & Mobile Booking',
    summary: 'Established dental clinic running an unencrypted HTTP site with no mobile viewport or online booking.',
    description:
      'Live audit found unencrypted HTTP, missing mobile viewport meta tag, 2.8s TTFB, and no online appointment scheduling widget.',
    url: 'https://peepers.tech',
    score: 92,
    tier: 'hot',
    status: 'new',
    notes: '',
    location: 'Austin, TX',
    category: 'dentist',
    matchedSkills: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
    painPoints: [
      'Website does not use HTTPS (browsers display a "Not Secure" warning)',
      'Missing responsive mobile viewport (<meta name="viewport">)',
      'No online appointment booking / scheduling widget detected',
      'Slow server response time (2,840ms TTFB)'
    ],
    buyerSignals: [
      'Local healthcare clinic losing mobile appointment bookings',
      'Public business email listed on homepage'
    ],
    contacts: {
      email: 'hello@northside-dental-demo.example',
      phone: '(512) 555-0194',
      website: 'http://northside-dental-demo.example',
      location: 'Austin, TX',
      socialLinks: []
    },
    audit: {
      url: 'http://northside-dental-demo.example',
      finalUrl: 'http://northside-dental-demo.example/',
      reachable: true,
      httpStatus: 200,
      isHttps: false,
      responseTimeMs: 2840,
      htmlBytes: 184000,
      title: 'Northside Dental Studio',
      hasViewport: false,
      hasOpenGraph: false,
      hasCanonical: false,
      hasStructuredData: false,
      hasFavicon: true,
      copyrightYear: 2019,
      techStack: ['WordPress (Legacy)'],
      securityHeaders: { hsts: false, csp: false, xFrameOptions: false, xContentTypeOptions: false },
      hasBookingWidget: false,
      hasLiveChat: false,
      hasAnalytics: false,
      hasEcommerce: false,
      issues: [
        {
          code: 'no_https',
          category: 'security',
          severity: 'high',
          label: 'No HTTPS encryption',
          detail: 'Site serves over plain HTTP — browsers flag it as Not Secure.'
        },
        {
          code: 'no_viewport',
          category: 'mobile',
          severity: 'high',
          label: 'Not mobile-friendly',
          detail: 'Missing responsive viewport meta tag.'
        },
        {
          code: 'no_booking',
          category: 'automation',
          severity: 'medium',
          label: 'No online booking detected',
          detail: 'Patients cannot self-schedule appointments online.'
        }
      ],
      contacts: {
        email: 'hello@northside-dental-demo.example',
        phone: '(512) 555-0194',
        website: 'http://northside-dental-demo.example',
        socialLinks: []
      }
    },
    pitchDraft:
      'Hi Northside Dental Studio team — I noticed your site currently loads over unencrypted HTTP (browsers flag it as "Not Secure") and doesn\'t offer mobile-friendly online booking. I design and build fast Next.js sites for local clinics and would be happy to send a quick 2-minute teardown of what\'s costing bookings.',
    aiEnhanced: false,
    publishedAt: DEMO_NOW,
    discoveredAt: DEMO_NOW,
    updatedAt: DEMO_NOW
  },
  {
    id: 'demo_saas_portal_rebuild',
    fingerprint: 'demo_saas_portal_rebuild',
    sourceId: 'exa-buyers',
    sourceName: 'Exa AI Buyer Search',
    customerType: 'founder-buyer',
    title: 'Looking for a Full-Stack Next.js Developer to Rebuild B2B Analytics Portal',
    summary: 'B2B logistics founder seeking an independent engineer for a 4-week customer dashboard rebuild ($6,000 USD).',
    description:
      'Founder requesting fixed-scope contractor to migrate legacy admin portal to Next.js + TypeScript with role-based access and CSV exports.',
    url: 'https://peepers.tech',
    score: 88,
    tier: 'hot',
    status: 'new',
    notes: '',
    budgetText: '$6,000 USD',
    matchedSkills: ['Next.js', 'TypeScript', 'React', 'PostgreSQL'],
    painPoints: [
      'Legacy dashboard suffers slow load times and broken mobile tables',
      'Explicitly seeking freelance/contract builder with $6,000 budget'
    ],
    buyerSignals: [
      'Explicit budget stated ($6,000 USD)',
      'Direct founder buyer request — passed Customer-Only Gate'
    ],
    contacts: {
      authorHandle: '@founder-demo',
      socialLinks: []
    },
    pitchDraft:
      'Hi — saw your request for a Next.js + TypeScript rebuild of your B2B analytics portal. I specialize in fast, clean React dashboards with clean data exports and can share a concrete 4-week milestone breakdown within your $6,000 budget.',
    aiEnhanced: false,
    publishedAt: DEMO_NOW,
    discoveredAt: DEMO_NOW,
    updatedAt: DEMO_NOW
  },
  {
    id: 'demo_oak_ember_roasters',
    fingerprint: 'demo_oak_ember_roasters',
    sourceId: 'domain-audit',
    sourceName: 'Target Domain Auditor',
    customerType: 'product-audit',
    title: 'Oak & Ember Coffee Roasters — Retail Site Without Online Checkout',
    summary: 'Specialty coffee roaster with an active storefront brochure site but zero online ordering or subscription checkout.',
    description:
      'Website loads cleanly over HTTPS but lacks e-commerce checkout, Open Graph tags, and analytics tracking.',
    url: 'https://peepers.tech',
    score: 79,
    tier: 'warm',
    status: 'saved',
    notes: 'Great candidate for a Shopify / Stripe coffee subscription build.',
    location: 'Portland, OR',
    category: 'boutique',
    matchedSkills: ['Next.js', 'Stripe', 'Shopify', 'Technical SEO'],
    painPoints: [
      'Retail shop lacks online store or subscription checkout',
      'Missing Open Graph tags and analytics tracking'
    ],
    buyerSignals: ['Specialty retail brand with high repeat-purchase potential'],
    contacts: {
      email: 'orders@oak-ember-demo.example',
      website: 'https://oak-ember-demo.example',
      location: 'Portland, OR',
      socialLinks: []
    },
    pitchDraft:
      'Hi Oak & Ember team — love your roasts, and noticed visitors on your website can\'t order beans or set up recurring bags online yet. I build fast storefront checkouts for local roasters and can mock up a quick ordering flow for you to review.',
    aiEnhanced: false,
    publishedAt: DEMO_NOW,
    discoveredAt: DEMO_NOW,
    updatedAt: DEMO_NOW
  },
  {
    id: 'demo_ts_sdk_bounty',
    fingerprint: 'demo_ts_sdk_bounty',
    sourceId: 'github-bounties',
    sourceName: 'GitHub Paid Issues & Bounties',
    customerType: 'paid-bounty',
    title: 'Paid Bounty ($1,500): Streaming Webhook Verification & TypeScript SDK',
    summary: 'Open-source developer tools startup funding a standalone TypeScript SDK milestone ($1,500 bounty).',
    description:
      'Clear spec, passing test harness required, immediate payout on merged PR.',
    url: 'https://peepers.tech',
    score: 74,
    tier: 'warm',
    status: 'new',
    notes: '',
    budgetText: '$1,500',
    matchedSkills: ['TypeScript', 'Node.js', 'Webhooks'],
    painPoints: ['Team needs TypeScript SDK shipped quickly without full-time hiring'],
    buyerSignals: ['Paid bounty issue with verified $1,500 payout'],
    contacts: {
      authorHandle: 'acme-devtools-demo',
      socialLinks: []
    },
    pitchDraft:
      'Hi team — I have shipped multiple zero-dependency TypeScript SDKs with HMAC webhook verification and Vitest suites. Happy to take this $1,500 milestone on and open a draft PR within 48 hours.',
    aiEnhanced: false,
    publishedAt: DEMO_NOW,
    discoveredAt: DEMO_NOW,
    updatedAt: DEMO_NOW
  }
];

export const DEMO_SCAN_RUNS: ScanRunRecord[] = [
  {
    runId: 'demo_run_1',
    startedAt: '2026-12-16T08:59:51.000Z',
    finishedAt: DEMO_NOW,
    totalFetched: 47,
    totalQualified: 4,
    totalRejected: 43,
    newLeads: 4,
    updatedLeads: 0,
    notifiedCount: 0
  }
];

export function queryDemoLeads(filters: LeadQueryFilters = {}): CustomerLead[] {
  const term = filters.search?.trim().toLowerCase();
  const results = DEMO_LEADS.filter((lead) => {
    if (filters.statuses?.length && !filters.statuses.includes(lead.status)) return false;
    if (filters.status && filters.status !== 'all' && lead.status !== filters.status) return false;
    if (filters.areaRun && lead.contacts.area?.runId !== filters.areaRun) return false;
    if (filters.tier && filters.tier !== 'all' && lead.tier !== filters.tier) return false;
    if (filters.customerType && filters.customerType !== 'all' && lead.customerType !== filters.customerType) {
      return false;
    }
    if (filters.sourceId && filters.sourceId !== 'all' && lead.sourceId !== filters.sourceId) return false;
    if (typeof filters.minScore === 'number' && !Number.isNaN(filters.minScore) && lead.score < filters.minScore) {
      return false;
    }
    return !term || matchesLeadSearch(lead, term);
  });
  results.sort((a, b) =>
    (filters.sort === 'newest' ? 0 : b.score - a.score) ||
    b.discoveredAt.localeCompare(a.discoveredAt) || a.id.localeCompare(b.id)
  );
  return results.slice(filters.offset ?? 0, (filters.offset ?? 0) + (filters.limit ?? 200));
}

export function getDemoStats(): LeadStats {
  return computeLeadStats(DEMO_LEADS);
}
