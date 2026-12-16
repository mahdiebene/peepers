import type { ContactInfo, LeadSourceContext, LeadSourcePlugin, RawCandidate } from '../types.js';
import { auditWebsite } from '../core/auditor.js';
import { mapWithConcurrency, normalizeUrl, safeFetchText, sleep } from '../utils/http.js';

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

const CATEGORY_SEARCH_LABEL: Record<string, string> = {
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

interface NominatimGeoResult {
  display_name: string;
  boundingbox?: [string, string, string, string]; // [south, north, west, east]
}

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
}

export function resolveOsmRules(category: string): OsmTagRule[] {
  const clean = category.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (CATEGORY_OSM_MAP[clean]) {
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
  return normalized.length < 3 || GENERIC_PLACEHOLDER_NAMES.has(normalized);
}

function clampBbox(bbox: [number, number, number, number]): [number, number, number, number] {
  const [south, north, west, east] = bbox;
  const maxSpan = 0.45;
  const latCenter = (south + north) / 2;
  const lonCenter = (west + east) / 2;
  const halfLat = Math.max(0.04, Math.min((north - south) / 2, maxSpan / 2));
  const halfLon = Math.max(0.04, Math.min((east - west) / 2, maxSpan / 2));
  return [latCenter - halfLat, latCenter + halfLat, lonCenter - halfLon, lonCenter + halfLon];
}

async function geocodeLocation(
  location: string,
  signal?: AbortSignal
): Promise<{ label: string; bbox: [number, number, number, number] } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(location)}`;
  const res = await safeFetchText(url, {
    timeoutMs: 10000,
    headers: { Accept: 'application/json' },
    signal
  });
  if (!res.ok) return null;
  const results = JSON.parse(res.text) as NominatimGeoResult[];
  const first = results[0];
  if (!first?.boundingbox) return null;
  const [south, north, west, east] = first.boundingbox.map(Number);
  return {
    label: first.display_name,
    bbox: clampBbox([south, north, west, east])
  };
}

async function queryNominatimPois(
  location: string,
  bbox: [number, number, number, number],
  category: string,
  limit: number,
  signal?: AbortSignal
): Promise<NominatimPoiResult[]> {
  const cleanCat = category.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const searchTerm = CATEGORY_SEARCH_LABEL[cleanCat] ?? category.replace(/_/g, ' ');
  const [south, north, west, east] = bbox;
  const viewbox = `${west.toFixed(5)},${north.toFixed(5)},${east.toFixed(5)},${south.toFixed(5)}`;
  const fetchLimit = Math.min(Math.max(limit * 2, 18), 40);

  // 1. Bounded viewbox search guarantees results stay inside the requested city/area
  const boundedUrl =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&extratags=1&addressdetails=1` +
    `&bounded=1&viewbox=${encodeURIComponent(viewbox)}&limit=${fetchLimit}&q=${encodeURIComponent(searchTerm)}`;

  const boundedRes = await safeFetchText(boundedUrl, {
    timeoutMs: 10000,
    headers: { Accept: 'application/json' },
    signal
  });

  const combined: NominatimPoiResult[] = [];
  if (boundedRes.ok && boundedRes.text.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(boundedRes.text) as NominatimPoiResult[];
      combined.push(...parsed);
    } catch {
      // Ignore malformed JSON
    }
  }

  // 2. If bounded search returned sparse results, run "<category> in <city>" inside the same viewbox
  if (combined.length < Math.min(limit, 6) && !signal?.aborted) {
    await sleep(1050);
    const phraseUrl =
      `https://nominatim.openstreetmap.org/search?format=jsonv2&extratags=1&addressdetails=1` +
      `&viewbox=${encodeURIComponent(viewbox)}&limit=${fetchLimit}&q=${encodeURIComponent(`${searchTerm} in ${location}`)}`;
    try {
      const phraseRes = await safeFetchText(phraseUrl, {
        timeoutMs: 10000,
        headers: { Accept: 'application/json' },
        signal
      });
      if (phraseRes.ok && phraseRes.text.trim().startsWith('[')) {
        const parsed = JSON.parse(phraseRes.text) as NominatimPoiResult[];
        combined.push(...parsed);
      }
    } catch {
      // Keep bounded results
    }
  }

  return combined;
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
  const areaPart = addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district;
  const cityPart = addr.city || addr.town || addr.village || addr.state_district || locationLabel;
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

  const query = `[out:json][timeout:8];\n(\n  ${clauses}\n);\nout center ${Math.max(limit * 2, 20)};`;

  for (const endpoint of OVERPASS_MIRRORS) {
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
      if (Array.isArray(parsed.elements) && parsed.elements.length > 0) {
        return parsed.elements;
      }
    } catch {
      // Try next mirror silently — Nominatim handles discovery reliably
    }
  }
  return [];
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

  // Keep businesses that have a website, contact info, OR a real street address
  if (!websiteUrl && !phone && !email && socialLinks.length === 0 && addressParts.length === 0) {
    return null;
  }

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
      const geo = await geocodeLocation(location, context.signal);
      if (!geo) {
        context.logger(`[local-business] Could not locate "${location}", skipping.`);
        continue;
      }

      for (const category of cfg.categories) {
        if (context.signal?.aborted) break;
        context.logger(`[local-business] Searching "${category}" businesses in ${location}...`);
        let taken = 0;

        // 1. Primary: fast bounded Nominatim POI search (reliable worldwide, ~0.5–1.5s)
        try {
          await sleep(1050);
          const pois = await queryNominatimPois(location, geo.bbox, category, cfg.limitPerQuery, context.signal);
          // Prioritize entries that have a website or phone/email first
          pois.sort((a, b) => {
            const scorePoi = (p: NominatimPoiResult) => {
              const ex = p.extratags ?? {};
              return (ex.website || ex['contact:website'] ? 2 : 0) + (ex.phone || ex['contact:phone'] || ex.email ? 1 : 0);
            };
            return scorePoi(b) - scorePoi(a);
          });

          for (const poi of pois) {
            const dedupeKey = poi.osm_id
              ? `${poi.osm_type ?? 'node'}/${poi.osm_id}`
              : `${(poi.name ?? '').toLowerCase()}|${location.toLowerCase()}`;
            if (seenKeys.has(dedupeKey)) continue;
            const candidate = buildCandidateFromNominatimPoi(poi, category, location);
            if (!candidate) continue;
            seenKeys.add(dedupeKey);
            candidates.push(candidate);
            taken++;
            if (taken >= cfg.limitPerQuery) break;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          context.logger(`[local-business] Nominatim search issue for ${category} in ${location}: ${msg}`);
        }

        // 2. Bonus: best-effort Overpass enrichment when Nominatim returned fewer than half the limit
        if (taken < Math.ceil(cfg.limitPerQuery / 2) && !context.signal?.aborted) {
          const rules = resolveOsmRules(category);
          const elements = await queryOverpassBestEffort(geo.bbox, rules, cfg.limitPerQuery, context.signal);
          for (const el of elements) {
            const key = `${el.type}/${el.id}`;
            if (seenKeys.has(key)) continue;
            const candidate = buildOsmCandidateFromElement(el, category, location);
            if (!candidate) continue;
            seenKeys.add(key);
            candidates.push(candidate);
            taken++;
            if (taken >= cfg.limitPerQuery) break;
          }
        }

        context.logger(`[local-business] Found ${taken} ${category} business(es) in ${location}.`);
      }
    }

    if (cfg.auditWebsites && candidates.length > 0) {
      const toAudit = candidates.filter((c) => Boolean(c.websiteUrl));
      if (toAudit.length > 0) {
        context.logger(`[local-business] Auditing ${toAudit.length} business website(s)...`);
        await mapWithConcurrency(toAudit, 4, async (candidate) => {
          if (!candidate.websiteUrl) return;
          const audit = await auditWebsite(candidate.websiteUrl, {
            businessCategory: candidate.category,
            timeoutMs: 8000,
            signal: context.signal
          });
          candidate.audit = audit;
          candidate.contacts = {
            email: candidate.contacts?.email ?? audit.contacts.email,
            phone: candidate.contacts?.phone ?? audit.contacts.phone,
            website: audit.finalUrl || candidate.websiteUrl,
            contactPage: audit.contacts.contactPage,
            location: candidate.contacts?.location ?? candidate.location,
            socialLinks: Array.from(
              new Set([...(candidate.contacts?.socialLinks ?? []), ...audit.contacts.socialLinks])
            ).slice(0, 6)
          };
        });
      }
    }

    return candidates;
  }
};
