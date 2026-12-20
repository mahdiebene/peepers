import * as cheerio from 'cheerio';
import type { AuditIssue, ContactInfo, WebsiteAudit } from '../types.js';
import { isPrivateOrLocalHostname, normalizeUrl, safeFetchText } from '../utils/http.js';

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const IGNORED_EMAIL_DOMAINS = [
  'example.com',
  'sentry.io',
  'wixpress.com',
  'squarespace.com',
  'wordpress.org',
  'w3.org',
  'schema.org',
  'cloudflare.com',
  'googleapis.com'
];

const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{3,4}/g;

const SOCIAL_DOMAINS = [
  'linkedin.com',
  'instagram.com',
  'facebook.com',
  'x.com',
  'twitter.com',
  'youtube.com',
  'tiktok.com'
];

const BOOKING_SIGNATURES = [
  'calendly.com',
  'acuityscheduling.com',
  'opentable.com',
  'resy.com',
  'fresha.com',
  'mindbodyonline.com',
  'square.site',
  'booksy.com',
  'vagaro.com',
  'setmore.com',
  'simplybook',
  'zocdoc.com',
  'cal.com',
  'book now',
  'book online',
  'schedule appointment',
  'book an appointment'
];

const CHAT_SIGNATURES = [
  'intercom',
  'tawk.to',
  'crisp.chat',
  'drift.com',
  'zendesk',
  'livechatinc',
  'tidio',
  'hubspot',
  'wa.me/',
  'api.whatsapp.com',
  'messenger.com',
  'freshchat',
  'olark'
];

const ANALYTICS_SIGNATURES = [
  'googletagmanager.com',
  'google-analytics.com',
  'gtag(',
  'plausible.io',
  'posthog',
  'umami',
  'clarity.ms',
  'fbq(',
  'hotjar',
  'segment.com',
  'mixpanel'
];

const ECOMMERCE_SIGNATURES = [
  'cdn.shopify.com',
  'shopify',
  'woocommerce',
  'add-to-cart',
  'add to cart',
  'checkout',
  'snipcart',
  'bigcommerce',
  'magento',
  'stripe.com/v3',
  'paypalobjects.com'
];

export interface RawHtmlAuditInput {
  url: string;
  finalUrl: string;
  httpStatus: number;
  responseTimeMs: number;
  headers: Record<string, string>;
  html: string;
  truncated?: boolean;
  businessCategory?: string;
}

function getHeader(headers: Record<string, string>, name: string): string | undefined {
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return undefined;
}

function detectTechStack(html: string, $: cheerio.CheerioAPI, headers: Record<string, string>): string[] {
  const lower = html.toLowerCase();
  const generator = ($('meta[name="generator"]').attr('content') ?? '').toLowerCase();
  const poweredBy = (getHeader(headers, 'x-powered-by') ?? '').toLowerCase();
  const stack = new Set<string>();

  if (lower.includes('wp-content') || lower.includes('wp-includes') || generator.includes('wordpress')) {
    stack.add('WordPress');
  }
  if (lower.includes('woocommerce') || generator.includes('woocommerce')) {
    stack.add('WooCommerce');
  }
  if (lower.includes('cdn.shopify.com') || lower.includes('shopify.theme')) {
    stack.add('Shopify');
  }
  if (lower.includes('wix.com') || lower.includes('wixstatic.com') || generator.includes('wix')) {
    stack.add('Wix');
  }
  if (lower.includes('squarespace.com') || lower.includes('static1.squarespace.com')) {
    stack.add('Squarespace');
  }
  if (lower.includes('weebly.com') || lower.includes('editmysite.com')) {
    stack.add('Weebly');
  }
  if (lower.includes('webflow.com') || $('html').attr('data-wf-site')) {
    stack.add('Webflow');
  }
  if (lower.includes('godaddy') || lower.includes('wsimg.com')) {
    stack.add('GoDaddy Builder');
  }
  if (lower.includes('/_next/static') || lower.includes('__next_data__')) {
    stack.add('Next.js');
  }
  if (lower.includes('react') && !stack.has('Next.js')) {
    stack.add('React');
  }
  if (lower.includes('jquery')) {
    stack.add('jQuery');
  }
  if (lower.includes('bootstrap')) {
    stack.add('Bootstrap');
  }
  if (poweredBy.includes('php') || lower.includes('.php')) {
    stack.add('PHP');
  }
  if (generator.includes('joomla')) {
    stack.add('Joomla');
  }
  if (generator.includes('drupal')) {
    stack.add('Drupal');
  }

  return Array.from(stack);
}

function extractCopyrightYear(text: string): number | undefined {
  const matches = [...text.matchAll(/(?:©|&copy;|copyright)\s*(?:20\d{2}\s*[-–]\s*)?(20\d{2})/gi)];
  if (matches.length === 0) return undefined;
  const years = matches
    .map((m) => Number(m[1]))
    .filter((y) => y >= 2005 && y <= new Date().getFullYear() + 1);
  if (years.length === 0) return undefined;
  return Math.max(...years);
}

function extractContacts(
  html: string,
  $: cheerio.CheerioAPI,
  finalUrl: string
): ContactInfo {
  let email: string | undefined;
  let phone: string | undefined;
  let contactPage: string | undefined;
  const socials = new Set<string>();

  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') ?? '').trim();
    const text = $(el).text().trim().toLowerCase();
    if (!href) return;

    if (!email && href.toLowerCase().startsWith('mailto:')) {
      const candidate = href.slice(7).split('?')[0].trim().toLowerCase();
      if (isUsableEmail(candidate)) email = candidate;
    }

    if (!phone && href.toLowerCase().startsWith('tel:')) {
      const cleaned = href.slice(4).trim();
      if (cleaned.replace(/\D/g, '').length >= 7) phone = cleaned;
    }

    if (
      !contactPage &&
      (href.toLowerCase().includes('contact') ||
        text === 'contact' ||
        text === 'contact us' ||
        text.includes('get in touch'))
    ) {
      try {
        contactPage = new URL(href, finalUrl).toString();
      } catch {
        // Ignore malformed relative href
      }
    }

    for (const domain of SOCIAL_DOMAINS) {
      if (href.toLowerCase().includes(domain) && !href.toLowerCase().includes('sharer')) {
        try {
          socials.add(new URL(href, finalUrl).toString());
        } catch {
          // Ignore invalid URL
        }
      }
    }
  });

  if (!email) {
    const bodyText = $('body').text();
    const candidates = [...(bodyText.match(EMAIL_REGEX) ?? []), ...(html.match(EMAIL_REGEX) ?? [])];
    for (const candidate of candidates) {
      const lower = candidate.toLowerCase();
      if (isUsableEmail(lower)) {
        email = lower;
        break;
      }
    }
  }

  if (!phone) {
    const visibleText = $('body').text();
    const phoneMatch = visibleText.match(PHONE_REGEX);
    if (phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10) {
      phone = phoneMatch[0].trim();
    }
  }

  return {
    email,
    phone,
    website: finalUrl,
    contactPage,
    socialLinks: Array.from(socials).slice(0, 6)
  };
}

function isUsableEmail(email: string): boolean {
  if (!email.includes('@') || email.length > 90) return false;
  if (/\.(png|jpg|jpeg|gif|svg|webp|css|js)$/i.test(email)) return false;
  const domain = email.split('@')[1]?.toLowerCase() ?? '';
  if (!domain || IGNORED_EMAIL_DOMAINS.some((ignored) => domain === ignored || domain.endsWith(`.${ignored}`))) {
    return false;
  }
  return true;
}

export function analyzeHtmlForAudit(input: RawHtmlAuditInput): WebsiteAudit {
  const skip = (message: string): WebsiteAudit => ({
    ...makeUnreachableAudit(input.url, message), httpStatus: input.httpStatus,
    finalUrl: input.finalUrl, responseTimeMs: input.responseTimeMs
  });
  if (input.httpStatus !== 200) {
    const blocked = [401, 403, 407, 429, 451].includes(input.httpStatus);
    return skip((blocked ? 'Access restricted' : 'Could not verify the page') +
      ' (HTTP ' + input.httpStatus + '). No website score.');
  }
  const mime = getHeader(input.headers, 'content-type')?.split(';')[0].trim().toLowerCase();
  if ((mime && !['text/html','application/xhtml+xml'].includes(mime)) ||
      !/<(?:html|head|body|title|main|article|section|h1|p|div|a)\b/i.test(input.html)) {
    return skip('The response was not a readable web page. No website score.');
  }
  if (input.truncated) return skip('The page was only partially downloaded. No website score.');
  const $ = cheerio.load(input.html);
  const headings = [$('title').first().text().trim(), $('h1').first().text().trim()];
  const visible = $('body').clone().find('script,style,noscript,template,svg').remove().end().text().replace(/\s+/g, ' ').trim();
  if (getHeader(input.headers, 'cf-mitigated') === 'challenge' ||
      headings.some(heading => /^(?:just a moment|access denied|attention required|forbidden|security check|verify (?:that )?you|robot check|page not found|404\b|error\s*403|service unavailable|request blocked|checking your browser|too many requests|internal server error|bad gateway|gateway timeout|temporarily unavailable|(?:error )?50[0234]\b)/i.test(heading)) ||
      /(?:verify (?:that )?you(?: are|'re) (?:a )?human|enable javascript and cookies to continue|unusual traffic from your|checking (?:your )?browser before accessing)/i.test(visible.slice(0,500)) ||
      $('#challenge-running,#challenge-form,#cf-challenge-running').length) {
    return skip('The site returned an access check or error page. No website score.');
  }
  if (visible.length < 24 || /^(?:loading[.! ]*|please enable javascript.*|you need to enable javascript.*)$/i.test(visible)) {
    return skip('Too little page content to verify. The site may need JavaScript. No website score.');
  }
  const lowerHtml = input.html.toLowerCase();
  const bodyText = visible;
  const lowerBody = bodyText.toLowerCase();
  const currentYear = new Date().getFullYear();

  const isHttps = input.finalUrl.startsWith('https://');
  const title = $('title').first().text().trim() || undefined;
  const metaDescription =
    $('meta[name="description" i]').attr('content')?.trim() ||
    $('meta[property="og:description"]').attr('content')?.trim() ||
    undefined;
  const hasViewport = Boolean($('meta[name="viewport" i]').attr('content')?.trim());
  const hasOpenGraph = Boolean(
    $('meta[property="og:title"]').attr('content') || $('meta[property="og:image"]').attr('content')
  );
  const hasCanonical = Boolean($('link[rel="canonical"]').attr('href'));
  const hasStructuredData = $('script[type="application/ld+json"]').length > 0;
  const hasFavicon = $('link[rel*="icon"]').length > 0;

  const techStack = detectTechStack(input.html, $, input.headers);
  const copyrightYear = extractCopyrightYear(`${bodyText} ${$('footer').text()}`);

  const securityHeaders = {
    hsts: Boolean(getHeader(input.headers, 'strict-transport-security')),
    csp: Boolean(getHeader(input.headers, 'content-security-policy')),
    xFrameOptions: Boolean(getHeader(input.headers, 'x-frame-options')),
    xContentTypeOptions: Boolean(getHeader(input.headers, 'x-content-type-options'))
  };

  const hasBookingWidget = BOOKING_SIGNATURES.some(
    (sig) => lowerHtml.includes(sig) || lowerBody.includes(sig)
  );
  const hasLiveChat = CHAT_SIGNATURES.some((sig) => lowerHtml.includes(sig));
  const hasAnalytics = ANALYTICS_SIGNATURES.some((sig) => lowerHtml.includes(sig));
  const hasEcommerce = ECOMMERCE_SIGNATURES.some(
    (sig) => lowerHtml.includes(sig) || lowerBody.includes(sig)
  );

  const htmlBytes = Buffer.byteLength(input.html, 'utf8');
  const issues: AuditIssue[] = [];

  if (!isHttps) {
    issues.push({
      code: 'no_https',
      category: 'security',
      severity: 'high',
      label: 'No HTTPS / SSL redirect',
      detail: 'Site serves over insecure HTTP, triggering browser "Not Secure" warnings.'
    });
  }

  if (!hasViewport) {
    issues.push({
      code: 'not_mobile_friendly',
      category: 'mobile',
      severity: 'high',
      label: 'Missing mobile viewport tag',
      detail: 'No <meta name="viewport"> found — likely broken or zoomed-out on phones.'
    });
  }

  if (input.responseTimeMs >= 2200) {
    issues.push({
      code: 'slow_ttfb',
      category: 'performance',
      severity: input.responseTimeMs >= 4000 ? 'high' : 'medium',
      label: `Page download took ${(input.responseTimeMs / 1000).toFixed(1)}s on one check`,
      detail: `Homepage took ${input.responseTimeMs}ms including redirects and download. Verify with repeated checks.`
    });
  }

  if (htmlBytes >= 550_000) {
    issues.push({
      code: 'heavy_html',
      category: 'performance',
      severity: 'medium',
      label: `Bloated HTML document (${Math.round(htmlBytes / 1024)} KB)`,
      detail: 'Oversized initial HTML slows mobile rendering and Core Web Vitals.'
    });
  }

  if (!title || /^(home|untitled|index|welcome)$/i.test(title)) {
    issues.push({
      code: 'missing_title',
      category: 'seo',
      severity: 'high',
      label: 'Missing or weak <title> tag',
      detail: 'Title tag is empty or too short for Google search visibility.'
    });
  }

  if (!metaDescription) {
    issues.push({
      code: 'missing_meta_description',
      category: 'seo',
      severity: 'medium',
      label: 'Missing meta description',
      detail: 'No meta description found to control search snippet click-through rate.'
    });
  }

  if (!hasOpenGraph) {
    issues.push({
      code: 'missing_open_graph',
      category: 'seo',
      severity: 'low',
      label: 'Missing Open Graph social tags',
      detail: 'Links shared on social media or messaging apps lack rich preview cards.'
    });
  }

  if (!hasStructuredData) {
    issues.push({
      code: 'missing_schema',
      category: 'seo',
      severity: 'low',
      label: 'No Schema.org JSON-LD structured data',
      detail: 'Missing structured data for Google rich results and local business SEO.'
    });
  }

  const missingSecCount = [
    securityHeaders.hsts,
    securityHeaders.csp,
    securityHeaders.xFrameOptions,
    securityHeaders.xContentTypeOptions
  ].filter((present) => !present).length;

  if (missingSecCount >= 3) {
    issues.push({
      code: 'missing_security_headers',
      category: 'security',
      severity: 'medium',
      label: `Missing ${missingSecCount}/4 key security headers`,
      detail: 'Lacks modern HTTP protections (HSTS, CSP, X-Frame-Options, X-Content-Type-Options).'
    });
  }

  if (copyrightYear && copyrightYear <= currentYear - 2) {
    issues.push({
      code: 'outdated_copyright',
      category: 'tech-stack',
      severity: 'medium',
      label: `Outdated site footer (© ${copyrightYear})`,
      detail: `Copyright footer still shows ${copyrightYear}, suggesting the site hasn't been modernized in years.`
    });
  }

  const legacyBuilders = techStack.filter((t) =>
    ['Wix', 'Weebly', 'GoDaddy Builder', 'Joomla', 'Drupal'].includes(t)
  );
  if (legacyBuilders.length > 0) {
    issues.push({
      code: 'legacy_builder',
      category: 'tech-stack',
      severity: 'medium',
      label: `Built on ${legacyBuilders.join(' / ')}`,
      detail: 'Uses a restrictive or legacy site builder with upgrade potential for performance and design.'
    });
  }

  if (!hasAnalytics) {
    issues.push({
      code: 'no_analytics',
      category: 'conversion',
      severity: 'low',
      label: 'No visitor analytics detected',
      detail: 'Business appears not to track website conversions or visitor funnel metrics.'
    });
  }

  if (!hasLiveChat) {
    issues.push({
      code: 'no_live_chat',
      category: 'automation',
      severity: 'medium',
      label: 'No live chat or AI lead capture widget',
      detail: 'Visitors with questions outside business hours have no instant chat/WhatsApp/AI assistant.'
    });
  }

  const serviceCategories = new Set([
    'dentist',
    'clinic',
    'salon',
    'gym',
    'restaurant',
    'lawyer',
    'hotel',
    'car_repair',
    'plumber',
    'real_estate',
    'doctor',
    'spa'
  ]);
  const retailCategories = new Set([
    'boutique',
    'bakery',
    'florist',
    'jewelry',
    'clothes',
    'furniture',
    'gift',
    'shop'
  ]);

  const normalizedCategory = (input.businessCategory ?? '').toLowerCase();
  if (!hasBookingWidget && serviceCategories.has(normalizedCategory)) {
    issues.push({
      code: 'no_online_booking',
      category: 'automation',
      severity: normalizedCategory ? 'high' : 'medium',
      label: 'No booking link seen on this page',
      detail: 'Customers cannot self-book appointments online — strong opportunity for booking or AI automation.'
    });
  }

  if (!hasEcommerce && retailCategories.has(normalizedCategory)) {
    issues.push({
      code: 'no_online_store',
      category: 'ecommerce',
      severity: 'high',
      label: 'No online store or checkout link seen on this page',
      detail: 'Physical shop appears to lack online shopping cart or e-commerce checkout.'
    });
  }

  const contacts = extractContacts(input.html, $, input.finalUrl);

  return {
    url: input.url,
    finalUrl: input.finalUrl,
    reachable: true,
    httpStatus: input.httpStatus,
    isHttps,
    responseTimeMs: input.responseTimeMs,
    htmlBytes,
    title,
    metaDescription,
    hasViewport,
    hasOpenGraph,
    hasCanonical,
    hasStructuredData,
    hasFavicon,
    copyrightYear,
    techStack,
    securityHeaders,
    hasBookingWidget,
    hasLiveChat,
    hasAnalytics,
    hasEcommerce,
    issues,
    contacts
  };
}

export async function auditWebsite(
  rawUrl: string,
  options?: { businessCategory?: string; timeoutMs?: number; signal?: AbortSignal }
): Promise<WebsiteAudit> {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) {
    return makeUnreachableAudit(rawUrl, 'Invalid website URL format');
  }

  const parsed = new URL(normalized);
  if (isPrivateOrLocalHostname(parsed.hostname) || parsed.username || parsed.password) {
    return makeUnreachableAudit(normalized, 'Enter a public website URL without login details.');
  }

  // Follow normal redirects, checking the destination at every hop. Retry transient
  // failures once. Do not retry denials or challenge pages.
  const attempts = [normalized];
  if (parsed.protocol === 'http:' && !parsed.port) {
    attempts.unshift(normalized.replace(/^http:/, 'https:'));
  } else if (!/^https?:\/\//i.test(rawUrl.trim())) {
    attempts.push(normalized.replace(/^https:/, 'http:'));
  } else attempts.push(normalized);

  for (const [index, url] of attempts.entries()) {
    options?.signal?.throwIfAborted();
    try {
      const res = await safeFetchText(url, {
        timeoutMs: options?.timeoutMs ?? 12000, maxBytes: 2_500_000,
        signal: options?.signal, blockPrivateIps: true,
        headers: { Accept: 'text/html,application/xhtml+xml;q=0.9' }
      });
      if (index === 0 && [502,503,504].includes(res.status) && attempts[1] === url && !res.headers.get('retry-after')) continue;
      const headers: Record<string, string> = {};
      res.headers.forEach((value, name) => { headers[name] = value; });
      return analyzeHtmlForAudit({
        url: normalized, finalUrl: res.url, httpStatus: res.status,
        responseTimeMs: res.durationMs, headers,
        html: res.text, truncated: res.truncated, businessCategory: options?.businessCategory
      });
    } catch (error) {
      options?.signal?.throwIfAborted();
      const message = error instanceof Error ? error.message : '';
      if (/blocked|private|unsafe|redirect|unsupported|invalid/i.test(message)) break;
      if (index === 0 && attempts[1] === url && !(error instanceof TypeError) && !/timeout|aborted/i.test(message)) break;
    }
  }
  return makeUnreachableAudit(normalized, 'Could not verify this website from the scanner. No website score.');
}

function makeUnreachableAudit(url: string, error: string): WebsiteAudit {
  return {
    url,
    finalUrl: url,
    reachable: false,
    error,
    isHttps: url.startsWith('https://'),
    responseTimeMs: 0,
    htmlBytes: 0,
    hasViewport: false,
    hasOpenGraph: false,
    hasCanonical: false,
    hasStructuredData: false,
    hasFavicon: false,
    techStack: [],
    securityHeaders: {
      hsts: false,
      csp: false,
      xFrameOptions: false,
      xContentTypeOptions: false
    },
    hasBookingWidget: false,
    hasLiveChat: false,
    hasAnalytics: false,
    hasEcommerce: false,
    issues: [],
    contacts: {
      website: url,
      socialLinks: []
    }
  };
}
