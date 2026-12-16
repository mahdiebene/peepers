import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildConfigFromPreset } from '../src/config/presets.js';
import { startDashboardServer } from '../src/server/app.js';
import { SourceRegistry } from '../src/sources/registry.js';
import { PeepersDatabase } from '../src/storage/database.js';
import type { LeadSourcePlugin } from '../src/types.js';

describe('Dashboard HTTP API & End-to-End Scan Pipeline', () => {
  let closeFn: (() => Promise<void>) | null = null;

  afterEach(async () => {
    if (closeFn) {
      await closeFn();
      closeFn = null;
    }
  });

  it('runs a full scan, rejects job listings, persists customers, updates CRM status, and exports CSV', async () => {
    const config = buildConfigFromPreset('web-dev');
    const db = await PeepersDatabase.open(':memory:');
    const mockSource: LeadSourcePlugin = {
      id: 'mock-source',
      name: 'Mock Customer Feed',
      description: 'Fixture source for testing',
      isEnabled: () => true,
      async collect() {
        return [
          {
            sourceId: 'mock-source',
            sourceName: 'Mock Customer Feed',
            customerType: 'founder-buyer',
            title: '[For Hire] React dev available',
            description: 'Hire me for your website!',
            url: 'https://example.com/spam-1',
            publishedAt: new Date().toISOString()
          },
          {
            sourceId: 'mock-source',
            sourceName: 'Mock Customer Feed',
            customerType: 'founder-buyer',
            title: '[Hiring] Need a freelance Next.js developer for our clinic website ($1,800 budget)',
            description: 'Looking for someone to build our new mobile-friendly web app. Willing to pay $1,800.',
            url: 'https://example.com/real-customer-1',
            publishedAt: new Date().toISOString(),
            author: 'real_founder'
          }
        ];
      }
    };

    const registry = new SourceRegistry([mockSource]);
    const configPath = path.join(os.tmpdir(), `peepers-test-${Date.now()}.yaml`);
    const { server, url } = await startDashboardServer({
      config,
      configPath,
      db,
      registry,
      port: 0,
      logger: () => undefined
    });

    closeFn = () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      });

    // 1. Serves HTML dashboard
    const htmlRes = await fetch(url);
    expect(htmlRes.status).toBe(200);
    expect(await htmlRes.text()).toContain('Peepers');

    // 2. Runs scan via API
    const scanRes = await fetch(`${url}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notify: false })
    });
    expect(scanRes.status).toBe(200);
    const scanJson = (await scanRes.json()) as {
      totalFetched: number;
      totalQualified: number;
      totalRejected: number;
      leads: Array<{ id: string; title: string; score: number }>;
    };
    expect(scanJson.totalFetched).toBe(2);
    expect(scanJson.totalQualified).toBe(1);
    expect(scanJson.totalRejected).toBe(1);

    const leadId = scanJson.leads[0].id;

    // 3. Updates CRM status & notes
    const patchRes = await fetch(`${url}/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'contacted', notes: 'Sent custom Next.js proposal' })
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { lead: { status: string; notes: string } };
    expect(patched.lead.status).toBe('contacted');
    expect(patched.lead.notes).toBe('Sent custom Next.js proposal');

    // 4. Exports CSV
    const csvRes = await fetch(`${url}/api/export?format=csv`);
    expect(csvRes.status).toBe(200);
    const csvText = await csvRes.text();
    expect(csvText).toContain('Next.js developer');
    expect(csvText).toContain('contacted');

    // 5. Streams real-time SSE scan events
    const sseRes = await fetch(`${url}/api/scan/stream?notify=false`);
    expect(sseRes.status).toBe(200);
    expect(sseRes.headers.get('content-type')).toContain('text/event-stream');
    const sseText = await sseRes.text();
    expect(sseText).toContain('"type":"scan_start"');
    expect(sseText).toContain('"type":"source_start"');
    expect(sseText).toContain('"type":"lead_found"');
    expect(sseText).toContain('"type":"lead_rejected"');
    expect(sseText).toContain('"type":"scan_done"');

    // 6. Clears leads cleanly (supports last_scan, dismissed, and all scopes)
    const clearRes = await fetch(`${url}/api/leads?scope=all`, { method: 'DELETE' });
    expect(clearRes.status).toBe(200);
    const clearJson = (await clearRes.json()) as { removed: number; scope: string };
    expect(clearJson.removed).toBe(1);
    const afterClear = await (await fetch(`${url}/api/leads`)).json() as { total: number };
    expect(afterClear.total).toBe(0);
  });

  it('refuses blind scanning when the user has not configured their profile yet', async () => {
    const config = buildConfigFromPreset('web-dev');
    const db = await PeepersDatabase.open(':memory:');
    const configPath = path.join(os.tmpdir(), `peepers-unconfigured-${Date.now()}.yaml`);
    const { server, url } = await startDashboardServer({
      config,
      configPath,
      configured: false,
      db,
      port: 0,
      logger: () => undefined
    });

    closeFn = () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      });

    const overviewRes = await fetch(`${url}/api/overview`);
    const overview = (await overviewRes.json()) as { configured: boolean };
    expect(overview.configured).toBe(false);

    const scanRes = await fetch(`${url}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    expect(scanRes.status).toBe(400);
    const scanErr = (await scanRes.json()) as { needsSetup?: boolean };
    expect(scanErr.needsSetup).toBe(true);
  });
});
