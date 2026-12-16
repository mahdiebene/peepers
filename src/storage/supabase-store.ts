import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  ContactInfo,
  CustomerLead,
  CustomerType,
  LeadStatus,
  LeadTier,
  PeepersConfig,
  ScanRunSummary,
  WebsiteAudit
} from '../types.js';
import {
  computeLeadStats,
  type LeadQueryFilters,
  type LeadStats,
  type LeadStore,
  type ScanRunRecord
} from './types.js';

interface LeadRow {
  user_id: string;
  id: string;
  fingerprint: string;
  source_id: string;
  source_name: string;
  customer_type: string;
  title: string;
  summary: string;
  description: string;
  url: string;
  score: number;
  tier: string;
  status: string;
  notes: string;
  budget_text: string | null;
  location: string | null;
  category: string | null;
  matched_skills: string[] | null;
  pain_points: string[] | null;
  buyer_signals: string[] | null;
  contacts: ContactInfo | null;
  audit: WebsiteAudit | null;
  pitch_draft: string;
  ai_enhanced: boolean;
  ai_reason: string | null;
  published_at: string;
  discovered_at: string;
  updated_at: string;
}

function rowToLead(row: LeadRow): CustomerLead {
  return {
    id: row.id,
    fingerprint: row.fingerprint,
    sourceId: row.source_id,
    sourceName: row.source_name,
    customerType: row.customer_type as CustomerType,
    title: row.title,
    summary: row.summary,
    description: row.description,
    url: row.url,
    score: Number(row.score),
    tier: row.tier as LeadTier,
    status: row.status as LeadStatus,
    notes: row.notes ?? '',
    budgetText: row.budget_text ?? undefined,
    location: row.location ?? undefined,
    category: row.category ?? undefined,
    matchedSkills: Array.isArray(row.matched_skills) ? row.matched_skills : [],
    painPoints: Array.isArray(row.pain_points) ? row.pain_points : [],
    buyerSignals: Array.isArray(row.buyer_signals) ? row.buyer_signals : [],
    contacts: row.contacts ?? { socialLinks: [] },
    audit: row.audit ?? undefined,
    pitchDraft: row.pitch_draft ?? '',
    aiEnhanced: Boolean(row.ai_enhanced),
    aiReason: row.ai_reason ?? undefined,
    publishedAt: row.published_at,
    discoveredAt: row.discovered_at,
    updatedAt: row.updated_at
  };
}

function safeTimestamp(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? fallback : new Date(parsed).toISOString();
}

export class SupabaseLeadStore implements LeadStore {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async loadUserConfig(): Promise<{ config: PeepersConfig; configured: boolean } | null> {
    const { data, error } = await this.client
      .from('user_configs')
      .select('config, configured')
      .eq('user_id', this.userId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load workspace profile: ${error.message}`);
    }
    if (!data || !data.config) return null;
    return {
      config: data.config as PeepersConfig,
      configured: Boolean(data.configured)
    };
  }

  async saveUserConfig(config: PeepersConfig): Promise<void> {
    const now = new Date().toISOString();
    const { error } = await this.client.from('user_configs').upsert(
      {
        user_id: this.userId,
        config,
        configured: true,
        updated_at: now
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      throw new Error(`Failed to save workspace profile: ${error.message}`);
    }
  }

  async getExaUsageToday(): Promise<number> {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await this.client
      .from('exa_usage')
      .select('scans_used')
      .eq('user_id', this.userId)
      .eq('usage_date', today)
      .maybeSingle();

    if (error) return 0;
    return Number(data?.scans_used ?? 0);
  }

  async incrementExaUsageToday(): Promise<number> {
    const today = new Date().toISOString().slice(0, 10);
    const current = await this.getExaUsageToday();
    const next = current + 1;
    const { error } = await this.client.from('exa_usage').upsert(
      {
        user_id: this.userId,
        usage_date: today,
        scans_used: next,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'user_id,usage_date' }
    );
    if (error) {
      throw new Error(`Failed to update Exa usage: ${error.message}`);
    }
    return next;
  }

  async getLead(id: string): Promise<CustomerLead | null> {
    const { data, error } = await this.client
      .from('leads')
      .select('*')
      .eq('user_id', this.userId)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch lead: ${error.message}`);
    }
    return data ? rowToLead(data as LeadRow) : null;
  }

  async upsertLead(lead: CustomerLead): Promise<{ lead: CustomerLead; isNew: boolean }> {
    const now = new Date().toISOString();
    const { data: existingRow, error: lookupError } = await this.client
      .from('leads')
      .select('*')
      .eq('user_id', this.userId)
      .eq('fingerprint', lead.fingerprint)
      .maybeSingle();

    if (lookupError) {
      throw new Error(`Failed to look up lead: ${lookupError.message}`);
    }

    if (!existingRow) {
      const insertRow: LeadRow = {
        user_id: this.userId,
        id: lead.id,
        fingerprint: lead.fingerprint,
        source_id: lead.sourceId,
        source_name: lead.sourceName,
        customer_type: lead.customerType,
        title: lead.title,
        summary: lead.summary,
        description: lead.description,
        url: lead.url,
        score: Math.max(0, Math.min(100, Math.round(lead.score))),
        tier: lead.tier,
        status: lead.status,
        notes: lead.notes ?? '',
        budget_text: lead.budgetText ?? null,
        location: lead.location ?? null,
        category: lead.category ?? null,
        matched_skills: lead.matchedSkills,
        pain_points: lead.painPoints,
        buyer_signals: lead.buyerSignals,
        contacts: lead.contacts,
        audit: lead.audit ?? null,
        pitch_draft: lead.pitchDraft,
        ai_enhanced: Boolean(lead.aiEnhanced),
        ai_reason: lead.aiReason ?? null,
        published_at: safeTimestamp(lead.publishedAt, now),
        discovered_at: safeTimestamp(lead.discoveredAt, now),
        updated_at: now
      };

      const { error: insertError } = await this.client.from('leads').insert(insertRow);
      if (insertError) {
        throw new Error(`Failed to insert lead: ${insertError.message}`);
      }
      return { lead: rowToLead(insertRow), isNew: true };
    }

    const existing = rowToLead(existingRow as LeadRow);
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

    const { error: updateError } = await this.client
      .from('leads')
      .update({
        source_name: merged.sourceName,
        title: merged.title,
        summary: merged.summary,
        description: merged.description,
        url: merged.url,
        score: Math.max(0, Math.min(100, Math.round(merged.score))),
        tier: merged.tier,
        budget_text: merged.budgetText ?? null,
        location: merged.location ?? null,
        category: merged.category ?? null,
        matched_skills: merged.matchedSkills,
        pain_points: merged.painPoints,
        buyer_signals: merged.buyerSignals,
        contacts: merged.contacts,
        audit: merged.audit ?? null,
        pitch_draft: merged.pitchDraft,
        ai_enhanced: merged.aiEnhanced,
        ai_reason: merged.aiReason ?? null,
        updated_at: now
      })
      .eq('user_id', this.userId)
      .eq('id', merged.id);

    if (updateError) {
      throw new Error(`Failed to update lead: ${updateError.message}`);
    }
    return { lead: merged, isNew: false };
  }

  async updateLeadCrm(
    id: string,
    patch: { status?: LeadStatus; notes?: string; pitchDraft?: string }
  ): Promise<CustomerLead | null> {
    const existing = await this.getLead(id);
    if (!existing) return null;

    const updatedAt = new Date().toISOString();
    const { data, error } = await this.client
      .from('leads')
      .update({
        status: patch.status ?? existing.status,
        notes: patch.notes ?? existing.notes,
        pitch_draft: patch.pitchDraft ?? existing.pitchDraft,
        updated_at: updatedAt
      })
      .eq('user_id', this.userId)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update lead CRM state: ${error.message}`);
    }
    return data ? rowToLead(data as LeadRow) : null;
  }

  async deleteLead(id: string): Promise<boolean> {
    const { data, error } = await this.client
      .from('leads')
      .delete()
      .eq('user_id', this.userId)
      .eq('id', id)
      .select('id');

    if (error) {
      throw new Error(`Failed to delete lead: ${error.message}`);
    }
    return Array.isArray(data) && data.length > 0;
  }

  async clearLeads(scope: 'all' | 'last_scan' | 'dismissed' = 'all'): Promise<number> {
    if (scope === 'dismissed') {
      const { data, error } = await this.client
        .from('leads')
        .delete()
        .eq('user_id', this.userId)
        .eq('status', 'dismissed')
        .select('id');
      if (error) throw new Error(`Failed to clear dismissed leads: ${error.message}`);
      return data?.length ?? 0;
    }

    if (scope === 'last_scan') {
      const runs = await this.listScanRuns(1);
      const lastRun = runs[0];
      if (!lastRun) return 0;
      const { data, error } = await this.client
        .from('leads')
        .delete()
        .eq('user_id', this.userId)
        .gte('discovered_at', lastRun.startedAt)
        .select('id');
      if (error) throw new Error(`Failed to clear last scan leads: ${error.message}`);
      await this.client
        .from('scan_runs')
        .delete()
        .eq('user_id', this.userId)
        .eq('run_id', lastRun.runId);
      return data?.length ?? 0;
    }

    const { data, error } = await this.client
      .from('leads')
      .delete()
      .eq('user_id', this.userId)
      .select('id');
    if (error) throw new Error(`Failed to clear leads: ${error.message}`);
    await this.client.from('scan_runs').delete().eq('user_id', this.userId);
    return data?.length ?? 0;
  }

  async listLeads(filters: LeadQueryFilters = {}): Promise<CustomerLead[]> {
    let query = this.client
      .from('leads')
      .select('*')
      .eq('user_id', this.userId)
      .order('score', { ascending: false })
      .order('discovered_at', { ascending: false });

    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    if (filters.tier && filters.tier !== 'all') {
      query = query.eq('tier', filters.tier);
    }
    if (filters.customerType && filters.customerType !== 'all') {
      query = query.eq('customer_type', filters.customerType);
    }
    if (filters.sourceId && filters.sourceId !== 'all') {
      query = query.eq('source_id', filters.sourceId);
    }
    if (typeof filters.minScore === 'number' && !Number.isNaN(filters.minScore)) {
      query = query.gte('score', filters.minScore);
    }

    const hasSearch = Boolean(filters.search && filters.search.trim());
    const limit = filters.limit ?? 200;
    const offset = filters.offset ?? 0;

    if (!hasSearch) {
      query = query.range(offset, offset + limit - 1);
    } else {
      query = query.limit(1000);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to list leads: ${error.message}`);
    }

    let leads = ((data ?? []) as LeadRow[]).map(rowToLead);
    if (hasSearch) {
      const needle = filters.search!.trim().toLowerCase();
      leads = leads
        .filter((lead) => {
          const hay = [
            lead.title,
            lead.summary,
            lead.description,
            lead.location ?? '',
            ...lead.painPoints
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(needle);
        })
        .slice(offset, offset + limit);
    }
    return leads;
  }

  async getStats(): Promise<LeadStats> {
    const leads = await this.listLeads({ limit: 2000 });
    return computeLeadStats(leads);
  }

  async recordScanRun(summary: ScanRunSummary): Promise<void> {
    const { error } = await this.client.from('scan_runs').upsert(
      {
        user_id: this.userId,
        run_id: summary.runId,
        started_at: summary.startedAt,
        finished_at: summary.finishedAt,
        total_fetched: summary.totalFetched,
        total_qualified: summary.totalQualified,
        total_rejected: summary.totalRejected,
        new_leads: summary.newLeads,
        updated_leads: summary.updatedLeads,
        notified_count: summary.notifiedCount,
        sources: summary.sources
      },
      { onConflict: 'user_id,run_id' }
    );
    if (error) {
      throw new Error(`Failed to record scan run: ${error.message}`);
    }
  }

  async listScanRuns(limit = 20): Promise<ScanRunRecord[]> {
    const { data, error } = await this.client
      .from('scan_runs')
      .select(
        'run_id, started_at, finished_at, total_fetched, total_qualified, total_rejected, new_leads, updated_leads, notified_count'
      )
      .eq('user_id', this.userId)
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to list scan runs: ${error.message}`);
    }
    return (data ?? []).map((r) => ({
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
