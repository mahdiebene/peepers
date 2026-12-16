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

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

interface NominatimResult {
  display_name: string;
  boundingbox?: [string, string, string, string]; // [south, north, west, east]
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

function clampBbox(bbox: [number, number, number, number]): [number, number, number, number] {
  // Prevent excessively huge boxes that time out Overpass (cap span to ~0.35 degrees around center)
  const [south, north, west, east] = bbox;
  const maxSpan = 0.35;
  const latCenter = (south + north) / 2;
  const lonCenter = (west + east) / 2;
  const halfLat = Math.min((north - south) / 2, maxSpan / 2);
  const halfLon = Math.min((east - west) / 2, maxSpan / 2);
  return [latCenter - halfLat, latCenter + halfLat, lonCenter - halfLon, lonCenter + halfLon];
}

async function geocodeLocation(
  location: string,
  signal?: AbortSignal
): Promise<{ label: string; bbox: [number, number, number, number] } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(location)}`;
  const res = await safeFetchText(url, {
    timeoutMs: 10000,
    headers: { Accept: 'application/json' },
    signal
  });
  if (!res.ok) return null;
  const results = JSON.parse(res.text) as NominatimResult[];
  const first = results[0];
  if (!first?.boundingbox) return null;
  const [south, north, west, east] = first.boundingbox.map(Number);
  return {
    label: first.display_name,
    bbox: clampBbox([south, north, west, east])
  };
}

async function queryOverpass(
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

  const query = `[out:json][timeout:20];\n(\n  ${clauses}\n);\nout center ${Math.max(limit * 2, 20)};`;

  let lastError: unknown;
  for (const endpoint of OVERPASS_MIRRORS) {
    try {
      const res = await safeFetchText(endpoint, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        timeoutMs: 22000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json'
        },
        signal
      });
      if (!res.ok) {
        lastError = new Error(`Overpass returned HTTP ${res.status}`);
        continue;
      }
      const parsed = JSON.parse(res.text) as OverpassResponse;
      return parsed.elements ?? [];
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Overpass mirrors failed');
}

export function buildOsmCandidateFromElement(
  el: OverpassElement,
  category: string,
  locationLabel: string
): RawCandidate | null {
  const tags = el.tags ?? {};
  const name = tags.name?.trim();
  if (!name) return null;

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

  // Skip businesses that have neither a website nor any contact info / street address
  if (!websiteUrl && !phone && !email && socialLinks.length === 0) {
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
    'Discovers real local SMBs via free OpenStreetMap data and audits their websites for missing/outdated/slow/insecure customer gaps.',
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
    const seenOsm = new Set<string>();

    for (const location of cfg.locations) {
      context.logger(`[local-business] Geocoding "${location}" via Nominatim...`);
      const geo = await geocodeLocation(location, context.signal);
      if (!geo) {
        context.logger(`[local-business] Could not geocode "${location}", skipping.`);
        continue;
      }

      for (const category of cfg.categories) {
        const rules = resolveOsmRules(category);
        context.logger(`[local-business] Searching "${category}" businesses in ${location}...`);
        try {
          const elements = await queryOverpass(geo.bbox, rules, cfg.limitPerQuery, context.signal);
          let taken = 0;
          for (const el of elements) {
            const key = `${el.type}/${el.id}`;
            if (seenOsm.has(key)) continue;
            const candidate = buildOsmCandidateFromElement(el, category, location);
            if (!candidate) continue;
            seenOsm.add(key);
            candidates.push(candidate);
            taken++;
            if (taken >= cfg.limitPerQuery) break;
          }
          await sleep(800);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          context.logger(`[local-business] Overpass query failed for ${category} in ${location}: ${msg}`);
        }
      }
      await sleep(900);
    }

    if (cfg.auditWebsites && candidates.length > 0) {
      const toAudit = candidates.filter((c) => Boolean(c.websiteUrl));
      context.logger(`[local-business] Auditing ${toAudit.length} business websites...`);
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

    return candidates;
  }
};
