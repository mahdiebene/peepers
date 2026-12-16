import type { LeadSourceContext, LeadSourcePlugin, RawCandidate } from '../types.js';
import { safeFetchText, sleep } from '../utils/http.js';

interface GitHubIssueItem {
  id: number;
  html_url: string;
  title: string;
  body?: string | null;
  created_at: string;
  updated_at: string;
  repository_url?: string;
  user?: { login?: string; html_url?: string };
  labels?: Array<{ name?: string }>;
}

interface GitHubSearchResponse {
  items?: GitHubIssueItem[];
}

export function parseGitHubBountyIssues(items: GitHubIssueItem[]): RawCandidate[] {
  const results: RawCandidate[] = [];
  for (const item of items) {
    const labels = (item.labels ?? [])
      .map((l) => l.name?.trim())
      .filter((n): n is string => Boolean(n));
    const repoMatch = item.repository_url?.match(/\/repos\/([^/]+\/[^/]+)$/);
    const repoName = repoMatch ? repoMatch[1] : undefined;
    const cleanBody = (item.body ?? '').replace(/\s+/g, ' ').trim();

    results.push({
      sourceId: 'github-bounties',
      sourceName: 'GitHub Paid Issues & Bounties',
      customerType: 'paid-bounty',
      title: repoName ? `[${repoName}] ${item.title}` : item.title,
      description: cleanBody.slice(0, 1500) || `Open paid/bounty issue on ${repoName ?? 'GitHub'}`,
      url: item.html_url,
      publishedAt: item.created_at,
      author: item.user?.login,
      contacts: {
        authorHandle: item.user?.login ? `@${item.user.login}` : undefined,
        socialLinks: [item.html_url, ...(item.user?.html_url ? [item.user.html_url] : [])]
      },
      tags: ['github', 'bounty', ...labels, ...(repoName ? [repoName] : [])]
    });
  }
  return results;
}

export const githubBountiesSource: LeadSourcePlugin = {
  id: 'github-bounties',
  name: 'GitHub Paid Issues & Bounties',
  description:
    'Finds open GitHub issues explicitly labeled with bounties or paid work matching your languages and stack.',
  isEnabled(config) {
    return config.sources.githubBounties.enabled;
  },
  async collect(context: LeadSourceContext): Promise<RawCandidate[]> {
    const cfg = context.config.sources.githubBounties;
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const labels = cfg.labels.length > 0 ? cfg.labels : ['bounty'];
    const languages = cfg.languages.length > 0 ? cfg.languages.slice(0, 3) : [''];
    const seen = new Set<string>();
    const all: RawCandidate[] = [];

    for (const label of labels.slice(0, 2)) {
      for (const language of languages) {
        const queryParts = ['is:issue', 'is:open', `label:"${label}"`];
        if (language) queryParts.push(`language:${language}`);
        const q = queryParts.join(' ');
        const url = `https://api.github.com/search/issues?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=${Math.min(cfg.limit, 20)}`;

        context.logger(`[github-bounties] Searching GitHub issues (${q})...`);
        try {
          const res = await safeFetchText(url, {
            timeoutMs: 9000,
            headers,
            signal: context.signal
          });
          if (!res.ok) {
            context.logger(`[github-bounties] GitHub API returned HTTP ${res.status} for "${q}"`);
            continue;
          }
          const payload = JSON.parse(res.text) as GitHubSearchResponse;
          for (const candidate of parseGitHubBountyIssues(payload.items ?? [])) {
            if (seen.has(candidate.url)) continue;
            seen.add(candidate.url);
            all.push(candidate);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          context.logger(`[github-bounties] Search error: ${msg}`);
        }
        await sleep(500);
      }
    }

    return all.slice(0, cfg.limit * 2);
  }
};
