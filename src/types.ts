export type ExpertisePresetId =
  | 'web-dev'
  | 'ecommerce'
  | 'mobile-app'
  | 'ai-automation'
  | 'seo-performance'
  | 'security-devops'
  | 'saas-mvp'
  | 'custom';

export type CustomerType =
  | 'smb-business'
  | 'founder-buyer'
  | 'paid-bounty'
  | 'product-audit';

export type LeadStatus =
  | 'new'
  | 'saved'
  | 'contacted'
  | 'replied'
  | 'won'
  | 'dismissed';

export type LeadTier = 'hot' | 'warm' | 'cold';

export type AuditCategory =
  | 'no-website'
  | 'availability'
  | 'mobile'
  | 'performance'
  | 'seo'
  | 'security'
  | 'tech-stack'
  | 'conversion'
  | 'ecommerce'
  | 'automation';

export interface AuditIssue {
  code: string;
  category: AuditCategory;
  severity: 'high' | 'medium' | 'low';
  label: string;
  detail: string;
}

export interface ContactInfo {
  area?: {
    query: string;
    label: string;
    method: 'boundary' | 'address';
    lat: number;
    lon: number;
    osmUrl: string;
    runId?: string;
  };
  email?: string;
  phone?: string;
  website?: string;
  contactPage?: string;
  socialLinks: string[];
  authorHandle?: string;
  location?: string;
}

export interface WebsiteAudit {
  url: string;
  finalUrl: string;
  reachable: boolean;
  httpStatus?: number;
  error?: string;
  isHttps: boolean;
  responseTimeMs: number;
  htmlBytes: number;
  title?: string;
  metaDescription?: string;
  hasViewport: boolean;
  hasOpenGraph: boolean;
  hasCanonical: boolean;
  hasStructuredData: boolean;
  hasFavicon: boolean;
  copyrightYear?: number;
  techStack: string[];
  securityHeaders: {
    hsts: boolean;
    csp: boolean;
    xFrameOptions: boolean;
    xContentTypeOptions: boolean;
  };
  hasBookingWidget: boolean;
  hasLiveChat: boolean;
  hasAnalytics: boolean;
  hasEcommerce: boolean;
  issues: AuditIssue[];
  contacts: ContactInfo;
}

export interface RawCandidate {
  indexedTitle?: string;
  sourceId: string;
  sourceName: string;
  customerType: CustomerType;
  title: string;
  description: string;
  url: string;
  publishedAt: string;
  author?: string;
  budgetText?: string;
  location?: string;
  category?: string;
  websiteUrl?: string;
  noWebsite?: boolean;
  contacts?: Partial<ContactInfo>;
  audit?: WebsiteAudit;
  tags?: string[];
  rawMeta?: Record<string, unknown>;
}

export interface CustomerLead {
  id: string;
  fingerprint: string;
  sourceId: string;
  sourceName: string;
  customerType: CustomerType;
  title: string;
  summary: string;
  description: string;
  url: string;
  score: number;
  tier: LeadTier;
  status: LeadStatus;
  notes: string;
  budgetText?: string;
  location?: string;
  category?: string;
  matchedSkills: string[];
  painPoints: string[];
  buyerSignals: string[];
  contacts: ContactInfo;
  audit?: WebsiteAudit;
  pitchDraft: string;
  aiEnhanced: boolean;
  aiReason?: string;
  publishedAt: string;
  discoveredAt: string;
  updatedAt: string;
}

export interface QualificationResult {
  accepted: boolean;
  rejectionReason?: string;
  score: number;
  tier: LeadTier;
  summary: string;
  budgetText?: string;
  matchedSkills: string[];
  painPoints: string[];
  buyerSignals: string[];
  pitchDraft: string;
}

export interface DeveloperProfileConfig {
  name: string;
  preset: ExpertisePresetId;
  expertise: string;
  offerSummary: string;
  skills: string[];
  includeKeywords: string[];
  excludeKeywords: string[];
  targetAuditCategories: AuditCategory[];
  minScore: number;
}

export interface ExaBuyersSourceConfig {
  enabled: boolean;
  apiKeyEnv?: string;
  auditDiscoveredSites: boolean;
}

export interface LocalBusinessSourceConfig {
  enabled: boolean;
  locations: string[];
  categories: string[];
  limitPerQuery: number;
  auditWebsites: boolean;
}

export interface DomainAuditSourceConfig {
  enabled: boolean;
  domains: string[];
  domainsFile?: string;
}

export interface RedditBuyersSourceConfig {
  enabled: boolean;
  subreddits: string[];
  maxPostsPerSubreddit: number;
  maxAgeDays: number;
}

export interface HnBuyersSourceConfig {
  enabled: boolean;
  queries: string[];
  maxAgeDays: number;
  limit: number;
}

export interface GitHubBountiesSourceConfig {
  enabled: boolean;
  languages: string[];
  labels: string[];
  keywords: string[];
  limit: number;
}

export interface RssFeedConfig {
  name: string;
  url: string;
  auditLinks?: boolean;
}

export interface RssSignalsSourceConfig {
  enabled: boolean;
  feeds: RssFeedConfig[];
  maxAgeDays: number;
}

export interface AiConfig {
  enabled: boolean;
  provider: 'ollama' | 'gemini' | 'groq' | 'openai-compatible';
  model: string;
  baseUrl?: string;
  apiKeyEnv?: string;
  maxLeadsPerRun: number;
}

export interface NotificationsConfig {
  minScore: number;
  discordWebhookEnv?: string;
  slackWebhookEnv?: string;
  telegramBotTokenEnv?: string;
  telegramChatIdEnv?: string;
  genericWebhookEnv?: string;
}

export interface PeepersConfig {
  profile: DeveloperProfileConfig;
  sources: {
    exaBuyers: ExaBuyersSourceConfig;
    localBusiness: LocalBusinessSourceConfig;
    domainAudit: DomainAuditSourceConfig;
    redditBuyers: RedditBuyersSourceConfig;
    hnBuyers: HnBuyersSourceConfig;
    githubBounties: GitHubBountiesSourceConfig;
    rssSignals: RssSignalsSourceConfig;
  };
  ai: AiConfig;
  notifications: NotificationsConfig;
  storage: {
    dbPath: string;
  };
  schedule: {
    intervalMinutes: number;
  };
}

export interface SourceRunMetrics {
  sourceId: string;
  sourceName: string;
  fetched: number;
  qualified: number;
  rejected: number;
  newLeads: number;
  updatedLeads: number;
  error?: string;
  durationMs: number;
}

export interface ScanRunSummary {
  runId: string;
  startedAt: string;
  finishedAt: string;
  totalFetched: number;
  totalQualified: number;
  totalRejected: number;
  newLeads: number;
  updatedLeads: number;
  notifiedCount: number;
  sources: SourceRunMetrics[];
  leads: CustomerLead[];
}

export type ScanEvent =
  | { type: 'scan_start'; runId: string; sources: Array<{ id: string; name: string }> }
  | { type: 'source_start'; sourceId: string; sourceName: string; index: number; total: number }
  | { type: 'source_log'; sourceId: string; message: string }
  | {
      type: 'lead_found';
      sourceId: string;
      isNew: boolean;
      lead: Pick<CustomerLead, 'id' | 'title' | 'score' | 'tier' | 'customerType' | 'sourceName' | 'summary'>;
    }
  | { type: 'lead_rejected'; reviewUrl?: string; indexedTitle?: string; sourceId: string; title: string; reason: string }
  | { type: 'source_done'; metrics: SourceRunMetrics }
  | { type: 'scan_done'; summary: ScanRunSummary }
  | { type: 'scan_error'; message: string };

export interface LeadSourceContext {
  reserveExa?: () => Promise<boolean>;
  config: PeepersConfig;
  logger: (message: string) => void;
  signal?: AbortSignal;
}

export interface LeadSourcePlugin {
  id: string;
  name: string;
  description: string;
  isEnabled(config: PeepersConfig): boolean;
  collect(context: LeadSourceContext): Promise<RawCandidate[]>;
}
