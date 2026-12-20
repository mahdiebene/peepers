import { describe, expect, it } from 'vitest';
import { buildConfigFromPreset } from '../src/config/presets.js';
import { analyzeHtmlForAudit } from '../src/core/auditor.js';
import { extractBudget, qualifyCandidate } from '../src/core/qualifier.js';
import type { RawCandidate } from '../src/types.js';

describe('Customer-Only Qualification Engine', () => {
  const webDevProfile = buildConfigFromPreset('web-dev').profile;
  const securityProfile = buildConfigFromPreset('security-devops').profile;
  const ecommerceProfile = buildConfigFromPreset('ecommerce').profile;

  it('rejects [For Hire] developer self-promotion posts', () => {
    const candidate: RawCandidate = {
      sourceId: 'reddit-buyers',
      sourceName: 'Reddit (r/forhire)',
      customerType: 'founder-buyer',
      title: '[For Hire] Full-stack React & Next.js developer available for new websites',
      description: 'Hire me! Check out my portfolio and DM me for web design services starting at $500.',
      url: 'https://www.reddit.com/r/forhire/comments/abc1',
      publishedAt: new Date().toISOString()
    };

    const result = qualifyCandidate(candidate, webDevProfile);
    expect(result.accepted).toBe(false);
    expect(result.rejectionReason).toMatch(/self-promotion/i);
  });

  it('rejects W2 full-time employment and recruiter job listings', () => {
    const candidate: RawCandidate = {
      sourceId: 'reddit-buyers',
      sourceName: 'Reddit (r/forhire)',
      customerType: 'founder-buyer',
      title: '[Hiring] Senior Frontend Engineer - Remote (React / Next.js)',
      description:
        'Full-time role with base salary range $150k-$180k, 401(k) match, health insurance, and paid time off. Apply here: https://boards.greenhouse.io/acme/jobs/123',
      url: 'https://www.reddit.com/r/forhire/comments/abc2',
      publishedAt: new Date().toISOString()
    };

    const result = qualifyCandidate(candidate, webDevProfile);
    expect(result.accepted).toBe(false);
    expect(result.rejectionReason).toMatch(/full-time W2 job/i);
  });

  it('accepts genuine paying freelance buyers and extracts budget + tailored pitch', () => {
    const candidate: RawCandidate = {
      sourceId: 'reddit-buyers',
      sourceName: 'Reddit (r/forhire)',
      customerType: 'founder-buyer',
      title: '[Hiring] Need a developer to redesign our small business website ($2,500 budget)',
      description:
        'Our dental clinic website is outdated WordPress and broken on mobile. Looking for a freelance React / Next.js developer for a one-off project. Willing to pay $2,500 fixed-price.',
      url: 'https://www.reddit.com/r/forhire/comments/abc3',
      publishedAt: new Date().toISOString(),
      author: 'clinic_owner_tx'
    };

    const result = qualifyCandidate(candidate, webDevProfile);
    expect(result.accepted).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.tier).toBe('hot');
    expect(result.budgetText).toBe('$2,500');
    expect(result.matchedSkills.length).toBeGreaterThan(0);
    expect(result.pitchDraft).toContain('clinic_owner_tx');
    expect(result.pitchDraft).toContain('$2,500');
  });

  it('requires a buyer request even for fresh, urgent posts with matching skills', () => {
    const post: RawCandidate = {
      sourceId: 'hn-buyers',
      sourceName: 'Hacker News',
      customerType: 'founder-buyer',
      title: 'Our startup is launching a React and Next.js MVP this week',
      description: 'How we built our website with TypeScript and a $100 hosting plan.',
      url: 'https://example.com/launch',
      publishedAt: new Date().toISOString()
    };
    const result = qualifyCandidate(post, { ...webDevProfile, minScore: 0 });
    expect(result.accepted).toBe(false);
    expect(result.rejectionReason).toMatch(/buying/i);
    expect(qualifyCandidate({ ...post, title: 'Looking for a freelance React developer for our MVP' },
      webDevProfile).accepted).toBe(true);
  });

  it('extracts various currency budget formats cleanly', () => {
    expect(extractBudget('Budget is $1,500 - $3,000 for MVP')).toBe('$1,500 - $3,000');
    expect(extractBudget('We have a $5k budget to launch')).toBe('$5k');
    expect(extractBudget('Paying €75/hr for short contract')).toBe('€75/hr');
    expect(extractBudget('Looking for free advice only')).toBeUndefined();
  });

  it('keeps directory listings without a URL as tentative prospects, never hot', () => {
    const candidate: RawCandidate = {
      sourceId: 'local-business',
      sourceName: 'Local Business Finder (OpenStreetMap)',
      customerType: 'smb-business',
      title: 'Bright Smile Dental (dentist)',
      description: 'Local dentist business in Austin, Texas. No website listed.',
      url: 'https://www.openstreetmap.org/node/999',
      publishedAt: new Date().toISOString(),
      location: 'Austin, Texas',
      category: 'dentist',
      noWebsite: true,
      contacts: { phone: '+1 512-555-0199', email: 'frontdesk@brightsmiledental.example' }
    };

    const result = qualifyCandidate(candidate, webDevProfile);
    expect(result.accepted).toBe(true);
    expect(result.score).toBeLessThan(60);
    expect(result.pitchDraft).toContain('on the listing');
    expect(result.painPoints[0]).toMatch(/no website/i);
    expect(result.pitchDraft).toContain('Bright Smile Dental');
  });

  it('aligns website audit gaps strictly with the developer expertise preset', () => {
    const retailAudit = analyzeHtmlForAudit({
      url: 'http://vintage-shop.example',
      finalUrl: 'http://vintage-shop.example/',
      httpStatus: 200,
      responseTimeMs: 450,
      headers: {},
      html: `<html><head><title>Vintage Boutique</title><meta name="viewport" content="width=device-width, initial-scale=1"></head>
             <body><h1>Welcome to Vintage Boutique</h1><p>Visit us in store! Email: owner@vintage-shop.example</p></body></html>`,
      businessCategory: 'boutique'
    });

    const candidate: RawCandidate = {
      sourceId: 'local-business',
      sourceName: 'Local Business Finder',
      customerType: 'smb-business',
      title: 'Vintage Boutique (boutique)',
      description: 'Local boutique shop.',
      url: 'http://vintage-shop.example/',
      websiteUrl: 'http://vintage-shop.example/',
      publishedAt: new Date().toISOString(),
      category: 'boutique',
      audit: retailAudit,
      contacts: retailAudit.contacts
    };

    const ecomResult = qualifyCandidate(candidate, ecommerceProfile);
    expect(ecomResult.accepted).toBe(true);
    expect(ecomResult.painPoints.some((p) => /online store|checkout/i.test(p))).toBe(true);

    const secResult = qualifyCandidate(candidate, securityProfile);
    expect(secResult.accepted).toBe(true);
    expect(secResult.painPoints.some((p) => /HTTPS/i.test(p))).toBe(true);
  });

  it('rejects well-optimized websites that have no matching expertise gaps', () => {
    const cleanAudit = analyzeHtmlForAudit({
      url: 'https://modern-saas.example',
      finalUrl: 'https://modern-saas.example/',
      httpStatus: 200,
      responseTimeMs: 180,
      headers: {
        'strict-transport-security': 'max-age=31536000',
        'content-security-policy': "default-src 'self'",
        'x-frame-options': 'DENY',
        'x-content-type-options': 'nosniff'
      },
      html: `<!doctype html><html><head>
        <title>Modern SaaS Platform — Built for Speed</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="Fast modern web platform.">
        <meta property="og:title" content="Modern SaaS">
        <link rel="canonical" href="https://modern-saas.example/">
        <script type="application/ld+json">{"@type":"Organization"}</script>
        <script src="https://plausible.io/js/script.js"></script>
        <script src="https://widget.intercom.io/widget/abc"></script>
      </head><body>
        <a href="https://cal.com/modern-saas">Book Online</a>
        <footer>© ${new Date().getFullYear()} Modern SaaS</footer>
      </body></html>`,
      businessCategory: 'saas'
    });

    const candidate: RawCandidate = {
      sourceId: 'domain-audit',
      sourceName: 'Target Domain Auditor',
      customerType: 'product-audit',
      title: 'modern-saas.example',
      description: 'Clean site',
      url: 'https://modern-saas.example/',
      websiteUrl: 'https://modern-saas.example/',
      publishedAt: new Date().toISOString(),
      audit: cleanAudit
    };

    const result = qualifyCandidate(candidate, webDevProfile);
    expect(result.accepted).toBe(false);
  });
});
