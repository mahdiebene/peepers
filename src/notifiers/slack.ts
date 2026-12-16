import type { CustomerLead } from '../types.js';

export async function sendSlackNotification(
  webhookUrl: string,
  leads: CustomerLead[],
  profileName: string
): Promise<void> {
  const blocks: Array<Record<string, unknown>> = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `Peepers: ${leads.length} New Potential Customer${leads.length === 1 ? '' : 's'} (${profileName})`
      }
    }
  ];

  for (const lead of leads.slice(0, 8)) {
    const contact = lead.contacts.email || lead.contacts.phone || lead.contacts.authorHandle || 'See link';
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*<${lead.url}|${lead.title}>* — *${lead.score}/100* (${lead.tier.toUpperCase()})\n_${lead.sourceName}${lead.budgetText ? ` • Budget: ${lead.budgetText}` : ''}_\n${lead.painPoints
          .slice(0, 3)
          .map((p) => `• ${p}`)
          .join('\n')}\nContact: ${contact}`
      }
    });
    blocks.push({ type: 'divider' });
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ blocks })
  });

  if (!res.ok) {
    throw new Error(`Slack webhook failed with HTTP ${res.status}`);
  }
}
