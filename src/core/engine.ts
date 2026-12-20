import crypto from 'node:crypto';
import type {
  ContactInfo,
  CustomerLead,
  PeepersConfig,
  RawCandidate,
  ScanEvent,
  ScanRunSummary,
  SourceRunMetrics
} from '../types.js';
import { auditWebsite } from './auditor.js';
import { enrichLeadWithAi } from './ai-enricher.js';
import { buildCandidateFingerprint } from './dedupe.js';
import { qualifyCandidate } from './qualifier.js';
import { dispatchNotifications } from '../notifiers/index.js';
import { createDefaultSourceRegistry, type SourceRegistry } from '../sources/registry.js';
import type { LeadStore } from '../storage/types.js';

export interface RunScanOptions {
  reserveExa?: () => Promise<boolean>;
  config: PeepersConfig;
  db: LeadStore;
  registry?: SourceRegistry;
  onlySources?: string[];
  notify?: boolean;
  logger?: (message: string) => void;
  onEvent?: (event: ScanEvent) => void;
  signal?: AbortSignal;
}

function mergeContacts(candidate: RawCandidate): ContactInfo {
  const auditContacts = candidate.audit?.contacts;
  const sourceContacts = candidate.contacts;
  return {
    area: sourceContacts?.area,
    email: sourceContacts?.email ?? auditContacts?.email,
    phone: sourceContacts?.phone ?? auditContacts?.phone,
    website: sourceContacts?.website ?? auditContacts?.website ?? candidate.websiteUrl,
    contactPage: sourceContacts?.contactPage ?? auditContacts?.contactPage,
    authorHandle: sourceContacts?.authorHandle ?? (candidate.author ? candidate.author : undefined),
    location: sourceContacts?.location ?? candidate.location,
    socialLinks: Array.from(
      new Set([...(sourceContacts?.socialLinks ?? []), ...(auditContacts?.socialLinks ?? [])])
    ).slice(0, 6)
  };
}

export function selectScanSources(registry: SourceRegistry, config: PeepersConfig, only?: string[]) {
  const selected = registry.list().filter(plugin => only?.length ? only.includes(plugin.id) : plugin.isEnabled(config));
  // An area search can only include providers that verify each location.
  return selected.some(p => p.id === 'local-business')
    ? selected.filter(p => p.id === 'local-business') : selected;
}

export async function runCustomerScan(options: RunScanOptions): Promise<ScanRunSummary> {
  const { config, db } = options;
  const registry = options.registry ?? createDefaultSourceRegistry();
  const logger = options.logger ?? (() => undefined);
  const startedAt = new Date().toISOString();
  const runId = `run_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const selectedPlugins = selectScanSources(registry, config, options.onlySources);

  const emit = options.onEvent ?? (() => undefined);

  const sourceMetrics: SourceRunMetrics[] = [];
  const allSavedLeads: CustomerLead[] = [];
  const brandNewLeads: CustomerLead[] = [];

  let totalFetched = 0;
  let totalQualified = 0;
  let totalRejected = 0;
  let newLeadsCount = 0;
  let updatedLeadsCount = 0;

  emit({
    type: 'scan_start',
    runId,
    sources: selectedPlugins.map((p) => ({ id: p.id, name: p.name }))
  });

  for (let i = 0; i < selectedPlugins.length; i++) {
    if (options.signal?.aborted) break;
    const plugin = selectedPlugins[i];
    const srcStart = Date.now();
    const metrics: SourceRunMetrics = {
      sourceId: plugin.id,
      sourceName: plugin.name,
      fetched: 0,
      qualified: 0,
      rejected: 0,
      newLeads: 0,
      updatedLeads: 0,
      durationMs: 0
    };

    emit({
      type: 'source_start',
      sourceId: plugin.id,
      sourceName: plugin.name,
      index: i,
      total: selectedPlugins.length
    });

    const sourceLogger = (msg: string) => {
      logger(msg);
      const cleaned = msg.replace(/^\[[^\]]+\]\s*/, '');
      emit({ type: 'source_log', sourceId: plugin.id, message: cleaned });
    };

    try {
      const candidates = await plugin.collect({ config, logger: sourceLogger, signal: options.signal, reserveExa: options.reserveExa });
      metrics.fetched = candidates.length;
      totalFetched += candidates.length;

      for (const candidate of candidates) {
        if (options.signal?.aborted) break;
        if (candidate.contacts?.area) candidate.contacts.area.runId = runId;
        const qualification = qualifyCandidate(candidate, config.profile);
        if (!qualification.accepted) {
          metrics.rejected++;
          totalRejected++;
          emit({
            type: 'lead_rejected',
            sourceId: plugin.id,
            title: candidate.title,
            reviewUrl: candidate.audit?.reachable === false ? candidate.websiteUrl : undefined,
            indexedTitle: candidate.indexedTitle,
            reason: qualification.rejectionReason ?? 'Filtered out'
          });
          continue;
        }

        const fingerprint = buildCandidateFingerprint(candidate);
        const now = new Date().toISOString();
        const lead: CustomerLead = {
          id: fingerprint,
          fingerprint,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          customerType: candidate.customerType,
          title: candidate.title,
          summary: qualification.summary,
          description: candidate.description,
          url: candidate.url,
          score: qualification.score,
          tier: qualification.tier,
          status: 'new',
          notes: '',
          budgetText: qualification.budgetText,
          location: candidate.location,
          category: candidate.category,
          matchedSkills: qualification.matchedSkills,
          painPoints: qualification.painPoints,
          buyerSignals: qualification.buyerSignals,
          contacts: mergeContacts(candidate),
          audit: candidate.audit,
          pitchDraft: qualification.pitchDraft,
          aiEnhanced: false,
          publishedAt: candidate.publishedAt,
          discoveredAt: now,
          updatedAt: now
        };

        const { lead: persisted, isNew } = await db.upsertLead(lead);
        metrics.qualified++;
        totalQualified++;

        if (isNew) {
          metrics.newLeads++;
          newLeadsCount++;
          brandNewLeads.push(persisted);
        } else {
          metrics.updatedLeads++;
          updatedLeadsCount++;
        }
        allSavedLeads.push(persisted);

        emit({
          type: 'lead_found',
          sourceId: plugin.id,
          isNew,
          lead: {
            id: persisted.id,
            title: persisted.title,
            score: persisted.score,
            tier: persisted.tier,
            customerType: persisted.customerType,
            sourceName: persisted.sourceName,
            summary: persisted.summary
          }
        });
      }
    } catch (err) {
      metrics.error = err instanceof Error ? err.message : String(err);
      logger(`[${plugin.id}] Failed: ${metrics.error}`);
    }

    metrics.durationMs = Date.now() - srcStart;
    sourceMetrics.push(metrics);
    emit({ type: 'source_done', metrics });
  }

  // Optional free AI enrichment (Ollama / Gemini / Groq) on top newly discovered leads
  if (config.ai.enabled && brandNewLeads.length > 0) {
    const toEnrich = [...brandNewLeads]
      .sort((a, b) => b.score - a.score)
      .slice(0, config.ai.maxLeadsPerRun);
    logger(`[ai] Enriching top ${toEnrich.length} new customer lead(s) via ${config.ai.provider}...`);
    for (const lead of toEnrich) {
      if (options.signal?.aborted) break;
      try {
        const enriched = await enrichLeadWithAi(lead, config.profile, config.ai);
        if (options.signal?.aborted) break;
        const { lead: saved } = await db.upsertLead(enriched, lead.pitchDraft);
        const idx = brandNewLeads.findIndex((l) => l.id === enriched.id);
        if (idx !== -1) brandNewLeads[idx] = saved;
        const allIdx = allSavedLeads.findIndex((l) => l.id === enriched.id);
        if (allIdx !== -1) allSavedLeads[allIdx] = saved;
      } catch (err) {
        logger(`[ai] Enrichment skipped for "${lead.title}": ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  const notifiedCount =
    !options.signal?.aborted && options.notify !== false
      ? await dispatchNotifications(brandNewLeads, config, logger)
      : 0;

  allSavedLeads.sort((a, b) => b.score - a.score);

  const summary: ScanRunSummary = {
    runId,
    startedAt,
    finishedAt: new Date().toISOString(),
    totalFetched,
    totalQualified,
    totalRejected,
    newLeads: newLeadsCount,
    updatedLeads: updatedLeadsCount,
    notifiedCount,
    sources: sourceMetrics,
    leads: allSavedLeads
  };

  await db.recordScanRun(summary);
  emit({ type: 'scan_done', summary });
  return summary;
}

export async function auditSingleWebsiteAsLead(
  rawUrl: string,
  config: PeepersConfig,
  db?: LeadStore,
  options?: { businessCategory?: string; saveToDb?: boolean; recheck?: CustomerLead }
): Promise<{
  audit: Awaited<ReturnType<typeof auditWebsite>>;
  qualification: ReturnType<typeof qualifyCandidate>;
  lead?: CustomerLead;
}> {
  const audit = await auditWebsite(rawUrl, {
    businessCategory: options?.businessCategory,
    timeoutMs: 12000
  });

  const hostname = (() => {
    try {
      return new URL(audit.finalUrl).hostname.replace(/^www\./, '');
    } catch {
      return rawUrl;
    }
  })();

  const cleanedTitle = audit.title?.replace(/^https?:\/\//i, '').replace(/\/$/, '').trim();
  const displayTitle =
    cleanedTitle && cleanedTitle.toLowerCase() !== hostname.toLowerCase()
      ? `${hostname} — ${audit.title!.slice(0, 60)}`
      : hostname;

  const candidate: RawCandidate = {
    sourceId: 'domain-audit',
    sourceName: 'Quick Website Audit',
    customerType: 'product-audit',
    title: displayTitle,
    description:
      audit.issues.length > 0
        ? audit.issues.map((i) => `${i.label}: ${i.detail}`).join(' ')
        : audit.error ?? 'No major homepage issues detected.',
    url: audit.finalUrl,
    websiteUrl: audit.finalUrl,
    category: options?.businessCategory,
    publishedAt: new Date().toISOString(),
    audit,
    contacts: audit.contacts,
    tags: ['quick-audit', ...audit.techStack]
  };

  const original = options?.recheck;
  if (original) {
    candidate.sourceId = original.sourceId;
    candidate.sourceName = original.sourceName;
    candidate.customerType = original.customerType;
    candidate.title = original.title;
    candidate.location = original.location;
    candidate.url = original.url;
    candidate.contacts = original.contacts;
  }
  const qualification = qualifyCandidate(candidate, config.profile);

  let lead: CustomerLead | undefined;
  if (qualification.accepted) {
    const fingerprint = original?.fingerprint ?? buildCandidateFingerprint(candidate);
    const now = new Date().toISOString();
    lead = {
      id: fingerprint,
      fingerprint,
      sourceId: candidate.sourceId,
      sourceName: candidate.sourceName,
      customerType: candidate.customerType,
      title: candidate.title,
      summary: qualification.summary,
      description: candidate.description,
      url: candidate.url,
      score: qualification.score,
      tier: qualification.tier,
      status: 'new',
      notes: '',
      budgetText: qualification.budgetText,
      location: candidate.location,
      category: candidate.category,
      matchedSkills: qualification.matchedSkills,
      painPoints: qualification.painPoints,
      buyerSignals: qualification.buyerSignals,
      contacts: mergeContacts(candidate),
      audit,
      pitchDraft: qualification.pitchDraft,
      aiEnhanced: false,
      publishedAt: candidate.publishedAt,
      discoveredAt: now,
      updatedAt: now
    };
    if (db && options?.saveToDb !== false) {
      lead = (await db.upsertLead(lead)).lead;
    }
  }

  return { audit, qualification, lead };
}
