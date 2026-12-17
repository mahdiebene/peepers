import { describe, expect, it, vi } from 'vitest';
import { resolveArea, verifyPosition, type Place } from '../src/sources/geography.js';
import { verifiedCandidates } from '../src/sources/local-business.js';
import { buildCandidateFingerprint } from '../src/core/dedupe.js';
import { buildConfigFromPreset } from '../src/config/presets.js';
import { renderLandingHtml } from '../src/server/landing.js';
import { renderDashboardHtml } from '../src/server/ui.js';
import { startDashboardServer } from '../src/server/app.js';
import { PeepersDatabase } from '../src/storage/database.js';
import { DEMO_LEADS } from '../src/storage/demo-data.js';
import * as http from '../src/utils/http.js';

const place: Place = {
  name: 'Banasree', display_name: 'Banasree, Dhaka, Bangladesh', category: 'place', addresstype: 'suburb',
  address: { suburb: 'Banasree', city: 'Dhaka', country: 'Bangladesh', country_code: 'bd' },
  namedetails: { name: '\u09ac\u09a8\u09b6\u09cd\u09b0\u09c0', 'name:en': 'Banasree' },
  boundingbox: ['23.7417123','23.7817123','90.4112774','90.4512774']
};
const area = resolveArea(place.display_name!, [place]);
const poi = {
  name: 'Maple Kitchen', osm_id: 12, osm_type: 'node', lat: '23.76', lon: '90.43',
  category: 'amenity', type: 'restaurant', address: place.address
};
const ring = (min: number, max: number) => [[min,min],[max,min],[max,max],[min,max],[min,min]];
const town = {
  name: 'Springfield', category: 'boundary', addresstype: 'city', display_name: 'Springfield, Illinois, US',
  address: { city: 'Springfield', state: 'Illinois', 'ISO3166-2-lvl4': 'US-IL', country_code: 'us' },
  boundingbox: ['0','10','0','10'],
  geojson: { type: 'MultiPolygon', coordinates: [[ring(0,5), ring(1,2)], [ring(7,10)]] }
};

describe('place selection and membership', () => {
  it('respects the requested hierarchy even when the first result is a different place', () => {
    const other = { ...town, display_name: 'Springfield, Missouri, US', address: { state:'Missouri' } };
    expect(resolveArea('Springfield, IL, US', [other,town]).label).toEqual(town.display_name);
    expect(() => resolveArea('Springfield', [other,town])).toThrow(/Several/);
    expect(() => resolveArea('Springfield, Peru', [town])).toThrow(/exact/);
    expect(() => resolveArea('Banasree, Dhaka, Bangladesh', [{ ...place, name:'Dhaka', namedetails:{} }])).toThrow();
    expect(() => resolveArea('Springfield', [{ ...town, category:'highway' }])).toThrow();
  });
  it('supports local scripts, accents and exact district addresses', () => {
    expect(verifyPosition(area, 23.76, 90.43, { 'addr:suburb': place.namedetails!.name })?.method).toBe('address');
    const barrio = resolveArea('Malasana, Madrid', [{ ...place, name:'Malasa\u00f1a', namedetails:{},
      address:{ city:'Madrid' }, display_name:'Malasa\u00f1a, Madrid', boundingbox:['40.41','40.44','-3.72','-3.69'] }]);
    expect(verifyPosition(barrio, 40.42, -3.7, {neighbourhood:'Malasa\u00f1a'})).toBeTruthy();
    expect(verifyPosition(barrio, 40.42, -3.7, {neighbourhood:'Chueca'})).toBeNull();
  });
  it.each([{ city:'Dhaka' }, { road:'Banasree' }, {suburb:'South Banasree'},
    { suburb:'Banasree', city:'Chittagong' }, {suburb:'Banasree',country_code:'in'}])
    ('rejects insufficient or contradictory evidence %o', addr => {
      expect(verifyPosition(area, 23.76, 90.43, addr)).toBeNull();
    });
  it('rejects contradictory addresses even when another administrative level has the same name', () => {
    expect(verifyPosition(area, 23.76, 90.43, {suburb:'Rampura', city_district:'Banasree'})).toBeNull();
    const city = resolveArea('Springfield, Illinois, USA', [town]);
    expect(verifyPosition(city,4,4,{ 'addr:state':'IL' })).toBeTruthy();
    expect(verifyPosition(city,4,4,{ 'addr:state':'Missouri' })).toBeNull();
  });
  it('handles polygon holes, islands, invalid coordinates and boundary precedence', () => {
    const a = resolveArea('Springfield, Illinois', [town]);
    expect(verifyPosition(a, 4, 4, {})?.method).toBe('boundary');
    expect(verifyPosition(a, 8, 8, {})).toBeTruthy();
    for (const p of [1.5, 6, 11, NaN, null, '', undefined]) {
      expect(verifyPosition(a, p, p, {city:'Springfield'})).toBeNull();
    }
  });
  it('checks both providers, categories, way centers and duplicate OSM ids before ranking', () => {
    const tags = { name:'Maple Annex', amenity:'restaurant', 'addr:suburb':'Banasree' };
    const matches = verifiedCandidates(area, 'restaurant', [
      poi, {...poi,osm_id:14,type:'cafe'}, {...poi,osm_id:15,lat:'23.79'}, {...poi,osm_id:16,address:{city:'Dhaka'}}
    ], [
      { id: 12, type:'node',lat:23.76,lon:90.43,tags },
      { id: 13, type:'way', center:{lat:23.76,lon:90.43},tags },
      { id: 14, type:'way', center:{lat:23.76,lon:90.40},tags },
      { id: 15, type:'node',lat:23.76,lon:90.43,tags:{...tags,'addr:suburb':'Rampura'} }
    ]);
    expect(matches.map(m => m.rawMeta?.osmId)).toEqual(['node/12','way/13']);
    expect(new Set(matches.map(buildCandidateFingerprint)).size).toBe(2);
  });
});

it.each([renderLandingHtml,renderDashboardHtml])('compiles all embedded scripts on %s', render => {
  const scripts = Array.from(render().matchAll(/<script>([\s\S]*?)<\/script>/g));
  expect(scripts.length).toBeGreaterThan(0);
  for (const script of scripts) new Function(script[1]);
});

it('keeps unrelated leads out of previews, scans, refreshed lists and exports including empty searches', async () => {
  const db = await PeepersDatabase.open(':memory:');
  const config = buildConfigFromPreset('web-dev');
  const { server, url } = await startDashboardServer({
    config, db, configPath:'unused.yaml', supabaseEnv:null, port:0, logger: () => {}
  });
  const mock = vi.spyOn(http, 'safeFetchText').mockImplementation(async raw => {
    const params = new URL(raw).searchParams;
    const body = raw.includes('overpass') ? {elements:[]} : params.has('namedetails') ? [place] :
      [poi, {...poi,osm_id:99,name:'Elsewhere',address:{suburb:'Rampura'}}];
    return {ok:true, text:JSON.stringify(body), status:200, finalUrl:raw, responseTimeMs:2};
  });
  try {
    db.upsertLead(DEMO_LEADS[0]);
    const get = async (path:string) => (await fetch(url+path)).json();
    const query = new URLSearchParams({ location:area.query, category:'restaurant' });
    expect((await get('/api/local-search?'+query)).businesses).toHaveLength(1);
    const scan = async (category:string) => (await fetch(url+'/api/scan', {method:'POST',
      body:JSON.stringify({cities:[area.query],categories:[category],sources:['exa-buyers','reddit-buyers'],notify:false})})).json();
    const first = await scan('restaurant');
    expect(first.sources.map(s=>s.sourceId)).toEqual(['local-business']);
    expect(first.leads).toHaveLength(1);
    expect(first.leads[0].contacts.area.runId).toBe(first.runId);
    const again = await scan('restaurant');
    expect(again.updatedLeads).toBe(1);
    const empty = await scan('dentist');
    expect((await get('/api/leads?areaRun='+again.runId)).leads).toHaveLength(1);
    expect((await get('/api/leads?areaRun='+empty.runId)).leads).toEqual([]);
    expect(await get('/api/export?format=json&areaRun='+empty.runId)).toEqual([]);
    expect((await get('/api/leads')).leads).toHaveLength(2);
    expect(mock.mock.calls.filter(([u])=>u.includes('viewbox')).every(([u])=>u.includes('bounded=1'))).toBe(true);
  } finally {
    mock.mockRestore();
    server.close();
    db.close();
  }
}, 12000);
