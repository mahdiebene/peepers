import { afterEach, describe, expect, it } from 'vitest';
import type http from 'node:http';
import { buildConfigFromPreset } from '../src/config/presets.js';
import { startDashboardServer } from '../src/server/app.js';
import { ExaQuotaTracker, SlidingWindowLimiter } from '../src/server/security.js';
import { PeepersDatabase } from '../src/storage/database.js';
import { isPrivateOrLocalHostname, isPrivateOrLocalIp } from '../src/utils/http.js';

describe('Security, Rate Limiting, Exa Quotas & Hosted Mode', () => {
  const servers: http.Server[] = [];
  const dbs: PeepersDatabase[] = [];

  afterEach(async () => {
    while (servers.length > 0) {
      const s = servers.pop()!;
      await new Promise<void>((resolve) => s.close(() => resolve()));
    }
    while (dbs.length > 0) {
      dbs.pop()!.close();
    }
  });

  it('blocks private IPv4, IPv6, IPv4-mapped IPv6, metadata, and integer IP SSRF targets', () => {
    for (const badIp of [
      '127.0.0.1',
      '10.0.0.4',
      '169.254.169.254',
      '172.16.0.1',
      '192.168.1.10',
      '100.64.0.1',
      '0.0.0.0',
      '::1',
      'fc00::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:169.254.169.254'
    ]) {
      expect(isPrivateOrLocalIp(badIp), `Expected private IP blocked: ${badIp}`).toBe(true);
    }

    for (const badHost of ['localhost', 'sub.localhost', 'metadata.internal', 'printer.local', '2130706433', '0x7f000001']) {
      expect(isPrivateOrLocalHostname(badHost), `Expected private host blocked: ${badHost}`).toBe(true);
    }

    for (const okIp of ['1.1.1.1', '8.8.8.8', '216.24.57.1', '2606:4700:4700::1111']) {
      expect(isPrivateOrLocalIp(okIp), `Expected public IP allowed: ${okIp}`).toBe(false);
    }
    expect(isPrivateOrLocalHostname('peepers.tech')).toBe(false);
  });

  it('enforces sliding-window rate limits and per-user + global Exa daily quotas', () => {
    const limiter = new SlidingWindowLimiter(2, 60_000);
    expect(limiter.check('ip1').allowed).toBe(true);
    expect(limiter.check('ip1').allowed).toBe(true);
    const blocked = limiter.check('ip1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(limiter.check('ip2').allowed).toBe(true);

    const quota = new ExaQuotaTracker({ userDailyLimit: 3, globalDailyLimit: 4 });
    expect(quota.consume('u1').remainingToday).toBe(2);
    expect(quota.consume('u1').remainingToday).toBe(1);
    expect(quota.consume('u1').remainingToday).toBe(0);
    expect(quota.inspect('u1').allowed).toBe(false);

    // Persisted DB usage also enforced across restarts
    expect(quota.inspect('u2', 3).allowed).toBe(false);

    // Global cap blocks u3 after 4th total scan
    expect(quota.consume('u3').allowed).toBe(true);
    expect(quota.inspect('u4').allowed).toBe(false);
  });

  it('serves landing page, seeded demo workspace, security headers, and blocks anonymous writes in hosted mode', async () => {
    const db = await PeepersDatabase.open(':memory:');
    dbs.push(db);
    const config = buildConfigFromPreset('web-dev');
    const { server, url } = await startDashboardServer({
      config,
      configPath: 'peepers.config.yaml',
      db,
      port: 0,
      supabaseEnv: {
        url: 'https://example.supabase.co',
        publishableKey: 'sb_publishable_test'
      }
    });
    servers.push(server);

    // Landing page served at / with security headers
    const landingRes = await fetch(`${url}/`);
    expect(landingRes.status).toBe(200);
    expect(landingRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(landingRes.headers.get('x-frame-options')).toBe('SAMEORIGIN');
    const landingHtml = await landingRes.text();
    expect(landingHtml).toContain('Create free account');
    expect(landingHtml).toContain('Explore live demo');

    // App dashboard served at /app
    const appRes = await fetch(`${url}/app`);
    expect(appRes.status).toBe(200);
    expect(await appRes.text()).toContain('authModal');

    // Anonymous overview returns seeded demo mode
    const ovRes = await fetch(`${url}/api/overview`);
    expect(ovRes.status).toBe(200);
    const ov = (await ovRes.json()) as { hostedMode: boolean; demoMode: boolean; stats: { total: number } };
    expect(ov.hostedMode).toBe(true);
    expect(ov.demoMode).toBe(true);
    expect(ov.stats.total).toBe(4);

    // Anonymous leads returns seeded demo leads
    const leadsRes = await fetch(`${url}/api/leads`);
    expect(leadsRes.status).toBe(200);
    const leadsBody = (await leadsRes.json()) as { leads: Array<{ id: string }> };
    expect(leadsBody.leads.length).toBe(4);

    // All write / scan endpoints reject anonymous callers with 401 authRequired
    const checks = [
      fetch(`${url}/api/config`, { method: 'PUT', body: JSON.stringify(config) }),
      fetch(`${url}/api/leads`, { method: 'DELETE' }),
      fetch(`${url}/api/leads/demo_northside_dental`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'saved' })
      }),
      fetch(`${url}/api/scan`, { method: 'POST', body: JSON.stringify({}) }),
      fetch(`${url}/api/scan/stream`)
    ];
    const results = await Promise.all(checks);
    for (const r of results) {
      expect(r.status).toBe(401);
      const body = (await r.json()) as { authRequired?: boolean };
      expect(body.authRequired).toBe(true);
    }
  });
});
