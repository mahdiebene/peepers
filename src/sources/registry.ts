import type { LeadSourcePlugin } from '../types.js';
import { domainAuditSource } from './domain-audit.js';
import { exaBuyersSource } from './exa-buyers.js';
import { githubBountiesSource } from './github-bounties.js';
import { hnBuyersSource } from './hn-buyers.js';
import { localBusinessSource } from './local-business.js';
import { redditBuyersSource } from './reddit-buyers.js';
import { rssSignalsSource } from './rss-signals.js';

const BUILTIN_SOURCES: LeadSourcePlugin[] = [
  exaBuyersSource,
  localBusinessSource,
  domainAuditSource,
  redditBuyersSource,
  hnBuyersSource,
  githubBountiesSource,
  rssSignalsSource
];

export class SourceRegistry {
  private readonly plugins = new Map<string, LeadSourcePlugin>();

  constructor(initial: LeadSourcePlugin[] = BUILTIN_SOURCES) {
    for (const plugin of initial) {
      this.register(plugin);
    }
  }

  register(plugin: LeadSourcePlugin): void {
    this.plugins.set(plugin.id, plugin);
  }

  get(id: string): LeadSourcePlugin | undefined {
    return this.plugins.get(id);
  }

  list(): LeadSourcePlugin[] {
    return Array.from(this.plugins.values());
  }
}

export function createDefaultSourceRegistry(): SourceRegistry {
  return new SourceRegistry(BUILTIN_SOURCES);
}
