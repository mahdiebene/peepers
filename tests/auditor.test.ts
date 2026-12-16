import { describe, expect, it } from 'vitest';
import { analyzeHtmlForAudit } from '../src/core/auditor.js';

describe('Website Opportunity Auditor', () => {
  it('detects missing HTTPS, viewport, SEO tags, outdated copyright, legacy builder, and extracts public contacts', () => {
    const audit = analyzeHtmlForAudit({
      url: 'http://old-dental.example',
      finalUrl: 'http://old-dental.example/',
      httpStatus: 200,
      responseTimeMs: 3100,
      headers: { 'x-powered-by': 'PHP/7.4' },
      businessCategory: 'dentist',
      html: `<!doctype html>
        <html>
          <head>
            <title>Home</title>
            <meta name="generator" content="WordPress 5.2" />
            <script src="/wp-content/themes/old/jquery.min.js"></script>
          </head>
          <body>
            <h1>Old Dental Clinic</h1>
            <a href="/contact-us">Contact Us</a>
            <a href="mailto:hello@old-dental.test">Email us</a>
            <a href="tel:+1-512-555-8822">(512) 555-8822</a>
            <a href="https://instagram.com/olddental">Instagram</a>
            <p>Ignore fake sentry@sentry.io</p>
            <footer>Copyright © 2018 Old Dental Clinic</footer>
          </body>
        </html>`
    });

    expect(audit.isHttps).toBe(false);
    expect(audit.hasViewport).toBe(false);
    expect(audit.hasOpenGraph).toBe(false);
    expect(audit.hasBookingWidget).toBe(false);
    expect(audit.hasLiveChat).toBe(false);
    expect(audit.copyrightYear).toBe(2018);
    expect(audit.techStack).toContain('WordPress');
    expect(audit.techStack).toContain('jQuery');
    expect(audit.contacts.email).toBe('hello@old-dental.test');
    expect(audit.contacts.phone).toBe('+1-512-555-8822');
    expect(audit.contacts.contactPage).toBe('http://old-dental.example/contact-us');
    expect(audit.contacts.socialLinks).toContain('https://instagram.com/olddental');

    const issueCodes = audit.issues.map((i) => i.code);
    expect(issueCodes).toContain('no_https');
    expect(issueCodes).toContain('not_mobile_friendly');
    expect(issueCodes).toContain('slow_ttfb');
    expect(issueCodes).toContain('missing_title');
    expect(issueCodes).toContain('missing_meta_description');
    expect(issueCodes).toContain('outdated_copyright');
    expect(issueCodes).toContain('no_online_booking');
  });

  it('recognizes modern booking widgets, live chat, analytics, and security headers', () => {
    const audit = analyzeHtmlForAudit({
      url: 'https://sharp-studio.example',
      finalUrl: 'https://sharp-studio.example/',
      httpStatus: 200,
      responseTimeMs: 320,
      headers: {
        'strict-transport-security': 'max-age=63072000',
        'content-security-policy': "default-src 'self'",
        'x-frame-options': 'SAMEORIGIN',
        'x-content-type-options': 'nosniff'
      },
      businessCategory: 'salon',
      html: `<html>
        <head>
          <title>Sharp Hair Studio — Austin Luxury Salon</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="description" content="Book your next haircut online at Sharp Hair Studio." />
          <meta property="og:title" content="Sharp Hair Studio" />
          <script type="application/ld+json">{"@type":"HairSalon"}</script>
          <script src="https://cdn.shopify.com/s/files/theme.js"></script>
          <script src="https://www.googletagmanager.com/gtag/js?id=G-123"></script>
          <script src="https://code.tidio.co/xyz.js"></script>
        </head>
        <body>
          <a href="https://fresha.com/sharp-studio">Book Online</a>
          <footer>© ${new Date().getFullYear()} Sharp Studio</footer>
        </body>
      </html>`
    });

    expect(audit.isHttps).toBe(true);
    expect(audit.hasViewport).toBe(true);
    expect(audit.hasBookingWidget).toBe(true);
    expect(audit.hasLiveChat).toBe(true);
    expect(audit.hasAnalytics).toBe(true);
    expect(audit.hasEcommerce).toBe(true);
    expect(audit.techStack).toContain('Shopify');
    expect(audit.issues.length).toBe(0);
  });
});
