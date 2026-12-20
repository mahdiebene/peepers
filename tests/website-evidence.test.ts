import { afterEach, describe, expect, it, vi } from 'vitest';
import Exa from 'exa-js';
import { buildConfigFromPreset } from '../src/config/presets.js';
import { analyzeHtmlForAudit, auditWebsite } from '../src/core/auditor.js';
import { qualifyCandidate } from '../src/core/qualifier.js';
import { addIndexedTitles } from '../src/sources/exa-buyers.js';
import { PeepersDatabase } from '../src/storage/database.js';
import { DEMO_LEADS } from '../src/storage/demo-data.js';
import { startDashboardServer } from '../src/server/app.js';
import { renderDashboardHtml } from '../src/server/ui.js';
import * as http from '../src/utils/http.js';
import type { RawCandidate } from '../src/types.js';

const url = 'https://clinic.example/';
const html = '<title>Community Dental Clinic</title><h1>Community Dental Clinic</h1><p>We offer family dental care in your neighborhood.</p>';
const input = { url, finalUrl: url, headers: {}, httpStatus: 200, responseTimeMs: 6200, html };
const config = buildConfigFromPreset('web-dev');
const example: RawCandidate = {
  sourceId: 'local-business', sourceName: 'Local businesses', customerType: 'smb-business',
  url, websiteUrl: url, title: 'Community Dental Clinic (dentist)', category: 'dentist',
  description: 'Dentist', publishedAt: new Date().toISOString()
};
const denied = analyzeHtmlForAudit({ ...input, httpStatus: 403 });
const oldAudit = { ...analyzeHtmlForAudit(input), httpStatus: 403, reachable: true };
const response = (status: number) => ({ ok: status === 200, status, url, headers: new Headers(), text: html, durationMs: 245 });

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe('Website evidence', () => {
  it.each([204, 301, 401, 403, 404, 429, 500, 503])('never scores HTTP %i', httpStatus => {
    const audit = analyzeHtmlForAudit({ ...input, httpStatus });
    expect(audit).toMatchObject({ reachable: false, issues: [], httpStatus });
    expect(qualifyCandidate({ ...example, audit }, config.profile)).toMatchObject({
      accepted: false, score: 0, pitchDraft: '', painPoints: []
    });
  });

  it.each([
    { html: '<title>Just a moment...</title><p>Checking your browser while we secure the connection</p>' },
    { html: '<div id="app"></div><script>document.body.innerText = "This is only JavaScript"</script>' },
    { html: '<h1>Access denied</h1><p>You do not have permission to access this site.</p>' },
    { headers: { 'content-type': 'application/pdf' } },
    { headers: { 'cf-mitigated': 'challenge' } },
    { truncated: true }
  ])('discards unusable 200 responses', patch => {
    expect(analyzeHtmlForAudit({ ...input, ...patch })).toMatchObject({ reachable: false, issues: [] });
  });

  it('retries a transient upstream failure once but stops immediately on denial', async () => {
    const mock = vi.spyOn(http, 'safeFetchText').mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(200)).mockResolvedValueOnce(response(403));
    expect((await auditWebsite(url)).reachable).toBe(true);
    expect((await auditWebsite(url)).reachable).toBe(false);
    expect(mock).toHaveBeenCalledTimes(3);
    expect(mock.mock.calls.every(([, opts]) => opts?.blockPrivateIps)).toBe(true);
  });

  it('does not count independent copies of the same missing tag or an isolated timing observation', () => {
    const audit = analyzeHtmlForAudit(input);
    const tag = audit.issues.find(i => i.code === 'not_mobile_friendly')!;
    const timing = audit.issues.find(i => i.code === 'slow_ttfb')!;
    const result = qualifyCandidate({ ...example, audit: { ...audit, issues: [tag, tag, timing] } }, config.profile);
    expect(result.score).toBe(48);
    expect(result.painPoints).toEqual([tag.label]);
  });

  it('uses only exact indexed titles within quota, never as evidence for a site score', async () => {
    vi.stubEnv('EXA_API_KEY', 'fixture');
    const reserveExa = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const request = vi.spyOn(Exa.prototype, 'getContents').mockResolvedValue({ results: [
      { url: 'https://unrelated.example/', title: 'Wrong city', text: 'Other practice' },
      { url, title: 'Dental care', text: 'Public clinic listing' }
    ] } as never);
    const item = { ...example, audit: denied };
    const context = { config, reserveExa, logger: vi.fn() };
    await addIndexedTitles([item], context);
    expect(request).not.toHaveBeenCalled();
    await addIndexedTitles([item, { ...item, websiteUrl: url + '?token=private' }], context);
    expect(request).toHaveBeenCalledWith([url], expect.objectContaining({ livecrawl: 'never' }), expect.anything());
    expect(item).toHaveProperty('indexedTitle', 'Dental care');
    expect(qualifyCandidate(item, config.profile).accepted).toBe(false);
  });

  it('quarantines legacy 403s before ranking and rechecks the saved URL in place', async () => {
    const db = await PeepersDatabase.open(':memory:');
    const lead = { ...DEMO_LEADS[0], ...example, notes: 'Spoke Monday', status: 'saved' as const,
      audit: oldAudit, score: 100, tier: 'hot' as const, pitchDraft: 'Hi Clinic team,\n\nI took a look at https://clinic.example/ and noticed the following.\n- HTTP 403' };
    db.upsertLead(lead);
    db.upsertLead({ ...lead, id: 'valid', fingerprint: 'valid', score: 50, tier: 'warm', audit: analyzeHtmlForAudit(input) });
    expect(db.getStats().hot).toBe(0);
    expect(db.listLeads({ tier: 'hot' })).toHaveLength(0);
    expect(db.listLeads({ limit: 1 })[0].id).toBe('valid');
    expect(db.listLeads({ offset: 1 })[0]).toMatchObject({ pitchDraft: '', score: 0, painPoints: [], audit: { reachable: false } });
    const { server, url: local } = await startDashboardServer({ config: { ...config, profile: { ...config.profile, minScore: 1 } },
      db, configPath: 'unused.yaml', supabaseEnv: null, port: 0, logger: () => {} });
    try {
      const mock = vi.spyOn(http, 'safeFetchText').mockResolvedValueOnce(response(403)).mockResolvedValueOnce(response(200));
      const check = async () => (await fetch(local + '/api/audit', { method: 'POST',
        body: JSON.stringify({ recheckId: lead.id, url: 'https://wrong.example/' }) })).json();
      const blocked = await check();
      expect(blocked.lead).toBeUndefined();
      expect(blocked.audit.httpStatus).toBe(403);
      const checked = await check();
      expect(mock.mock.calls.map(([u]) => u)).toEqual([url, url]);
      expect(checked.lead).toMatchObject({ id: lead.id, notes: 'Spoke Monday', status: 'saved', audit: { reachable: true } });
      expect(checked.lead.pitchDraft).not.toContain('403');
      expect(db.getStats().total).toBe(2);
    } finally {
      server.close();
      db.close();
    }
  });

  it('keeps the provider picker out of both scan and profile forms', () => {
    const page = renderDashboardHtml();
    expect(page).not.toMatch(/Exa AI search|toggleScanDraftSource|toggleSource\(/i);
    expect(page).toContain('Location (optional)');
    expect(page).toContain('Recheck site');
  });
});
