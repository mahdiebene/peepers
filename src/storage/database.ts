import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import type {
  ContactInfo,
  CustomerLead,
  CustomerType,
  LeadStatus,
  LeadTier,
  ScanRunSummary,
  WebsiteAudit
} from '../types.js';

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs();
  }
  return sqlJsPromise;
}

export interface LeadQueryFilters {
  status?: LeadStatus | 'all';
  tier?: LeadTier | 'all';
  customerType?: CustomerType | 'all';
  sourceId?: string;
  minScore?: number;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface LeadStats {
  total: number;
  hot: number;
  warm: number;
  cold: number;
  byStatus: Record<LeadStatus, number>;
  byCustomerType: Record<CustomerType, number>;
  bySource: Record<string, number>;
}

export interface ScanRunRecord {
  runId: string;
  startedAt: string;
  finishedAt: string;
  totalFetched: number;
  totalQualified: number;
  totalRejected: number;
  newLeads: number;
  updatedLeads: number;
  notifiedCount: number;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  fingerprint TEXT UNIQUE NOT NULL,
  source_id TEXT NOT NULL,
  source_name TEXT NOT NULL,
  customer_type TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  url TEXT NOT NULL,
  score INTEGER NOT NULL,
  tier TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT NOT NULL DEFAULT '',
  budget_text TEXT,
  location TEXT,
  category TEXT,
  matched_skills_json TEXT NOT NULL,
  pain_points_json TEXT NOT NULL,
  buyer_signals_json TEXT NOT NULL,
  contacts_json TEXT NOT NULL,
  audit_json TEXT,
  pitch_draft TEXT NOT NULL,
  ai_enhanced INTEGER NOT NULL DEFAULT 0,
  ai_reason TEXT,
  published_at TEXT NOT NULL,
  discovered_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leads_score ON leads(score DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source_id);
CREATE INDEX IF NOT EXISTS idx_leads_discovered ON leads(discovered_at DESC);

CREATE TABLE IF NOT EXISTS scan_runs (
  run_id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  finished_at TEXT NOT NULL,
  total_fetched INTEGER NOT NULL,
  total_qualified INTEGER NOT NULL,
  total_rejected INTEGER NOT NULL,
  new_leads INTEGER NOT NULL,
  updated_leads INTEGER NOT NULL,
  notified_count INTEGER NOT NULL,
  sources_json TEXT NOT NULL
);
`;

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToLead(row: Record<string, unknown>): CustomerLead {
  return {
    id: String(row.id),
    fingerprint: String(row.fingerprint),
    sourceId: String(row.source_id),
    sourceName: String(row.source_name),
    customerType: String(row.customer_type) as CustomerType,
    title: String(row.title),
    summary: String(row.summary),
    description: String(row.description),
    url: String(row.url),
    score: Number(row.score),
    tier: String(row.tier) as LeadTier,
    status: String(row.status) as LeadStatus,
    notes: String(row.notes ?? ''),
    budgetText: row.budget_text ? String(row.budget_text) : undefined,
    location: row.location ? String(row.location) : undefined,
    category: row.category ? String(row.category) : undefined,
    matchedSkills: safeJsonParse<string[]>(row.matched_skills_json, []),
    painPoints: safeJsonParse<string[]>(row.pain_points_json, []),
    buyerSignals: safeJsonParse<string[]>(row.buyer_signals_json, []),
    contacts: safeJsonParse<ContactInfo>(row.contacts_json, { socialLinks: [] }),
    audit: row.audit_json ? safeJsonParse<WebsiteAudit | undefined>(row.audit_json, undefined) : undefined,
    pitchDraft: String(row.pitch_draft ?? ''),
    aiEnhanced: Boolean(Number(row.ai_enhanced ?? 0)),
    aiReason: row.ai_reason ? String(row.ai_reason) : undefined,
    publishedAt: String(row.published_at),
    discoveredAt: String(row.discovered_at),
    updatedAt: String(row.updated_at)
  };
}

export class PeepersDatabase {
  private readonly db: Database;
  private readonly filePath: string | null;

  private constructor(db: Database, filePath: string | null) {
    this.db = db;
    this.filePath = filePath;
    this.db.run(SCHEMA_SQL);
  }

  static async open(dbPath: string): Promise<PeepersDatabase> {
    const SQL = await getSqlJs();
    if (dbPath === ':memory:') {
      return new PeepersDatabase(new SQL.Database(), null);
    }
    const resolved = path.resolve(process.cwd(), dbPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    let db: Database;
    if (fs.existsSync(resolved)) {
      const fileData = fs.readFileSync(resolved);
      db = new SQL.Database(fileData);
    } else {
      db = new SQL.Database();
    }
    const instance = new PeepersDatabase(db, resolved);
    instance.save();
    return instance;
  }

  save(): void {
    if (!this.filePath) return;
    const data = this.db.export();
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, this.filePath);
  }

  close(): void {
    this.save();
    this.db.close();
  }

  private queryAll(sql: string, params: Array<string | number | null> = []): Record<string, unknown>[] {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows: Record<string, unknown>[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  getLead(id: string): CustomerLead | null {
    const rows = this.queryAll('SELECT * FROM leads WHERE id = ? LIMIT 1', [id]);
    return rows[0] ? rowToLead(rows[0]) : null;
  }

  getLeadByFingerprint(fingerprint: string): CustomerLead | null {
    const rows = this.queryAll('SELECT * FROM leads WHERE fingerprint = ? LIMIT 1', [fingerprint]);
    return rows[0] ? rowToLead(rows[0]) : null;
  }

  upsertLead(lead: CustomerLead): { lead: CustomerLead; isNew: boolean } {
    const existing = this.getLeadByFingerprint(lead.fingerprint);
    const now = new Date().toISOString();

    if (!existing) {
      this.db.run(
        `INSERT INTO leads (
          id, fingerprint, source_id, source_name, customer_type,
          title, summary, description, url, score, tier, status, notes,
          budget_text, location, category,
          matched_skills_json, pain_points_json, buyer_signals_json, contacts_json, audit_json,
          pitch_draft, ai_enhanced, ai_reason, published_at, discovered_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          lead.id,
          lead.fingerprint,
          lead.sourceId,
          lead.sourceName,
          lead.customerType,
          lead.title,
          lead.summary,
          lead.description,
          lead.url,
          lead.score,
          lead.tier,
          lead.status,
          lead.notes,
          lead.budgetText ?? null,
          lead.location ?? null,
          lead.category ?? null,
          JSON.stringify(lead.matchedSkills),
          JSON.stringify(lead.painPoints),
          JSON.stringify(lead.buyerSignals),
          JSON.stringify(lead.contacts),
          lead.audit ? JSON.stringify(lead.audit) : null,
          lead.pitchDraft,
          lead.aiEnhanced ? 1 : 0,
          lead.aiReason ?? null,
          lead.publishedAt,
          lead.discoveredAt || now,
          now
        ]
      );
      this.save();
      return { lead, isNew: true };
    }

    // Preserve user's CRM status, notes, and earlier AI enhancement if newer run is plain
    const merged: CustomerLead = {
      ...lead,
      id: existing.id,
      status: existing.status,
      notes: existing.notes,
      pitchDraft: existing.aiEnhanced && !lead.aiEnhanced ? existing.pitchDraft : lead.pitchDraft,
      aiEnhanced: existing.aiEnhanced || lead.aiEnhanced,
      aiReason: lead.aiReason ?? existing.aiReason,
      discoveredAt: existing.discoveredAt,
      updatedAt: now
    };

    this.db.run(
      `UPDATE leads SET
        source_name = ?, title = ?, summary = ?, description = ?, url = ?,
        score = ?, tier = ?, budget_text = ?, location = ?, category = ?,
        matched_skills_json = ?, pain_points_json = ?, buyer_signals_json = ?,
        contacts_json = ?, audit_json = ?, pitch_draft = ?, ai_enhanced = ?,
        ai_reason = ?, updated_at = ?
      WHERE id = ?`,
      [
        merged.sourceName,
        merged.title,
        merged.summary,
        merged.description,
        merged.url,
        merged.score,
        merged.tier,
        merged.budgetText ?? null,
        merged.location ?? null,
        merged.category ?? null,
        JSON.stringify(merged.matchedSkills),
        JSON.stringify(merged.painPoints),
        JSON.stringify(merged.buyerSignals),
        JSON.stringify(merged.contacts),
        merged.audit ? JSON.stringify(merged.audit) : null,
        merged.pitchDraft,
        merged.aiEnhanced ? 1 : 0,
        merged.aiReason ?? null,
        now,
        merged.id
      ]
    );
    this.save();
    return { lead: merged, isNew: false };
  }

  updateLeadCrm(
    id: string,
    patch: { status?: LeadStatus; notes?: string; pitchDraft?: string }
  ): CustomerLead | null {
    const existing = this.getLead(id);
    if (!existing) return null;

    const status = patch.status ?? existing.status;
    const notes = patch.notes ?? existing.notes;
    const pitchDraft = patch.pitchDraft ?? existing.pitchDraft;
    const updatedAt = new Date().toISOString();

    this.db.run(
      'UPDATE leads SET status = ?, notes = ?, pitch_draft = ?, updated_at = ? WHERE id = ?',
      [status, notes, pitchDraft, updatedAt, id]
    );
    this.save();
    return this.getLead(id);
  }

  deleteLead(id: string): boolean {
    const existing = this.getLead(id);
    if (!existing) return false;
    this.db.run('DELETE FROM leads WHERE id = ?', [id]);
    this.save();
    return true;
  }

  clearLeads(scope: 'all' | 'last_scan' | 'dismissed' = 'all'): number {
    if (scope === 'dismissed') {
      const count = Number(
        this.queryAll("SELECT COUNT(*) as c FROM leads WHERE status = 'dismissed'")[0]?.c ?? 0
      );
      this.db.run("DELETE FROM leads WHERE status = 'dismissed'");
      this.save();
      return count;
    }

    if (scope === 'last_scan') {
      const lastRun = this.listScanRuns(1)[0];
      if (!lastRun) {
        return 0;
      }
      const count = Number(
        this.queryAll('SELECT COUNT(*) as c FROM leads WHERE discovered_at >= ?', [lastRun.startedAt])[0]
          ?.c ?? 0
      );
      this.db.run('DELETE FROM leads WHERE discovered_at >= ?', [lastRun.startedAt]);
      this.db.run('DELETE FROM scan_runs WHERE run_id = ?', [lastRun.runId]);
      this.save();
      return count;
    }

    const count = Number(this.queryAll('SELECT COUNT(*) as c FROM leads')[0]?.c ?? 0);
    this.db.run('DELETE FROM leads');
    this.db.run('DELETE FROM scan_runs');
    this.save();
    return count;
  }

  listLeads(filters: LeadQueryFilters = {}): CustomerLead[] {
    const clauses: string[] = [];
    const params: Array<string | number | null> = [];

    if (filters.status && filters.status !== 'all') {
      clauses.push('status = ?');
      params.push(filters.status);
    }
    if (filters.tier && filters.tier !== 'all') {
      clauses.push('tier = ?');
      params.push(filters.tier);
    }
    if (filters.customerType && filters.customerType !== 'all') {
      clauses.push('customer_type = ?');
      params.push(filters.customerType);
    }
    if (filters.sourceId && filters.sourceId !== 'all') {
      clauses.push('source_id = ?');
      params.push(filters.sourceId);
    }
    if (typeof filters.minScore === 'number' && !Number.isNaN(filters.minScore)) {
      clauses.push('score >= ?');
      params.push(filters.minScore);
    }
    if (filters.search && filters.search.trim()) {
      const like = `%${filters.search.trim().toLowerCase()}%`;
      clauses.push(
        '(LOWER(title) LIKE ? OR LOWER(summary) LIKE ? OR LOWER(description) LIKE ? OR LOWER(pain_points_json) LIKE ? OR LOWER(location) LIKE ?)'
      );
      params.push(like, like, like, like, like);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const limit = filters.limit ?? 200;
    const offset = filters.offset ?? 0;

    const sql = `SELECT * FROM leads ${where} ORDER BY score DESC, discovered_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    return this.queryAll(sql, params).map(rowToLead);
  }

  getStats(): LeadStats {
    const leads = this.listLeads({ limit: 5000 });
    const byStatus: Record<LeadStatus, number> = {
      new: 0,
      saved: 0,
      contacted: 0,
      replied: 0,
      won: 0,
      dismissed: 0
    };
    const byCustomerType: Record<CustomerType, number> = {
      'smb-business': 0,
      'founder-buyer': 0,
      'paid-bounty': 0,
      'product-audit': 0
    };
    const bySource: Record<string, number> = {};

    let hot = 0;
    let warm = 0;
    let cold = 0;

    for (const lead of leads) {
      if (lead.tier === 'hot') hot++;
      else if (lead.tier === 'warm') warm++;
      else cold++;

      byStatus[lead.status] = (byStatus[lead.status] ?? 0) + 1;
      byCustomerType[lead.customerType] = (byCustomerType[lead.customerType] ?? 0) + 1;
      bySource[lead.sourceId] = (bySource[lead.sourceId] ?? 0) + 1;
    }

    return {
      total: leads.length,
      hot,
      warm,
      cold,
      byStatus,
      byCustomerType,
      bySource
    };
  }

  recordScanRun(summary: ScanRunSummary): void {
    this.db.run(
      `INSERT OR REPLACE INTO scan_runs (
        run_id, started_at, finished_at,
        total_fetched, total_qualified, total_rejected,
        new_leads, updated_leads, notified_count, sources_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        summary.runId,
        summary.startedAt,
        summary.finishedAt,
        summary.totalFetched,
        summary.totalQualified,
        summary.totalRejected,
        summary.newLeads,
        summary.updatedLeads,
        summary.notifiedCount,
        JSON.stringify(summary.sources)
      ]
    );
    this.save();
  }

  listScanRuns(limit = 20): ScanRunRecord[] {
    const rows = this.queryAll(
      'SELECT run_id, started_at, finished_at, total_fetched, total_qualified, total_rejected, new_leads, updated_leads, notified_count FROM scan_runs ORDER BY started_at DESC LIMIT ?',
      [limit]
    );
    return rows.map((r) => ({
      runId: String(r.run_id),
      startedAt: String(r.started_at),
      finishedAt: String(r.finished_at),
      totalFetched: Number(r.total_fetched),
      totalQualified: Number(r.total_qualified),
      totalRejected: Number(r.total_rejected),
      newLeads: Number(r.new_leads),
      updatedLeads: Number(r.updated_leads),
      notifiedCount: Number(r.notified_count)
    }));
  }
}
