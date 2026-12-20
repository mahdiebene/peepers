import dns from 'node:dns/promises';
import net from 'node:net';

export const PEEPERS_USER_AGENT =
  'PeepersOpenSource/0.1 (+https://github.com/mahdiebene/peepers; customer-discovery-audit)';

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  headers?: Record<string, string>;
  method?: 'GET' | 'POST';
  body?: string;
  signal?: AbortSignal;
  blockPrivateIps?: boolean;
  maxRedirects?: number;
}

export interface SafeFetchResult {
  ok: boolean;
  status: number;
  url: string;
  headers: Headers;
  text: string;
  durationMs: number;
  truncated?: boolean;
}

export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isPrivateOrLocalIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!ip) return true;

  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice(7);
    if (net.isIPv4(mapped)) return isPrivateOrLocalIp(mapped);
    const hexParts = mapped.split(':');
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateOrLocalIp(ipv4);
      }
    }
    return true;
  }

  if (net.isIPv4(ip)) {
    const [a, b, c] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // Carrier-grade NAT (RFC 6598)
    if (a === 169 && b === 254) return true; // Link-local / Cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 192 && b === 168) return true;
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const normalized = ip.split('%')[0];
    if (normalized === '::' || normalized === '::1') return true;
    const firstHextet = parseInt(normalized.split(':')[0] || '0', 16);
    if (Number.isNaN(firstHextet)) return true;
    if ((firstHextet & 0xfe00) === 0xfc00) return true; // Unique local fc00::/7
    if ((firstHextet & 0xffc0) === 0xfe80) return true; // Link-local fe80::/10
    if ((firstHextet & 0xff00) === 0xff00) return true; // Multicast ff00::/8
    return false;
  }

  return false;
}

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }
  // Reject raw integer / hex / octal IP notations (e.g., 2130706433, 0x7f000001)
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) {
    return true;
  }
  if (net.isIP(host)) {
    return isPrivateOrLocalIp(host);
  }
  return false;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<string> {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) {
    throw new Error('Invalid website URL format');
  }
  const parsed = new URL(normalized);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed');
  }
  if (isPrivateOrLocalHostname(parsed.hostname)) {
    throw new Error('Blocked local/private network address for safety');
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!net.isIP(host)) {
    let records: Array<{ address: string; family: number }>;
    try {
      records = await dns.lookup(host, { all: true, verbatim: true });
    } catch {
      throw new Error(`Could not resolve hostname "${host}"`);
    }
    if (records.length === 0) {
      throw new Error(`No DNS records found for "${host}"`);
    }
    for (const record of records) {
      if (isPrivateOrLocalIp(record.address)) {
        throw new Error('Blocked local/private network address for safety');
      }
    }
  }
  return normalized;
}

export async function safeFetchText(
  url: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? 9000;
  const maxBytes = options.maxBytes ?? 1_500_000;
  const maxRedirects = options.maxRedirects ?? 5;
  const startedAt = Date.now();

  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  }

  options.signal?.throwIfAborted();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  options.signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    let currentUrl = url;
    let response: Response | null = null;

    if (options.blockPrivateIps) {
      for (let hop = 0; hop <= maxRedirects; hop++) {
        await assertSafePublicUrl(currentUrl);
        response = await fetch(currentUrl, {
          method: hop === 0 ? (options.method ?? 'GET') : 'GET',
          body: hop === 0 ? options.body : undefined,
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': PEEPERS_USER_AGENT,
            Accept: 'text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            ...(options.headers ?? {})
          }
        });
        const location = response.headers.get('location');
        if (response.status >= 300 && response.status < 400 && location) {
          if (hop === maxRedirects) {
            throw new Error('Too many redirects');
          }
          currentUrl = new URL(location, currentUrl).toString();
          await response.body?.cancel().catch(() => undefined);
          continue;
        }
        break;
      }
    } else {
      response = await fetch(url, {
        method: options.method ?? 'GET',
        body: options.body,
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': PEEPERS_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          ...(options.headers ?? {})
        }
      });
    }

    if (!response) {
      throw new Error('No HTTP response received');
    }

    // Error bodies are never website evidence. Do not download a large denial page.
    if (options.blockPrivateIps && !response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return { ok: false, status: response.status, url: response.url || currentUrl, headers: response.headers,
        text: '', durationMs: Date.now() - startedAt };
    }
    let truncated = false;
    const reader = response.body?.getReader();
    let text = '';
    if (reader) {
      const decoder = new TextDecoder('utf-8', { fatal: false });
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        text += decoder.decode(value, { stream: true });
        if (totalBytes >= maxBytes) {
          truncated = true;
          await reader.cancel().catch(() => undefined);
          break;
        }
      }
      text += decoder.decode();
    } else {
      text = (await response.text()).slice(0, maxBytes);
    }

    return {
      ok: response.ok,
      truncated,
      status: response.status,
      url: response.url || currentUrl,
      headers: response.headers,
      text,
      durationMs: Date.now() - startedAt
    };
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function runNext(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, () => runNext());
  await Promise.all(runners);
  return results;
}
