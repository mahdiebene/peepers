import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { exportLeadsAsCsv, exportLeadsAsJson, exportLeadsAsMarkdown } from '../src/exporters/index.js';
import { PeepersDatabase } from '../src/storage/database.js';
import type { CustomerLead } from '../src/types.js';

function makeLead(overrides: Partial<CustomerLead> = {}): CustomerLead {
  const now = new Date().toISOString();
  return {
    id: 'lead_1',
    fingerprint: 'fp_lead_1',
    sourceId: 'local-business',
    sourceName: 'Local Business Finder',
    customerType: 'smb-business',
    title: 'Sunset Dental (dentist)',
    summary: 'No website listed • Direct phone available',
    description: 'Local dentist without a website.',
    url: 'https://www.openstreetmap.org/node/1',
    score: 82,
    tier: 'hot',
    status: 'new',
    notes: '',
    location: 'Austin, TX',
    matchedSkills: ['Website Build / Recovery', 'Next.js'],
    painPoints: ['No website listed on OpenStreetMap / public directory'],
    buyerSignals: ['Real local business without web presence'],
    contacts: { email: 'info@sunsetdental.test', phone: '512-555-0100', socialLinks: [] },
    pitchDraft: 'Hi Sunset Dental team...',
    aiEnhanced: false,
    publishedAt: now,
    discoveredAt: now,
    updatedAt: now,
    ...overrides
  };
}

describe('SQLite Storage & Exporters', () => {
  it('deduplicates leads by fingerprint while preserving user CRM status and notes', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'peepers-db-test-'));
    const dbPath = path.join(tmpDir, 'test.db');

    try {
      const db = await PeepersDatabase.open(dbPath);
      const first = db.upsertLead(makeLead());
      expect(first.isNew).toBe(true);

      db.updateLeadCrm('lead_1', { status: 'contacted', notes: 'Emailed Dr. Smith on Tuesday' });

      // Re-scanning the same customer should update score/data without wiping status or notes
      const second = db.upsertLead(makeLead({ score: 88, summary: 'Updated summary' }));
      expect(second.isNew).toBe(false);
      expect(second.lead.status).toBe('contacted');
      expect(second.lead.notes).toBe('Emailed Dr. Smith on Tuesday');
      expect(second.lead.score).toBe(88);

      const stats = db.getStats();
      expect(stats.total).toBe(1);
      expect(stats.hot).toBe(1);
      expect(stats.byStatus.contacted).toBe(1);

      db.close();

      // Re-open from disk to verify persistence
      const reopened = await PeepersDatabase.open(dbPath);
      const persisted = reopened.getLead('lead_1');
      expect(persisted?.notes).toBe('Emailed Dr. Smith on Tuesday');
      expect(persisted?.status).toBe('contacted');
      reopened.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('keeps a manual pitch across rescans and delayed AI responses', async () => {
    const db = await PeepersDatabase.open(':memory:');
    const lead = makeLead();
    db.upsertLead(lead);
    db.updateLeadCrm(lead.id, { pitchDraft: 'Personal message' });
    const suggested = { ...lead, aiEnhanced: true, pitchDraft: 'Suggestion' };
    expect(db.upsertLead(suggested, lead.pitchDraft).lead.pitchDraft).toBe('Personal message');
    expect(db.upsertLead(lead).lead.pitchDraft).toBe('Personal message');
    expect(db.upsertLead(suggested, 'Personal message').lead.pitchDraft).toBe('Suggestion');
    db.close();
  });

  it('exports valid CSV, JSON, and Markdown digests', () => {
    const leads = [makeLead()];
    const csv = exportLeadsAsCsv(leads);
    expect(csv).toContain('Sunset Dental (dentist)');
    expect(csv).toContain('info@sunsetdental.test');

    const json = JSON.parse(exportLeadsAsJson(leads)) as CustomerLead[];
    expect(json).toHaveLength(1);
    expect(json[0].score).toBe(82);

    const md = exportLeadsAsMarkdown(leads);
    expect(md).toContain('# Peepers Potential Customer Digest');
    expect(md).toContain('Sunset Dental (dentist)');
    expect(md).toContain('Draft Outreach Pitch');
  });

  it('supports clearing dismissed leads, removing only the last scan, and clearing all leads', async () => {
    const db = await PeepersDatabase.open(':memory:');
    const t1 = '2026-12-15T10:00:00.000Z';
    const t2 = '2026-12-16T10:00:00.000Z';

    db.upsertLead(makeLead({ id: 'old_1', fingerprint: 'fp_old_1', discoveredAt: t1, status: 'saved' }));
    db.upsertLead(makeLead({ id: 'old_skip', fingerprint: 'fp_old_skip', discoveredAt: t1, status: 'dismissed' }));
    db.upsertLead(makeLead({ id: 'new_1', fingerprint: 'fp_new_1', discoveredAt: t2, status: 'new' }));
    db.recordScanRun({
      runId: 'run_latest',
      startedAt: t2,
      finishedAt: t2,
      totalFetched: 1,
      totalQualified: 1,
      totalRejected: 0,
      newLeads: 1,
      updatedLeads: 0,
      notifiedCount: 0,
      sources: [],
      leads: []
    });

    db.upsertLead(makeLead({
      id: 'later_audit', fingerprint: 'later', discoveredAt: '2026-12-16T10:00:01.000Z'
    }));
    expect(db.clearLeads('last_scan')).toBe(1);
    expect(db.getLead('later_audit')).not.toBeNull();
    expect(db.getLead('new_1')).toBeNull();
    expect(db.getLead('old_1')).not.toBeNull();

    expect(db.clearLeads('dismissed')).toBe(1);
    expect(db.getLead('old_skip')).toBeNull();

    expect(db.clearLeads('all')).toBe(2);
    expect(db.listLeads()).toHaveLength(0);
    db.close();
  });
});
