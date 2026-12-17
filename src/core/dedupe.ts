import crypto from 'node:crypto';
import type { RawCandidate } from '../types.js';

export function canonicalizeUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    parsed.hash = '';
    const dropParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'];
    for (const p of dropParams) {
      parsed.searchParams.delete(p);
    }
    const normalizedHost = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const normalizedPath = parsed.pathname.replace(/\/+$/, '') || '/';
    const query = parsed.searchParams.toString();
    return `${normalizedHost}${normalizedPath}${query ? `?${query}` : ''}`;
  } catch {
    return raw.trim().toLowerCase();
  }
}

export function buildCandidateFingerprint(candidate: RawCandidate): string {
  let key: string;
  if (candidate.sourceId === 'local-business' && candidate.rawMeta?.osmId) {
    key = 'osm:' + candidate.rawMeta.osmId;
  } else if (candidate.customerType === 'smb-business') {
    const biz = candidate.title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    const loc = (candidate.location ?? '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    const web = candidate.websiteUrl ? canonicalizeUrl(candidate.websiteUrl) : 'no-web';
    key = `smb:${biz}|${loc}|${web}`;
  } else {
    key = `${candidate.sourceId}:${canonicalizeUrl(candidate.url)}`;
  }

  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 24);
}
