import { isVerifiedPage } from './evidence.js';
import type {
  AuditCategory,
  DeveloperProfileConfig,
  LeadTier,
  QualificationResult,
  RawCandidate
} from '../types.js';

/**
 * STRICT CUSTOMER-ONLY FILTERING RULES
 * Peepers intentionally rejects W2 employment listings, recruiters,
 * and other developers advertising their own services ([For Hire]).
 */
const SELF_PROMO_PATTERNS: RegExp[] = [
  /\[for\s*hire\]/i,
  /\[offering\]/i,
  /\[available\]/i,
  /\bfor\s*hire\b\s*[:\-|]/i,
  /\bhire\s+me\b/i,
  /\bi['’]?m\s+a\s+(?:freelance\s+)?(?:developer|designer|engineer|coder|consultant)\s+(?:looking\s+for|available)/i,
  /\bavailable\s+for\s+(?:freelance|contract|new\s+projects|clients)\b/i,
  /\bmy\s+portfolio\b.*\bdm\s+me\b/i,
  /\boffering\s+(?:web|app|shopify|seo|automation)\s+(?:development|design|services)\b/i
];

const W2_JOB_PATTERNS: RegExp[] = [
  /\bwho\s+is\s+hiring\b/i,
  /\bwho\s+wants\s+to\s+be\s+hired\b/i,
  /\bfull[\s-]time\s+(?:role|position|employee|job|opportunity)\b/i,
  /\bw-?2\s+(?:only|employee|position|role)\b/i,
  /\b401\s*\(?k\)?\b/i,
  /\bhealth\s+(?:and\s+dental\s+)?insurance\b/i,
  /\bpaid\s+time\s+off\b/i,
  /\bsalary\s+range\b/i,
  /\bbase\s+salary\b/i,
  /\bapply\s+(?:here|now)\s*[:\-]?\s*https?:\/\/(?:boards\.greenhouse\.io|jobs\.lever\.co|jobs\.ashbyhq\.com|myworkdayjobs\.com)/i,
  /\b(?:senior|staff|principal|junior)\s+(?:software|frontend|backend|full[\s-]?stack)\s+engineer\s*[-–|]\s*(?:remote|onsite|hybrid)\b/i,
  /\bwe\s+are\s+hiring\s+a\s+(?:full[\s-]?time|senior|staff|lead)\b/i,
  /\bequal\s+opportunity\s+employer\b/i
];

const BUYER_INTENT_SIGNALS: Array<{
  pattern: RegExp;
  label: string;
  weight: number;
  contextOnly?: boolean;
}> = [
  { pattern: /\[hiring\]/i, label: 'Explicit [Hiring] buyer tag', weight: 22 },
  {
    pattern: /\b(?:looking\s+for|need|seeking|want\s+to\s+hire)\s+(?:a\s+|an\s+|someone\s+to\s+)?(?:[\w./+-]+\s+){0,3}(?:developer|dev|freelancer|agency|contractor|consultant|designer|expert|specialist|builder|team)\b/i,
    label: 'Actively looking for a developer/agency',
    weight: 26
  },
  {
    pattern: /\b(?:agency|freelancer|developer|contractor)\s+(?:required|needed|wanted)\b/i,
    label: 'Requesting a developer or agency',
    weight: 24
  },
  {
    pattern: /\b(?:need|looking\s+for)\s+someone\s+to\s+(?:build|create|fix|redesign|automate|develop|make|integrate|audit)\b/i,
    label: 'Requesting someone to build/fix a project',
    weight: 25
  },
  {
    pattern: /\b(?:needs?|looking\s+to|wants?\s+to|seeking\s+help)\s+(?:a\s+|an\s+|to\s+|with\s+)?(?:build|redesign|rebuild|migrate|fix|automate|integrate|develop|launch|create)\s+(?:a\s+|an\s+|our\s+|my\s+|their\s+)?(?:custom\s+)?(?:website|web\s*app|store|shopify|app|mvp|portal|dashboard|chatbot|workflow|site)\b/i,
    label: 'Active project build or technical fix need',
    weight: 24
  },
  {
    pattern: /\b(?:willing\s+to\s+pay|paid\s+(?:gig|project|task|work|opportunity)|budget\s*(?:is|of|:|\$)|bounty)\b/i,
    label: 'Explicit willingness to pay / budget mentioned',
    weight: 24
  },
  {
    pattern: /\b(?:how\s+much\s+(?:would\s+it\s+cost|to\s+build)|quote|estimate|proposal|rfp)\b/i,
    label: 'Asking for project pricing or proposal',
    weight: 18
  },
  {
    pattern: /\b(?:my\s+(?:business|company|startup|website|store|shopify|app|saas|client)|our\s+(?:website|store|app|business|startup|team))\b/i,
    label: 'Business/founder ownership context',
    contextOnly: true,
    weight: 12
  },
  {
    pattern: /\b(?:freelance|contractor|contract\s+work|short[\s-]term\s+project|one[\s-]off\s+project|fixed[\s-]price|mvp)\b/i,
    label: 'Freelance / project-based scope',
    contextOnly: true,
    weight: 14
  },
  {
    pattern: /\b(?:asap|urgent|this\s+week|launch(?:ing)?\s+soon|stuck\s+on|broken|not\s+working|need\s+help\s+fixing)\b/i,
    label: 'Urgency or active technical bottleneck',
    contextOnly: true,
    weight: 10
  }
];

const BUDGET_AMOUNT = '(?:\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?\\s*[kK]|\\d{2,6})';
const BUDGET_REGEX = new RegExp(
  `(?:(?:\\$|€|£|USD\\s*)\\s?${BUDGET_AMOUNT}(?:\\s*(?:[-–]|\\bto\\b)\\s*(?:\\$|€|£)?\\s?${BUDGET_AMOUNT})?(?:\\s*\\/\\s*(?:hr|hour|mo|month|project))?|\\b\\d+(?:\\.\\d+)?\\s*[kK]\\s*(?:budget|usd)\\b)`,
  'i'
);

export function extractBudget(text: string): string | undefined {
  const match = text.match(BUDGET_REGEX);
  return match ? match[0].trim() : undefined;
}

export function detectNonCustomerReason(candidate: RawCandidate, excludeKeywords: string[]): string | undefined {
  const combined = `${candidate.title}\n${candidate.description}`;

  for (const excluded of excludeKeywords) {
    const clean = excluded.trim().toLowerCase();
    if (clean && combined.toLowerCase().includes(clean)) {
      return `Matched excluded keyword "${excluded}"`;
    }
  }

  // Only apply job/self-promo text filters to community/bounty posts (not direct business website audits)
  if (candidate.customerType === 'founder-buyer' || candidate.customerType === 'paid-bounty') {
    for (const pattern of SELF_PROMO_PATTERNS) {
      if (pattern.test(combined)) {
        return 'Rejected: developer self-promotion ([For Hire] / offering services), not a customer';
      }
    }
    for (const pattern of W2_JOB_PATTERNS) {
      if (pattern.test(combined)) {
        return 'Rejected: full-time W2 job posting / recruiter listing, not a freelance/service customer';
      }
    }
  }

  return undefined;
}

function tierForScore(score: number): LeadTier {
  if (score >= 75) return 'hot';
  if (score >= 50) return 'warm';
  return 'cold';
}

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function matchKeywords(text: string, items: string[]): string[] {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const item of items) {
    const clean = item.trim().toLowerCase();
    if (!clean) continue;
    if (lower.includes(clean)) {
      hits.push(item);
    }
  }
  return uniqueStrings(hits);
}

function mapCategoriesToSkills(categories: AuditCategory[], profile: DeveloperProfileConfig): string[] {
  const matched: string[] = [];
  const targetSet = new Set(profile.targetAuditCategories);
  for (const cat of categories) {
    if (targetSet.has(cat)) {
      if (cat === 'no-website' || cat === 'availability') matched.push('Website Build / Recovery');
      if (cat === 'mobile') matched.push('Mobile-Responsive UX');
      if (cat === 'performance') matched.push('Speed & Performance');
      if (cat === 'seo') matched.push('Technical SEO');
      if (cat === 'security') matched.push('HTTPS & Security Hardening');
      if (cat === 'tech-stack') matched.push('Modern Stack Upgrade');
      if (cat === 'automation' || cat === 'conversion') matched.push('Booking & Lead Automation');
      if (cat === 'ecommerce') matched.push('E-Commerce Storefront');
    }
  }
  return uniqueStrings([...matched, ...profile.skills.slice(0, 2)]);
}

function buildDeterministicPitch(
  candidate: RawCandidate,
  profile: DeveloperProfileConfig,
  painPoints: string[],
  matchedSkills: string[],
  budgetText?: string
): string {
  const sender = profile.name || 'a developer';
  const topProblems = painPoints.slice(0, 3);

  if (candidate.customerType === 'smb-business' || candidate.customerType === 'product-audit') {
    const businessName = candidate.title
      .split(/\s+[—–-]\s+/)[0]
      .replace(/\s*\([^)]*\)\s*$/, '')
      .trim();
    if (candidate.noWebsite) {
      return [
        `Hi ${businessName} team,`,
        '',
        `I came across ${businessName}${candidate.location ? ` in ${candidate.location}` : ''} and couldn't find a website on the listing. Is there a site you prefer customers to use?`,
        '',
        `${profile.offerSummary} If you're considering a website, I'd be happy to suggest a starting point.`,
        '',
        `Best,\n${sender}`
      ].join('\n');
    }

    const bullets = topProblems.map((p) => `- ${p}`).join('\n');
    return [
      `Hi ${businessName} team,`,
      '',
      `I took a look at ${candidate.websiteUrl ?? candidate.url} and noticed the following.`,
      bullets,
      '',
      `${profile.offerSummary} Would it help if I shared how I'd address this for ${businessName}?`,
      '',
      `Best,\n${sender}`
    ].join('\n');
  }

  const skillSummary = matchedSkills.slice(0, 3).join(', ') || profile.expertise;
  return [
    `Hi${candidate.author ? ` ${candidate.author}` : ''},`,
    '',
    `I saw your post about "${candidate.title.slice(0, 80)}". My background includes ${skillSummary}.`,
    '',
    profile.offerSummary,
    '',
    budgetText
      ? `Which parts of the project would you like to prioritize within the ${budgetText} budget?`
      : 'What would you like to have ready for the first release, and when do you need it?',
    '',
    `Best,\n${sender}`
  ].join('\n');
}

export function qualifyCandidate(
  candidate: RawCandidate,
  profile: DeveloperProfileConfig
): QualificationResult {
  if (candidate.audit && !isVerifiedPage(candidate.audit)) {
    const reason = candidate.audit.error ?? 'Page could not be verified. No website score.';
    return { accepted: false, rejectionReason: reason, summary: reason, score: 0, tier: 'cold',
      matchedSkills: [], painPoints: [], buyerSignals: [], pitchDraft: '' };
  }
  const rejectionReason = detectNonCustomerReason(candidate, profile.excludeKeywords);
  if (rejectionReason) {
    return {
      accepted: false,
      rejectionReason,
      score: 0,
      tier: 'cold',
      summary: rejectionReason,
      matchedSkills: [],
      painPoints: [],
      buyerSignals: [],
      pitchDraft: ''
    };
  }

  const fullText = [
    candidate.title,
    candidate.description,
    candidate.category ?? '',
    ...(candidate.tags ?? [])
  ].join('\n');

  const budgetText = candidate.budgetText ?? extractBudget(fullText);
  let score = 0;
  const painPoints: string[] = [];
  const buyerSignals: string[] = [];
  let matchedSkills: string[] = [];

  if (candidate.customerType === 'smb-business' || candidate.customerType === 'product-audit') {
    const targetCategories = new Set(profile.targetAuditCategories);
    const hitCategories: AuditCategory[] = [];

    if (candidate.noWebsite) {
      painPoints.push('No website listed on OpenStreetMap / public directory');
      buyerSignals.push('Business listing has no website link');
      if (targetCategories.has('no-website')) hitCategories.push('no-website');
      score = 45;
    }

    if (candidate.audit) {
      // Avoid counting a cluster of missing tags or optional widgets as
      // independent proof of demand. Only the strongest signal per area counts.
      const weights = new Map<AuditCategory, number>();
      for (const issue of candidate.audit.issues) {
        if (!targetCategories.has(issue.category)) continue;
        if (['legacy_builder','no_live_chat','no_analytics','missing_open_graph','missing_schema',
          'outdated_copyright','missing_security_headers','slow_ttfb'].includes(issue.code)) continue;
        const weight = issue.severity === 'high' ? 36 : issue.severity === 'medium' ? 20 : 6;
        weights.set(issue.category, Math.max(weight, weights.get(issue.category) ?? 0));
        painPoints.push(issue.label);
      }
      if (weights.size) {
        hitCategories.push(...weights.keys());
        score = 12 + Array.from(weights.values()).reduce((sum, v) => sum + v, 0);
        buyerSignals.push('Checked the public page for issues relevant to your profile');
      }
    }

    // Contactability boost — real businesses you can actually reach are higher-value leads
    const contacts = { ...candidate.audit?.contacts, ...candidate.contacts };
    if (contacts.email) {
      score += 6;
      buyerSignals.push('Direct public business email available');
    }
    if (contacts.phone) {
      score += 4;
      buyerSignals.push('Business phone number available');
    }
    if (contacts.contactPage || (contacts.socialLinks && contacts.socialLinks.length > 0)) {
      score += 2;
      buyerSignals.push('Public contact/social channel found');
    }

    if (painPoints.length === 0) {
      return {
        accepted: false,
        rejectionReason: 'Rejected: business website has no detected gaps matching your expertise',
        score: 0,
        tier: 'cold',
        summary: 'Website appears well-optimized with no matching opportunity gaps.',
        matchedSkills: [],
        painPoints: [],
        buyerSignals: [],
        pitchDraft: ''
      };
    }

    if (hitCategories.length === 0) {
      return {
        accepted: false,
        rejectionReason: 'Rejected: detected website issues do not match your target expertise categories',
        score: 0,
        tier: 'cold',
        summary: 'Issues found do not align with configured expertise.',
        matchedSkills: [],
        painPoints,
        buyerSignals,
        pitchDraft: ''
      };
    }

    score = Math.min(score, candidate.noWebsite ? 57 : hitCategories.length < 2 ? 64 : 95);
    matchedSkills = mapCategoriesToSkills(hitCategories, profile);
  } else {
    // Community / Founder / Paid Bounty buyer signals
    let hasBuyingIntent = candidate.customerType === 'paid-bounty';
    for (const signal of BUYER_INTENT_SIGNALS) {
      if (signal.pattern.test(fullText)) {
        if (!signal.contextOnly) hasBuyingIntent = true;
        score += signal.weight;
        buyerSignals.push(signal.label);
      }
    }

    if (candidate.customerType === 'paid-bounty') {
      score += 24;
      buyerSignals.push('Paid bounty / sponsored GitHub issue');
    }

    if (budgetText) {
      score += 14;
      buyerSignals.push(`Budget detected: ${budgetText}`);
    }

    const keywordHits = matchKeywords(fullText, profile.includeKeywords);
    const skillHits = matchKeywords(fullText, profile.skills);
    matchedSkills = uniqueStrings([...skillHits, ...keywordHits]);

    if (matchedSkills.length > 0) {
      score += Math.min(34, 14 + matchedSkills.length * 6);
      painPoints.push(`Needs help with: ${matchedSkills.slice(0, 4).join(', ')}`);
    }

    // Freshness boost
    const ageHours = (Date.now() - new Date(candidate.publishedAt).getTime()) / (1000 * 60 * 60);
    if (ageHours >= 0) {
      if (ageHours <= 24) {
        score += 12;
        buyerSignals.push('Posted within last 24 hours');
      } else if (ageHours <= 72) {
        score += 7;
        buyerSignals.push('Posted within last 3 days');
      }
    }

    // Strict customer-only gate: must have BOTH genuine buying intent AND expertise relevance
    if (!hasBuyingIntent) {
      return {
        accepted: false,
        rejectionReason: 'Rejected: no clear customer buying or project-commissioning intent',
        score: 0,
        tier: 'cold',
        summary: 'Lacks buying intent signals.',
        matchedSkills,
        painPoints,
        buyerSignals,
        pitchDraft: ''
      };
    }

    if (matchedSkills.length === 0) {
      return {
        accepted: false,
        rejectionReason: 'Rejected: does not match your configured skills or keywords',
        score: 0,
        tier: 'cold',
        summary: 'Outside configured developer expertise.',
        matchedSkills: [],
        painPoints,
        buyerSignals,
        pitchDraft: ''
      };
    }
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const accepted = clampedScore >= profile.minScore;
  const uniquePains = uniqueStrings(painPoints);
  const uniqueSignals = uniqueStrings(buyerSignals);
  const tier = tierForScore(clampedScore);

  const summary =
    uniquePains.length > 0
      ? `${uniquePains.slice(0, 2).join(' • ')}${budgetText ? ` • Budget: ${budgetText}` : ''}`
      : uniqueSignals.slice(0, 2).join(' • ');

  const pitchDraft = accepted
    ? buildDeterministicPitch(candidate, profile, uniquePains, matchedSkills, budgetText)
    : '';

  return {
    accepted,
    rejectionReason: accepted
      ? undefined
      : `Score ${clampedScore} below minimum threshold (${profile.minScore})`,
    score: clampedScore,
    tier,
    summary,
    budgetText,
    matchedSkills,
    painPoints: uniquePains,
    buyerSignals: uniqueSignals,
    pitchDraft
  };
}
