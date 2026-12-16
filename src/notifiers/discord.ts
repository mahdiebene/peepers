import type { CustomerLead } from '../types.js';

function colorForTier(tier: CustomerLead['tier']): number {
  if (tier === 'hot') return 0xef4444;
  if (tier === 'warm') return 0xf59e0b;
  return 0x3b82f6;
}

export async function sendDiscordNotification(
  webhookUrl: string,
  leads: CustomerLead[],
  profileName: string
): Promise<void> {
  const embeds = leads.slice(0, 8).map((lead) => {
    const contactParts = [
      lead.contacts.email ? `Email: ${lead.contacts.email}` : '',
      lead.contacts.phone ? `Phone: ${lead.contacts.phone}` : '',
      lead.contacts.authorHandle ? `Handle: ${lead.contacts.authorHandle}` : ''
    ].filter(Boolean);

    return {
      title: `[${lead.score}/100] ${lead.title.slice(0, 200)}`,
      url: lead.url,
      color: colorForTier(lead.tier),
      description: lead.summary.slice(0, 350),
      fields: [
        { name: 'Customer Type', value: lead.customerType, inline: true },
        { name: 'Source', value: lead.sourceName, inline: true },
        ...(lead.budgetText ? [{ name: 'Budget', value: lead.budgetText, inline: true }] : []),
        {
          name: 'Detected Pain Points',
          value: lead.painPoints.slice(0, 4).map((p) => `• ${p}`).join('\n') || 'Matched buyer intent',
          inline: false
        },
        ...(contactParts.length > 0
          ? [{ name: 'Contacts', value: contactParts.join(' | '), inline: false }]
          : [])
      ],
      footer: { text: `Peepers Customer Finder • ${profileName}` },
      timestamp: lead.discoveredAt
    };
  });

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: `Found **${leads.length}** new potential customer lead${leads.length === 1 ? '' : 's'} matching your expertise:`,
      embeds
    })
  });

  if (!res.ok) {
    throw new Error(`Discord webhook failed with HTTP ${res.status}`);
  }
}
