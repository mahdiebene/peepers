import type { AuditCategory, ExpertisePresetId, PeepersConfig } from '../types.js';

export interface ExpertisePreset {
  id: Exclude<ExpertisePresetId, 'custom'>;
  label: string;
  tagline: string;
  expertise: string;
  offerSummary: string;
  skills: string[];
  includeKeywords: string[];
  excludeKeywords: string[];
  targetAuditCategories: AuditCategory[];
  recommendedBusinessCategories: string[];
  recommendedSubreddits: string[];
  recommendedHnQueries: string[];
  recommendedGithubLanguages: string[];
}

export const EXPERTISE_PRESETS: Record<Exclude<ExpertisePresetId, 'custom'>, ExpertisePreset> = {
  'web-dev': {
    id: 'web-dev',
    label: 'Web Design & Full-Stack Dev',
    tagline: 'Businesses with missing, outdated, slow, or non-mobile websites + founders commissioning sites',
    expertise: 'Modern Web Design & Full-Stack Web Development',
    offerSummary:
      'I design and build fast, mobile-first websites and web apps that turn visitors into paying customers.',
    skills: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Web Design', 'Landing Pages', 'Full-Stack'],
    includeKeywords: [
      'website',
      'web app',
      'landing page',
      'redesign',
      'frontend',
      'full stack',
      'react',
      'next.js',
      'webflow',
      'wordpress',
      'wix',
      'squarespace'
    ],
    excludeKeywords: ['unpaid', 'internship', 'volunteer', 'revshare only'],
    targetAuditCategories: ['no-website', 'availability', 'mobile', 'performance', 'tech-stack', 'conversion'],
    recommendedBusinessCategories: ['dentist', 'restaurant', 'clinic', 'salon', 'gym', 'lawyer', 'plumber'],
    recommendedSubreddits: ['forhire', 'freelance_forhire', 'smallbusiness', 'Entrepreneur', 'web_design'],
    recommendedHnQueries: ['need a web developer', 'website redesign freelance', 'looking for frontend contractor'],
    recommendedGithubLanguages: ['TypeScript', 'JavaScript']
  },
  ecommerce: {
    id: 'ecommerce',
    label: 'Shopify & E-Commerce Specialist',
    tagline: 'Stores needing Shopify/WooCommerce builds, checkout fixes, or offline shops ready to sell online',
    expertise: 'E-Commerce Storefronts, Shopify & Conversion Optimization',
    offerSummary:
      'I help retail brands and online stores launch high-converting Shopify/WooCommerce shops and fix checkout drop-off.',
    skills: ['Shopify', 'WooCommerce', 'Stripe', 'Checkout Optimization', 'Store Migration', 'E-Commerce'],
    includeKeywords: [
      'shopify',
      'woocommerce',
      'ecommerce',
      'e-commerce',
      'online store',
      'checkout',
      'stripe',
      'storefront',
      'product page',
      'cart'
    ],
    excludeKeywords: ['dropshipping course', 'unpaid', 'internship'],
    targetAuditCategories: ['no-website', 'ecommerce', 'performance', 'mobile', 'conversion', 'tech-stack'],
    recommendedBusinessCategories: ['boutique', 'bakery', 'florist', 'jewelry', 'clothes', 'furniture', 'gift'],
    recommendedSubreddits: ['forhire', 'shopify', 'ecommerce', 'smallbusiness', 'woocommerce'],
    recommendedHnQueries: ['shopify developer', 'ecommerce store developer', 'woocommerce help'],
    recommendedGithubLanguages: ['TypeScript', 'Liquid', 'PHP']
  },
  'mobile-app': {
    id: 'mobile-app',
    label: 'Mobile App Developer (iOS / Android / Flutter)',
    tagline: 'Founders looking to build an app + booking-heavy businesses needing mobile ordering/booking',
    expertise: 'Cross-Platform Mobile App Development (Flutter & React Native)',
    offerSummary:
      'I build polished iOS and Android apps for startups and service businesses with smooth booking and payments.',
    skills: ['Flutter', 'React Native', 'iOS', 'Android', 'Swift', 'Kotlin', 'Mobile UX'],
    includeKeywords: [
      'mobile app',
      'ios app',
      'android app',
      'flutter',
      'react native',
      'app developer',
      'app store',
      'booking app',
      'mvp app'
    ],
    excludeKeywords: ['unpaid', 'equity only', 'internship'],
    targetAuditCategories: ['mobile', 'conversion', 'no-website', 'performance'],
    recommendedBusinessCategories: ['gym', 'salon', 'clinic', 'restaurant', 'dentist', 'hotel'],
    recommendedSubreddits: ['forhire', 'freelance_forhire', 'startups', 'Entrepreneur', 'SaaS'],
    recommendedHnQueries: ['need mobile app developer', 'flutter contractor', 'react native freelance'],
    recommendedGithubLanguages: ['Dart', 'Swift', 'Kotlin', 'TypeScript']
  },
  'ai-automation': {
    id: 'ai-automation',
    label: 'AI Agents & Workflow Automation',
    tagline: 'Businesses missing 24/7 chat/booking & owners asking to automate workflows, CRMs, or AI support',
    expertise: 'AI Chatbots, Lead Capture & Business Workflow Automation',
    offerSummary:
      'I build practical AI assistants and automated workflows (booking, CRM sync, support triage) that save teams hours every week.',
    skills: ['AI Agents', 'LLM Integration', 'n8n', 'Make', 'Zapier', 'Python', 'API Integrations', 'Chatbots'],
    includeKeywords: [
      'automation',
      'automate',
      'ai agent',
      'chatbot',
      'workflow',
      'n8n',
      'zapier',
      'make.com',
      'crm integration',
      'scrape',
      'llm',
      'openai',
      'voice ai',
      'booking system'
    ],
    excludeKeywords: ['unpaid', 'internship', 'course'],
    targetAuditCategories: ['automation', 'conversion', 'no-website'],
    recommendedBusinessCategories: ['real_estate', 'dentist', 'clinic', 'lawyer', 'salon', 'car_repair', 'hotel'],
    recommendedSubreddits: ['forhire', 'smallbusiness', 'Entrepreneur', 'SaaS', 'nocode', 'n8n'],
    recommendedHnQueries: ['automate workflow', 'ai agent consultant', 'build custom chatbot'],
    recommendedGithubLanguages: ['Python', 'TypeScript']
  },
  'seo-performance': {
    id: 'seo-performance',
    label: 'Technical SEO & Web Performance',
    tagline: 'Live business websites with missing meta tags, broken Open Graph, slow load times, or no analytics',
    expertise: 'Technical SEO, Core Web Vitals & Speed Optimization',
    offerSummary:
      'I fix slow websites and technical SEO gaps so local businesses and SaaS companies rank higher and convert more traffic.',
    skills: ['Technical SEO', 'Core Web Vitals', 'Speed Optimization', 'Structured Data', 'Analytics', 'CRO'],
    includeKeywords: [
      'seo',
      'page speed',
      'core web vitals',
      'slow website',
      'google ranking',
      'organic traffic',
      'conversion rate',
      'lighthouse',
      'analytics'
    ],
    excludeKeywords: ['unpaid', 'backlink spam', 'internship'],
    targetAuditCategories: ['seo', 'performance', 'mobile', 'conversion'],
    recommendedBusinessCategories: ['dentist', 'lawyer', 'real_estate', 'clinic', 'hotel', 'restaurant', 'plumber'],
    recommendedSubreddits: ['forhire', 'smallbusiness', 'Entrepreneur', 'SaaS', 'Wordpress'],
    recommendedHnQueries: ['website too slow', 'technical seo consultant', 'improve core web vitals'],
    recommendedGithubLanguages: ['TypeScript', 'JavaScript']
  },
  'security-devops': {
    id: 'security-devops',
    label: 'Web Security, SSL & DevOps',
    tagline: 'Sites with missing HTTPS/HSTS/CSP headers, downtime issues, or startups needing cloud hardening',
    expertise: 'Web Security Audits, Cloud Infrastructure & DevOps Automation',
    offerSummary:
      'I harden web applications, fix SSL/security header vulnerabilities, and build reliable CI/CD and cloud infrastructure.',
    skills: ['Security Audit', 'HTTPS/TLS', 'CSP/HSTS', 'Cloud Infra', 'Docker', 'AWS', 'DevOps', 'CI/CD'],
    includeKeywords: [
      'security audit',
      'penetration test',
      'ssl',
      'https',
      'devops',
      'aws',
      'cloud migration',
      'docker',
      'kubernetes',
      'downtime',
      'hacked wordpress',
      'cloudflare'
    ],
    excludeKeywords: ['unpaid', 'internship'],
    targetAuditCategories: ['security', 'availability', 'performance'],
    recommendedBusinessCategories: ['clinic', 'lawyer', 'real_estate', 'accountant', 'hotel', 'dentist'],
    recommendedSubreddits: ['forhire', 'SaaS', 'startups', 'smallbusiness', 'Wordpress'],
    recommendedHnQueries: ['security audit consultant', 'devops contractor', 'aws cost optimization'],
    recommendedGithubLanguages: ['Go', 'Rust', 'Python', 'TypeScript']
  },
  'saas-mvp': {
    id: 'saas-mvp',
    label: 'SaaS & MVP Product Builder',
    tagline: 'Non-technical founders and indie companies paying to ship MVPs, APIs, dashboards, or integrations',
    expertise: 'SaaS MVP Development, APIs & Custom Internal Tools',
    offerSummary:
      'I partner with founders to take SaaS ideas from spec to launched paying MVP in weeks with clean architecture.',
    skills: ['SaaS MVP', 'Full-Stack', 'PostgreSQL', 'Stripe Billing', 'APIs', 'Dashboards', 'Product Engineering'],
    includeKeywords: [
      'mvp',
      'saas',
      'prototype',
      'build an app',
      'api integration',
      'internal tool',
      'dashboard',
      'stripe billing',
      'custom software',
      'technical contractor'
    ],
    excludeKeywords: ['unpaid', 'equity only', 'co-founder unpaid', 'internship'],
    targetAuditCategories: ['availability', 'performance', 'seo', 'security', 'conversion'],
    recommendedBusinessCategories: ['coworking', 'real_estate', 'accountant', 'clinic'],
    recommendedSubreddits: ['forhire', 'freelance_forhire', 'startups', 'SaaS', 'Entrepreneur', 'nocode'],
    recommendedHnQueries: ['looking for developer to build mvp', 'need freelance engineer', 'custom software budget'],
    recommendedGithubLanguages: ['TypeScript', 'Python', 'Go']
  }
};

export function listPresets(): ExpertisePreset[] {
  return Object.values(EXPERTISE_PRESETS);
}

export function buildConfigFromPreset(
  presetId: Exclude<ExpertisePresetId, 'custom'> = 'web-dev',
  overrides?: {
    name?: string;
    locations?: string[];
  }
): PeepersConfig {
  const preset = EXPERTISE_PRESETS[presetId];
  return {
    profile: {
      name: overrides?.name ?? 'Your Name / Studio',
      preset: preset.id,
      expertise: preset.expertise,
      offerSummary: preset.offerSummary,
      skills: [...preset.skills],
      includeKeywords: [...preset.includeKeywords],
      excludeKeywords: [...preset.excludeKeywords],
      targetAuditCategories: [...preset.targetAuditCategories],
      minScore: 45
    },
    sources: {
      exaBuyers: {
        enabled: true,
        apiKeyEnv: 'EXA_API_KEY',
        auditDiscoveredSites: true
      },
      localBusiness: {
        enabled: true,
        locations: overrides?.locations ?? ['Austin, Texas'],
        categories: preset.recommendedBusinessCategories.slice(0, 3),
        limitPerQuery: 15,
        auditWebsites: true
      },
      domainAudit: {
        enabled: false,
        domains: []
      },
      redditBuyers: {
        enabled: true,
        subreddits: [...preset.recommendedSubreddits],
        maxPostsPerSubreddit: 20,
        maxAgeDays: 14
      },
      hnBuyers: {
        enabled: true,
        queries: [...preset.recommendedHnQueries],
        maxAgeDays: 30,
        limit: 20
      },
      githubBounties: {
        enabled: true,
        languages: [...preset.recommendedGithubLanguages],
        labels: ['bounty', 'paid'],
        keywords: preset.skills.slice(0, 3),
        limit: 15
      },
      rssSignals: {
        enabled: false,
        feeds: [
          {
            name: 'Example Product Launches RSS',
            url: 'https://www.producthunt.com/feed',
            auditLinks: true
          }
        ],
        maxAgeDays: 7
      }
    },
    ai: {
      enabled: false,
      provider: 'ollama',
      model: 'llama3.2',
      baseUrl: 'http://localhost:11434',
      apiKeyEnv: 'GEMINI_API_KEY',
      maxLeadsPerRun: 10
    },
    notifications: {
      minScore: 70,
      discordWebhookEnv: 'PEEPERS_DISCORD_WEBHOOK',
      slackWebhookEnv: 'PEEPERS_SLACK_WEBHOOK',
      telegramBotTokenEnv: 'PEEPERS_TELEGRAM_BOT_TOKEN',
      telegramChatIdEnv: 'PEEPERS_TELEGRAM_CHAT_ID',
      genericWebhookEnv: 'PEEPERS_GENERIC_WEBHOOK'
    },
    storage: {
      dbPath: './data/peepers.db'
    },
    schedule: {
      intervalMinutes: 360
    }
  };
}
