import type { CustomerLead, CustomerType, LeadStatus, LeadTier, ScanRunSummary } from '../types.js';

export interface LeadQueryFilters {
  areaRun?: string;
  status?: LeadStatus | 'all';
  statuses?: LeadStatus[];
  sort?: 'score' | 'newest';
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

export interface LeadStore {
  getLead(id: string): Promise<CustomerLead | null> | CustomerLead | null;
  upsertLead(
    lead: CustomerLead,
    originalPitch?: string
  ): Promise<{ lead: CustomerLead; isNew: boolean }> | { lead: CustomerLead; isNew: boolean };
  updateLeadCrm(
    id: string,
    patch: { status?: LeadStatus; notes?: string; pitchDraft?: string }
  ): Promise<CustomerLead | null> | CustomerLead | null;
  deleteLead(id: string): Promise<boolean> | boolean;
  clearLeads(scope?: 'all' | 'last_scan' | 'dismissed'): Promise<number> | number;
  listLeads(filters?: LeadQueryFilters): Promise<CustomerLead[]> | CustomerLead[];
  getStats(): Promise<LeadStats> | LeadStats;
  recordScanRun(summary: ScanRunSummary): Promise<void> | void;
  listScanRuns(limit?: number): Promise<ScanRunRecord[]> | ScanRunRecord[];
}

export function matchesLeadSearch(lead: CustomerLead, term: string): boolean {
  const fields = [
    lead.title, lead.summary, lead.description, lead.location, lead.notes,
    lead.contacts.email, lead.contacts.phone, lead.contacts.website, lead.url,
    ...lead.matchedSkills, ...lead.painPoints
  ];
  return fields.some((field) => field?.toLowerCase().includes(term));
}

type StatFields = Pick<CustomerLead, 'tier' | 'status' | 'customerType' | 'sourceId'>;

export function computeLeadStats(leads: StatFields[]): LeadStats {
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
