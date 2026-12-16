import type { CustomerLead } from '../types.js';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportLeadsAsCsv(leads: CustomerLead[]): string {
  const headers = [
    'id',
    'score',
    'tier',
    'status',
    'customer_type',
    'source',
    'title',
    'budget',
    'location',
    'email',
    'phone',
    'website',
    'contact_page',
    'author_handle',
    'pain_points',
    'buyer_signals',
    'matched_skills',
    'url',
    'pitch_draft',
    'notes',
    'discovered_at'
  ];

  const rows = leads.map((lead) =>
    [
      lead.id,
      lead.score,
      lead.tier,
      lead.status,
      lead.customerType,
      lead.sourceName,
      lead.title,
      lead.budgetText ?? '',
      lead.location ?? lead.contacts.location ?? '',
      lead.contacts.email ?? '',
      lead.contacts.phone ?? '',
      lead.contacts.website ?? '',
      lead.contacts.contactPage ?? '',
      lead.contacts.authorHandle ?? '',
      lead.painPoints.join(' | '),
      lead.buyerSignals.join(' | '),
      lead.matchedSkills.join(' | '),
      lead.url,
      lead.pitchDraft,
      lead.notes,
      lead.discoveredAt
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function exportLeadsAsJson(leads: CustomerLead[]): string {
  return JSON.stringify(leads, null, 2);
}

export function exportLeadsAsMarkdown(leads: CustomerLead[], heading = 'Peepers Potential Customer Digest'): string {
  const lines: string[] = [
    `# ${heading}`,
    '',
    `Generated: ${new Date().toISOString()} • Total Potential Customers: **${leads.length}**`,
    ''
  ];

  if (leads.length === 0) {
    lines.push('_No qualified potential customers matched your criteria yet._');
    return lines.join('\n');
  }

  for (const lead of leads) {
    lines.push(`## [${lead.score}/100 • ${lead.tier.toUpperCase()}] ${lead.title}`);
    lines.push(
      `- **Type:** \`${lead.customerType}\` | **Source:** ${lead.sourceName} | **Status:** \`${lead.status}\`${lead.budgetText ? ` | **Budget:** ${lead.budgetText}` : ''}`
    );
    lines.push(`- **Link:** ${lead.url}`);
    if (lead.contacts.email || lead.contacts.phone || lead.contacts.authorHandle) {
      const contactBits = [
        lead.contacts.email ? `Email: \`${lead.contacts.email}\`` : '',
        lead.contacts.phone ? `Phone: \`${lead.contacts.phone}\`` : '',
        lead.contacts.authorHandle ? `Handle: \`${lead.contacts.authorHandle}\`` : '',
        lead.contacts.contactPage ? `[Contact Page](${lead.contacts.contactPage})` : ''
      ].filter(Boolean);
      lines.push(`- **Contact:** ${contactBits.join(' • ')}`);
    }
    if (lead.painPoints.length > 0) {
      lines.push(`- **Detected Pain Points:** ${lead.painPoints.join('; ')}`);
    }
    if (lead.matchedSkills.length > 0) {
      lines.push(`- **Matched Skills:** ${lead.matchedSkills.join(', ')}`);
    }
    if (lead.aiReason) {
      lines.push(`- **AI Assessment:** ${lead.aiReason}`);
    }
    lines.push('');
    lines.push('<details><summary>Draft Outreach Pitch</summary>');
    lines.push('');
    lines.push('```text');
    lines.push(lead.pitchDraft);
    lines.push('```');
    lines.push('</details>');
    lines.push('');
  }

  return lines.join('\n');
}
