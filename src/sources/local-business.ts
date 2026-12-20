import { addIndexedTitles } from './exa-buyers.js';
import { geocodeLocation, nominatim, verifyPosition, type Area } from './geography.js';
import type { ContactInfo, LeadSourceContext, LeadSourcePlugin, RawCandidate } from '../types.js';
import { auditWebsite } from '../core/auditor.js';
import { mapWithConcurrency, normalizeUrl, safeFetchText } from '../utils/http.js';

interface OsmTagRule {
  key: string;
  value: string;
}

const CATEGORY_OSM_MAP: Record<string, OsmTagRule[]> = {
  dentist: [{ key: 'amenity', value: 'dentist' }],
  clinic: [
    { key: 'amenity', value: 'clinic' },
    { key: 'amenity', value: 'doctors' }
  ],
  doctor: [{ key: 'amenity', value: 'doctors' }],
  restaurant: [{ key: 'amenity', value: 'restaurant' }],
  cafe: [{ key: 'amenity', value: 'cafe' }],
  salon: [
    { key: 'shop', value: 'hairdresser' },
    { key: 'shop', value: 'beauty' }
  ],
  spa: [{ key: 'leisure', value: 'spa' }],
  gym: [{ key: 'leisure', value: 'fitness_centre' }],
  lawyer: [{ key: 'office', value: 'lawyer' }],
  accountant: [{ key: 'office', value: 'accountant' }],
  real_estate: [{ key: 'office', value: 'estate_agent' }],
  hotel: [{ key: 'tourism', value: 'hotel' }],
  plumber: [{ key: 'craft', value: 'plumber' }],
  car_repair: [{ key: 'shop', value: 'car_repair' }],
  boutique: [{ key: 'shop', value: 'boutique' }],
  bakery: [{ key: 'shop', value: 'bakery' }],
  florist: [{ key: 'shop', value: 'florist' }],
  jewelry: [{ key: 'shop', value: 'jewelry' }],
  clothes: [{ key: 'shop', value: 'clothes' }],
  furniture: [{ key: 'shop', value: 'furniture' }],
  gift: [{ key: 'shop', value: 'gift' }],
  coworking: [{ key: 'amenity', value: 'coworking_space' }],
  shop: [{ key: 'shop', value: 'general' }]
};

export const CATEGORY_SEARCH_LABEL: Record<string, string> = {
  dentist: 'dentist',
  clinic: 'clinic',
  doctor: 'doctor',
  restaurant: 'restaurant',
  cafe: 'cafe',
  salon: 'hair salon',
  spa: 'spa',
  gym: 'gym',
  lawyer: 'law firm',
  accountant: 'accountant',
  real_estate: 'real estate',
  hotel: 'hotel',
  plumber: 'plumber',
  car_repair: 'auto repair',
  boutique: 'boutique',
  bakery: 'bakery',
  florist: 'florist',
  jewelry: 'jewelry store',
  clothes: 'clothing store',
  furniture: 'furniture store',
  gift: 'gift shop',
  coworking: 'coworking space',
  shop: 'shop'
};

const GENERIC_PLACEHOLDER_NAMES = new Set([
  'dentist',
  'dental',
  'clinic',
  'doctor',
  'doctors',
  'hospital',
  'restaurant',
  'cafe',
  'coffee',
  'salon',
  'hairdresser',
  'beauty',
  'spa',
  'gym',
  'fitness',
  'lawyer',
  'law firm',
  'accountant',
  'real estate',
  'hotel',
  'plumber',
  'auto repair',
  'car repair',
  'boutique',
  'bakery',
  'florist',
  'shop',
  'store'
]);

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter'
];

export interface NominatimPoiResult {
  place_id?: number;
  osm_type?: 'node' | 'way' | 'relation' | string;
  osm_id?: number;
  name?: string;
  display_name?: string;
  category?: string;
  type?: string;
  lat?: string;
  lon?: string;
  address?: Record<string, string>;
  extratags?: Record<string, string> | null;
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
  remark?: string;
}

export function resolveOsmRules(category: string): OsmTagRule[] {
  const clean = category.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!/^[a-z0-9_]+$/.test(clean)) return [];
  if (Object.hasOwn(CATEGORY_OSM_MAP, clean)) {
    return CATEGORY_OSM_MAP[clean];
  }
  return [
    { key: 'amenity', value: clean },
    { key: 'shop', value: clean },
    { key: 'office', value: clean }
  ];
}

function isGenericName(name: string): boolean {
  const normalized = name.trim().toLowerCase().replace(/\s+/g, ' ');
  return !normalized || GENERIC_PLACEHOLDER_NAMES.has(normalized);
}

export function buildCandidateFromNominatimPoi(
  poi: NominatimPoiResult,
  category: string,
  locationLabel: string
): RawCandidate | null {
  const name = (poi.name || poi.display_name?.split(',')[0] || '').trim();
  if (!name || isGenericName(name)) return null;

  const extra = poi.extratags ?? {};
  const addr = poi.address ?? {};

  const rawWebsite = extra.website || extra['contact:website'] || extra.url;
  const websiteUrl = rawWebsite ? normalizeUrl(rawWebsite) ?? undefined : undefined;
  const phone = extra.phone || extra['contact:phone'] || undefined;
  const email = extra.email || extra['contact:email'] || undefined;

  const socialLinks = [
    extra['contact:instagram'] || extra.instagram,
    extra['contact:facebook'] || extra.facebook,
    extra['contact:linkedin'] || extra.linkedin,
    extra['contact:twitter'] || extra.twitter
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => (v.startsWith('http') ? v : `https://${v}`));

  const streetPart = [addr.house_number, addr.road].filter(Boolean).join(' ');
  const areaPart = Array.from(new Set([addr.neighbourhood, addr.quarter, addr.suburb, addr.city_district]
    .filter(Boolean))).join(', ');
  const cityPart = addr.city || addr.town || addr.village || addr.state_district;
  const address = [streetPart, areaPart, cityPart].filter(Boolean).join(', ') || locationLabel;

  const osmType = poi.osm_type && ['node', 'way', 'relation'].includes(poi.osm_type) ? poi.osm_type : 'node';
  const osmUrl = poi.osm_id
    ? `https://www.openstreetmap.org/${osmType}/${poi.osm_id}`
    : `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${name} ${locationLabel}`)}`;

  const contacts: Partial<ContactInfo> = {
    email,
    phone,
    website: websiteUrl,
    socialLinks,
    location: address
  };

  const prettyCat = category.replace(/_/g, ' ');
  const descriptionLines = [
    `Local ${prettyCat} business in ${address}.`,
    websiteUrl ? `Listed website: ${websiteUrl}` : 'No website listed in OpenStreetMap.',
    phone ? `Phone: ${phone}` : '',
    email ? `Email: ${email}` : '',
    extra.opening_hours ? `Hours: ${extra.opening_hours}` : ''
  ].filter(Boolean);

  return {
    sourceId: 'local-business',
    sourceName: 'Local Business Finder (OpenStreetMap)',
    customerType: 'smb-business',
    title: `${name} (${prettyCat})`,
    description: descriptionLines.join(' '),
    url: websiteUrl ?? osmUrl,
    publishedAt: new Date().toISOString(),
    location: address,
    category,
    websiteUrl,
    noWebsite: !websiteUrl,
    contacts,
    tags: [category, locationLabel, 'local-smb'],
    rawMeta: { osmId: poi.osm_id ? `${osmType}/${poi.osm_id}` : undefined, osmUrl }
  };
}

async function queryOverpassBestEffort(
  bbox: [number, number, number, number],
  rules: OsmTagRule[],
  limit: number,
  signal?: AbortSignal
): Promise<OverpassElement[]> {
  const [south, north, west, east] = bbox;
  const boxStr = `${south.toFixed(5)},${west.toFixed(5)},${north.toFixed(5)},${east.toFixed(5)}`;
  const clauses = rules
    .flatMap((r) => [
      `node["${r.key}"="${r.value}"]["name"](${boxStr});`,
      `way["${r.key}"="${r.value}"]["name"](${boxStr});`
    ])
    .join('\n  ');

  const query = `[out:json][timeout:8];\n(\n  ${clauses}\n);\nout center ${Math.min(350, Math.max(limit * 5, 120))};`;

  for (const endpoint of OVERPASS_MIRRORS) {
    if (signal?.aborted) break;
    try {
      const res = await safeFetchText(endpoint, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        timeoutMs: 9000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json'
        },
        signal
      });
      const trimmed = res.text.trim();
      if (!res.ok || !trimmed.startsWith('{')) {
        continue;
      }
      const parsed = JSON.parse(trimmed) as OverpassResponse;
      if (Array.isArray(parsed.elements) && (!parsed.remark || parsed.elements.length > 0)) {
        return parsed.elements;
      }
    } catch {
      // Try next mirror silently — Nominatim handles discovery reliably
    }
  }
  throw new Error("Business lookup unavailable.");
}

export function buildOsmCandidateFromElement(
  el: OverpassElement,
  category: string,
  locationLabel: string
): RawCandidate | null {
  const tags = el.tags ?? {};
  const name = tags.name?.trim();
  if (!name || isGenericName(name)) return null;

  const rawWebsite = tags.website || tags['contact:website'] || tags.url;
  const websiteUrl = rawWebsite ? normalizeUrl(rawWebsite) ?? undefined : undefined;
  const phone = tags.phone || tags['contact:phone'] || undefined;
  const email = tags.email || tags['contact:email'] || undefined;

  const addressParts = [
    tags['addr:housenumber'] && tags['addr:street']
      ? `${tags['addr:housenumber']} ${tags['addr:street']}`
      : tags['addr:street'],
    tags['addr:neighbourhood'] || tags['addr:suburb'] || tags['addr:place'],
    tags['addr:city'],
    tags['addr:state']
  ].filter(Boolean);
  const address = addressParts.join(', ') || locationLabel;

  const socialLinks = [
    tags['contact:instagram'] || tags.instagram,
    tags['contact:facebook'] || tags.facebook,
    tags['contact:linkedin'] || tags.linkedin,
    tags['contact:twitter'] || tags.twitter
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => (v.startsWith('http') ? v : `https://${v}`));

  const osmUrl = `https://www.openstreetmap.org/${el.type}/${el.id}`;
  const contacts: Partial<ContactInfo> = {
    email,
    phone,
    website: websiteUrl,
    socialLinks,
    location: address
  };

  const descriptionLines = [
    `Local ${category.replace(/_/g, ' ')} business in ${address}.`,
    websiteUrl ? `Listed website: ${websiteUrl}` : 'No website listed in OpenStreetMap.',
    phone ? `Phone: ${phone}` : '',
    email ? `Email: ${email}` : '',
    tags.opening_hours ? `Hours: ${tags.opening_hours}` : ''
  ].filter(Boolean);

  return {
    sourceId: 'local-business',
    sourceName: 'Local Business Finder (OpenStreetMap)',
    customerType: 'smb-business',
    title: `${name} (${category.replace(/_/g, ' ')})`,
    description: descriptionLines.join(' '),
    url: websiteUrl ?? osmUrl,
    publishedAt: new Date().toISOString(),
    location: address,
    category,
    websiteUrl,
    noWebsite: !websiteUrl,
    contacts,
    tags: [category, locationLabel, 'local-smb'],
    rawMeta: { osmId: `${el.type}/${el.id}`, osmUrl }
  };
}

export function verifiedCandidates(
  area: Area, category: string, pois: NominatimPoiResult[], elements: OverpassElement[]
) {
  const matches = new Map<string, RawCandidate>();
  const rules = resolveOsmRules(category);
  const add = (candidate: RawCandidate | null, proof: ReturnType<typeof verifyPosition>) => {
    if (!candidate || !proof) return;
    const osmUrl = String(candidate.rawMeta?.osmUrl);
    if (matches.has(osmUrl)) return;
    candidate.contacts = { ...candidate.contacts, area: { query: area.query, label: area.label, osmUrl, ...proof } };
    matches.set(osmUrl, candidate);
  };
  for (const p of pois) {
    if (!p.osm_id || !p.name || !['node','way','relation'].includes(p.osm_type ?? '') ||
        !rules.some(r => r.key === p.category && r.value === p.type)) continue;
    const proof = verifyPosition(area, p.lat, p.lon, p.address ?? {});
    if (proof) add(buildCandidateFromNominatimPoi(p, category, area.query), proof);
  }
  for (const el of elements) {
    if (!el.id || !rules.some(r => el.tags?.[r.key] === r.value)) continue;
    const pos = el.type === 'node' ? el : el.center;
    const proof = verifyPosition(area, pos?.lat, pos?.lon, el.tags ?? {});
    if (proof) add(buildOsmCandidateFromElement(el, category, area.query), proof);
  }
  const score = (c: RawCandidate) => (c.websiteUrl ? 2 : 0) + (c.contacts?.phone || c.contacts?.email ? 1 : 0);
  return Array.from(matches.values()).sort((a,b) => score(b) - score(a));
}

export async function findLocalBusinesses(area: Area, category: string, limit: number, signal?: AbortSignal) {
  const [s,n,w,e] = area.bbox;
  const clean = category.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const rules = resolveOsmRules(clean);
  if (!rules.length) throw new Error('Invalid business category.');
  const pois = await nominatim<NominatimPoiResult>({
    q: CATEGORY_SEARCH_LABEL[clean] ?? clean.replace(/_/g, ' '), extratags: '1',
    bounded: '1', viewbox: [w,n,e,s].join(','), limit: '40'
  }, signal).catch(() => null);
  const primary = verifiedCandidates(area, clean, pois ?? [], []);
  if (primary.length >= limit || signal?.aborted) return primary.slice(0, limit);
  const elements = await queryOverpassBestEffort(area.bbox, rules, limit, signal).catch(() => null);
  if (pois === null && elements === null) throw new Error('Business lookup unavailable. Please retry shortly.');
  return verifiedCandidates(area, clean, pois ?? [], elements ?? []).slice(0, limit);
}

export const localBusinessSource: LeadSourcePlugin = {
  id: 'local-business',
  name: 'Local Business Finder (OpenStreetMap)',
  description:
    'Discovers real local SMBs in your target cities via OpenStreetMap and audits their websites for customer gaps.',
  isEnabled(config) {
    return (
      config.sources.localBusiness.enabled &&
      config.sources.localBusiness.locations.length > 0 &&
      config.sources.localBusiness.categories.length > 0
    );
  },
  async collect(context: LeadSourceContext): Promise<RawCandidate[]> {
    const cfg = context.config.sources.localBusiness;
    const candidates: RawCandidate[] = [];
    const seenKeys = new Set<string>();

    for (const location of cfg.locations) {
      if (context.signal?.aborted) break;
      context.logger(`[local-business] Geocoding "${location}"...`);
      try {
        const area = await geocodeLocation(location, context.signal);
        context.logger('[local-business] Matched ' + area.label);
        for (const category of cfg.categories) {
          if (context.signal?.aborted) break;
          const found = await findLocalBusinesses(area, category, cfg.limitPerQuery, context.signal);
          for (const business of found) {
            const key = String(business.rawMeta?.osmId);
            if (seenKeys.has(key)) continue;
            seenKeys.add(key);
            candidates.push(business);
          }
          context.logger('[local-business] ' + found.length + ' verified for ' + category + ' in ' + location);
        }
      } catch (error) {
        if (cfg.locations.length === 1 && !candidates.length) throw error;
        context.logger('[local-business] ' + location + ' - ' + (error instanceof Error ? error.message : 'Lookup failed'));
      }
    }

    if (cfg.auditWebsites && candidates.length > 0) {
      const toAudit = candidates.filter((c) => Boolean(c.websiteUrl));
      if (toAudit.length > 0) {
        context.logger(`[local-business] Auditing ${toAudit.length} business website(s)...`);
        await mapWithConcurrency(toAudit, 3, async (candidate) => {
          if (!candidate.websiteUrl) return;
          const audit = await auditWebsite(candidate.websiteUrl, {
            businessCategory: candidate.category,
            timeoutMs: 12000,
            signal: context.signal
          });
          candidate.audit = audit;
          candidate.contacts = {
            ...candidate.contacts,
            email: candidate.contacts?.email ?? audit.contacts.email,
            phone: candidate.contacts?.phone ?? audit.contacts.phone,
            website: audit.reachable ? audit.finalUrl : candidate.websiteUrl,
            contactPage: audit.contacts.contactPage,
            location: candidate.contacts?.location ?? candidate.location,
            socialLinks: Array.from(
              new Set([...(candidate.contacts?.socialLinks ?? []), ...audit.contacts.socialLinks])
            ).slice(0, 6)
          };
        });
        const skipped = toAudit.filter(c => c.audit?.reachable === false);
        if (skipped.length) {
          context.logger('[local-business] ' + skipped.length + ' websites could not be verified and were left unscored.');
          await addIndexedTitles(skipped, context);
        }
      }
    }

    return candidates;
  }
};
