import { safeFetchText, sleep } from '../utils/http.js';

type Address = Record<string, string>;
type Polygon = number[][][];
export interface Place {
  name?: string;
  namedetails?: Address;
  display_name?: string;
  category?: string;
  addresstype?: string;
  type?: string;
  address?: Address;
  boundingbox?: string[];
  geojson?: { type: string; coordinates: unknown };
}

export interface Area {
  query: string;
  label: string;
  names: Set<string>;
  level: string;
  address: Address;
  bbox: [number, number, number, number];
  polygons: Polygon[];
}

const districts = ['suburb', 'neighbourhood', 'neighborhood', 'quarter', 'city_district', 'borough', 'district', 'residential', 'locality', 'place'];
const cities = ['city', 'town', 'village', 'municipality', 'hamlet'];
const levels = [...districts, ...cities, 'county', 'state_district', 'state', 'province', 'region', 'country', 'island', 'administrative'];
export const normalizePlace = (s = '') => s.normalize('NFKC').toLowerCase()
  .normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

function aliases(p: Place) {
  return new Set([p.name, ...Object.entries(p.namedetails ?? {})
    .filter(([key]) => /^(name|official_name|short_name|alt_name|int_name|loc_name)(:|$)/.test(key))
    .flatMap(([, v]) => v.split(';'))].map(v => normalizePlace(v)).filter(Boolean));
}

function parentNames(a: Address, level: string) {
  const names = new Set<string>();
  for (const [key, value] of Object.entries(a)) {
    if (key === level) continue;
    if (levels.includes(key) || key === 'country_code') names.add(normalizePlace(value));
    if (key.startsWith('ISO3166-2-')) names.add(normalizePlace(value.split('-').pop()));
  }
  if (names.has('us')) names.add('usa');
  if (names.has('gb')) names.add('uk');
  return names;
}

function numberValue(value: unknown) {
  return typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
}

function validPolygon(poly: unknown): poly is Polygon {
  return Array.isArray(poly) && poly.length > 0 && poly.every(ring =>
    Array.isArray(ring) && ring.length >= 4 && ring.every(pt => Array.isArray(pt)
      && Number.isFinite(pt[0]) && Number.isFinite(pt[1]) && Math.abs(pt[0]) <= 180 && Math.abs(pt[1]) <= 90)
    && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1]);
}

export class LocationError extends Error {}

export function resolveArea(query: string, places: Place[]): Area {
  const [name, ...parents] = query.split(/[,\uff0c\u060c]/).map(normalizePlace);
  const matches: Area[] = [];
  for (const place of places) {
    const level = place.addresstype ?? place.type ?? '';
    const address = place.address ?? {};
    const names = aliases(place);
    if (!['place', 'boundary'].includes(place.category ?? '') || !levels.includes(level) ||
        !name || !names.has(name) || !place.display_name || !place.boundingbox) continue;
    const context = parentNames(address, level);
    if (parents.some(p => !p || !context.has(p))) continue;
    const [s, n, w, e] = place.boundingbox.map(numberValue);
    if (!(s >= -90 && s < n && n <= 90 && w >= -180 && w < e && e <= 180)) continue;
    const geo = place.geojson;
    const polygons = geo?.type === 'MultiPolygon' ? geo.coordinates :
      geo?.type === 'Polygon' ? [geo.coordinates] : [];
    if (!Array.isArray(polygons) || !polygons.every(validPolygon)) continue;
    matches.push({ query, label: place.display_name, names, level, address, bbox: [s,n,w,e], polygons });
  }
  if (!matches.length) throw new LocationError('No exact place found. Check the spelling and include the city, region and country.');
  matches.sort((a,b) => Number(!!b.polygons.length) - Number(!!a.polygons.length));
  const best = matches[0];
  // A named point and its administrative boundary may be returned separately.
  for (const other of matches.slice(1)) {
    const [s,n,w,e] = other.bbox;
    const samePlace = best.polygons.length && !other.polygons.length && best.level === other.level &&
      best.address.country_code === other.address.country_code && inside(best, (w+e)/2, (s+n)/2);
    if (!samePlace && (best.label !== other.label || best.bbox.some((v,i) => v !== other.bbox[i]))) {
      throw new LocationError('Several places match. Add a region or country to narrow your search. Matches include ' +
        matches.slice(0, 3).map(m => m.label).join(' / '));
    }
  }
  return best;
}

function inRing(ring: number[][], x: number, y: number) {
  let within = false;
  for (let i = 1; i < ring.length; i++) {
    const [a,b] = ring[i-1], [c,d] = ring[i];
    if ((b > y) !== (d > y) && x < (c-a)*(y-b)/(d-b)+a) within = !within;
  }
  return within;
}

function inside(area: Area, x: number, y: number) {
  return area.polygons.some(([outer, ...holes]) =>
    inRing(outer, x, y) && !holes.some(r => inRing(r, x, y)));
}

// A map viewbox only limits retrieval. It never establishes membership.
export function verifyPosition(area: Area, latitude: unknown, longitude: unknown, addr: Address) {
  const lat = numberValue(latitude), lon = numberValue(longitude);
  const [s,n,w,e] = area.bbox;
  if (!(lat >= s && lat <= n && lon >= w && lon <= e)) return null;
  const local = districts.includes(area.level);
  const city = cities.includes(area.level);
  const keys = local ? districts : city ? cities : [area.level];
  const country = [area.address.country, area.address.country_code].map(v => normalizePlace(v)).filter(Boolean);
  const values = (keys: string[]) => keys.map(k => normalizePlace(addr[k] ?? addr['addr:' + k])).filter(Boolean);
  if (country.length && values(['country', 'country_code']).some(c => !country.includes(c))) return null;
  if ((local || city) && area.address.state) {
    const region = new Set([normalizePlace(area.address.state)]);
    for (const [key, code] of Object.entries(area.address)) {
      if (key.startsWith('ISO3166-2-')) region.add(normalizePlace(code.split('-').pop()));
    }
    if (values(['state']).some(state => !region.has(state))) return null;
  }
  if (local || city) {
    const town = city ? area.names : new Set(cities.map(k => normalizePlace(area.address[k])).filter(Boolean));
    if (town.size && values(['city', 'town', 'village']).some(c => !town.has(c))) return null;
  }
  if (area.polygons.length) return inside(area, lon, lat) ? { method: 'boundary' as const, lat, lon } : null;
  // A conflicting field at the requested level cannot be overridden by another level.
  const levelNames = values([area.level]);
  if (levelNames.length && !levelNames.every(v => area.names.has(v))) return null;
  return values(keys).some(v => area.names.has(v)) ? { method: 'address' as const, lat, lon } : null;
}

// Share in-flight lookups and serialize requests across concurrent workspaces.
const cache = new Map<string, { expires: number; result: Promise<string> }>();
let queue = Promise.resolve();
let nextRequest = 0;
let queued = 0;
export async function nominatim<T>(params: Record<string,string>, signal?: AbortSignal): Promise<T[]> {
  const url = new URL(process.env.PEEPERS_NOMINATIM_URL || 'https://nominatim.openstreetmap.org/search');
  url.search = new URLSearchParams({ format: 'jsonv2', addressdetails: '1', 'accept-language': 'en', ...params }).toString();
  const key = url.href;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return JSON.parse(await cached.result);
  if (signal?.aborted) throw new Error('Search stopped.');
  if (queued >= 10) throw new Error('Map service is busy. Try again in a moment.');
  queued++;
  const result = queue.then(async () => {
    await sleep(Math.max(0, nextRequest - Date.now()));
    nextRequest = Date.now() + 1100;
    const res = await safeFetchText(key, { timeoutMs: 12500, maxBytes: 3500000, headers: { Accept: 'application/json' } });
    if (!res.ok || !Array.isArray(JSON.parse(res.text))) throw new Error('Map service unavailable.');
    return res.text;
  });
  queue = result.then(() => {}, () => { cache.delete(key); }).finally(() => { queued--; });
  if (cache.size >= 32) cache.delete(cache.keys().next().value!);
  cache.set(key, { expires: Date.now() + 900000, result });
  try { return JSON.parse(await result); }
  catch { throw new Error('Map service unavailable. Please try again shortly.'); }
}

export async function geocodeLocation(location: string, signal?: AbortSignal) {
  if (!location.trim() || location.length > 160 || location.includes(';')) {
    throw new LocationError('Enter one location using commas between place names.');
  }
  const places = await nominatim<Place>({
    q: location, limit: '8', namedetails: '1', polygon_geojson: '1'
  }, signal);
  return resolveArea(location, places);
}
