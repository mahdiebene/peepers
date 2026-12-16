import * as cheerio from 'cheerio';
import type { AuditIssue, ContactInfo, WebsiteAudit } from '../types.js';
import { assertSafePublicUrl, isPrivateOrLocalHostname, normalizeUrl, safeFetchText } from '../utils/http.js';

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
  const $ = cheerio.load(input.html);
  const lowerHtml = input.html.toLowerCase();
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const lowerBody = bodyText.toLowerCase();
  const currentYear = new Date().getFullYear();

  const isHttps = input.finalUrl.startsWith('https://');
  const title = $('title').first().text().trim() || undefined;
  const metaDescription =
    $('meta[name="description"]').attr('content')?.trim() ||
    $('meta[property="og:description"]').attr('content')?.trim() ||
    undefined;
  const hasViewport = Boolean($('meta[name="viewport"]').attr('content')?.trim());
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

  if (input.httpStatus >= 400) {
    issues.push({
      code: 'http_error',
      category: 'availability',
      severity: 'high',
      label: `Website returning HTTP ${input.httpStatus}`,
      detail: `The public site responded with status ${input.httpStatus}, losing potential visitors.`
    });
  }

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
      label: `Slow server response (${(input.responseTimeMs / 1000).toFixed(1)}s)`,
      detail: `Homepage took ${input.responseTimeMs}ms to respond, hurting SEO and conversions.`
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

  if (!title || title.length < 10) {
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
  if (!hasBookingWidget && (!normalizedCategory || serviceCategories.has(normalizedCategory))) {
    issues.push({
      code: 'no_online_booking',
      category: 'automation',
      severity: normalizedCategory ? 'high' : 'medium',
      label: 'No online booking / scheduling detected',
      detail: 'Customers cannot self-book appointments online — strong opportunity for booking or AI automation.'
    });
  }

  if (!hasEcommerce && retailCategories.has(normalizedCategory)) {
    issues.push({
      code: 'no_online_store',
      category: 'ecommerce',
      severity: 'high',
      label: 'Retail business without online store/checkout',
      detail: 'Physical shop appears to lack online shopping cart or e-commerce checkout.'
    });
  }

  const contacts = extractContacts(input.html, $, input.finalUrl);

  return {
    url: input.url,
    finalUrl: input.finalUrl,
    reachable: input.httpStatus < 500,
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
  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return makeUnreachableAudit(normalized, 'Blocked local/private network address for safety');
  }

  try {
    await assertSafePublicUrl(normalized);
  } catch (error) {
    return makeUnreachableAudit(normalized, error instanceof Error ? error.message : 'Blocked unsafe URL');
  }

  try {
    const res = await safeFetchText(normalized, {
      timeoutMs: options?.timeoutMs ?? 8000,
      maxBytes: 1_200_000,
      signal: options?.signal,
      blockPrivateIps: true
    });

    const headerMap: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      headerMap[key.toLowerCase()] = value;
    });

    return analyzeHtmlForAudit({
      url: normalized,
      finalUrl: res.url,
      httpStatus: res.status,
      responseTimeMs: res.durationMs,
      headers: headerMap,
      html: res.text,
      businessCategory: options?.businessCategory
    });
  } catch (error) {
    // If HTTPS failed on an implicitly upgraded URL, try plain HTTP once to detect HTTPS-missing sites
    if (!/^https?:\/\//i.test(rawUrl.trim()) && normalized.startsWith('https://')) {
      const httpUrl = normalized.replace(/^https:\/\//i, 'http://');
      try {
        const httpRes = await safeFetchText(httpUrl, {
          timeoutMs: options?.timeoutMs ?? 7000,
          maxBytes: 1_200_000,
          signal: options?.signal,
          blockPrivateIps: true
        });
        const headerMap: Record<string, string> = {};
        httpRes.headers.forEach((value, key) => {
          headerMap[key.toLowerCase()] = value;
        });
        return analyzeHtmlForAudit({
          url: httpUrl,
          finalUrl: httpRes.url,
          httpStatus: httpRes.status,
          responseTimeMs: httpRes.durationMs,
          headers: headerMap,
          html: httpRes.text,
          businessCategory: options?.businessCategory
        });
      } catch {
        // Fall through to unreachable report
      }
    }

    const message = error instanceof Error ? error.message : 'Connection failed';
    return makeUnreachableAudit(normalized, message);
  }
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
    issues: [
      {
        code: 'site_unreachable',
        category: 'availability',
        severity: 'high',
        label: 'Website unreachable or SSL broken',
        detail: `Could not load website (${error}) — business may have an expired domain, broken SSL, or downed host.`
      }
    ],
    contacts: {
      website: url,
      socialLinks: []
    }
  };
}
