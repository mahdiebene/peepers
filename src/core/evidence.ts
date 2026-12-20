import type { CustomerLead, WebsiteAudit } from '../types.js';

export function isVerifiedPage(audit: WebsiteAudit) {
  return audit.reachable && audit.httpStatus === 200 &&
    !/^(just a moment|access denied|attention required|forbidden|security check|verify (?:that )?you|robot check|page not found|404\b|error\s*403|service unavailable|request blocked|checking your browser)/i.test(audit.title?.trim() ?? '') &&
    !audit.issues?.some(i => i.code === 'http_error' || i.code === 'site_unreachable');
}

// Quarantine scores derived from error pages on read. Keep CRM data and original
// drafts intact in storage so users can recover edits.
export function reviewEvidence(lead: CustomerLead): CustomerLead {
  const audit = lead.audit;
  if (!audit || isVerifiedPage(audit)) return lead;
  const message = audit.error || (audit.httpStatus && audit.httpStatus !== 200
    ? 'The scanner received HTTP ' + audit.httpStatus + '. No website score.'
    : 'The scanner could not verify the page. No website score.');
  return {
    ...lead, score: 0, tier: 'cold', summary: message, description: message,
    pitchDraft: '', aiEnhanced: false, aiReason: undefined, matchedSkills: [], buyerSignals: [],
    painPoints: [], audit: { ...audit, reachable: false, issues: [], error: message }
  };
}

export function staleGeneratedPitch(audit: WebsiteAudit | null | undefined, pitch: string) {
  return Boolean(audit && !isVerifiedPage(audit) && (!pitch ||
    /^Hi [^\n]+ team,\s+I took a look at [^\n]+ and noticed the following\.\n- /i.test(pitch)));
}
