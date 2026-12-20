import fs from 'node:fs';
import path from 'node:path';
import type { LeadSourceContext, LeadSourcePlugin, RawCandidate } from '../types.js';
import { auditWebsite } from '../core/auditor.js';
import { mapWithConcurrency, normalizeUrl } from '../utils/http.js';

function loadDomainsList(domains: string[], domainsFile?: string): string[] {
  const combined = [...domains];
  if (domainsFile) {
    const resolved = path.resolve(process.cwd(), domainsFile);
    if (fs.existsSync(resolved)) {
      const lines = fs
        .readFileSync(resolved, 'utf8')
        .split(/\r?\n/)
        .map((line) => line.split(',')[0]?.trim() ?? '')
        .filter((line) => line && !line.startsWith('#') && line.toLowerCase() !== 'domain' && line.toLowerCase() !== 'url');
      combined.push(...lines);
    }
  }
  return Array.from(new Set(combined.map((d) => normalizeUrl(d)).filter((u): u is string => Boolean(u))));
}

export const domainAuditSource: LeadSourcePlugin = {
  id: 'domain-audit',
  name: 'Target Domain Auditor',
  description:
    'Audits a developer-supplied list of prospect websites/domains to pinpoint technical gaps, contacts, and pitch angles.',
  isEnabled(config) {
    const cfg = config.sources.domainAudit;
    return cfg.enabled && (cfg.domains.length > 0 || Boolean(cfg.domainsFile));
  },
  async collect(context: LeadSourceContext): Promise<RawCandidate[]> {
    const cfg = context.config.sources.domainAudit;
    const urls = loadDomainsList(cfg.domains, cfg.domainsFile);
    if (urls.length === 0) return [];

    context.logger(`[domain-audit] Auditing ${urls.length} target website(s)...`);

    const results = await mapWithConcurrency(urls, 4, async (url): Promise<RawCandidate> => {
      const audit = await auditWebsite(url, { timeoutMs: 12000, signal: context.signal });
      const hostname = new URL(url).hostname.replace(/^www\./, '');
      const cleanedTitle = audit.title?.replace(/^https?:\/\//i, '').replace(/\/$/, '').trim();
      const displayTitle =
        cleanedTitle && cleanedTitle.toLowerCase() !== hostname.toLowerCase()
          ? `${hostname} — ${audit.title!.slice(0, 60)}`
          : hostname;
      const issueSummary =
        audit.issues.length > 0
          ? `Detected issues: ${audit.issues.map((i) => i.label).join('; ')}.`
          : audit.error ?? 'No obvious homepage issues detected.';

      return {
        sourceId: 'domain-audit',
        sourceName: 'Target Domain Auditor',
        customerType: 'product-audit',
        title: displayTitle,
        description: `${issueSummary}${audit.techStack.length > 0 ? ` Stack: ${audit.techStack.join(', ')}.` : ''}`,
        url: audit.finalUrl || url,
        websiteUrl: audit.finalUrl || url,
        publishedAt: new Date().toISOString(),
        audit,
        contacts: audit.contacts,
        tags: ['domain-audit', ...audit.techStack]
      };
    });

    return results;
  }
};
