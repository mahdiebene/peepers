import type { CustomerLead } from '../types.js';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function sendTelegramNotification(
  botToken: string,
  chatId: string,
  leads: CustomerLead[],
  profileName: string
): Promise<void> {
  const lines: string[] = [
    `<b>Peepers Alert (${escapeHtml(profileName)})</b> — ${leads.length} new potential customer${leads.length === 1 ? '' : 's'}:\n`
  ];

  for (const lead of leads.slice(0, 6)) {
    const contact = lead.contacts.email || lead.contacts.phone || lead.contacts.authorHandle || '';
    lines.push(
      `• <b>[${lead.score}/100]</b> <a href="${escapeHtml(lead.url)}">${escapeHtml(lead.title)}</a>`
    );
    lines.push(`  <i>${escapeHtml(lead.sourceName)}${lead.budgetText ? ` • ${escapeHtml(lead.budgetText)}` : ''}</i>`);
    if (lead.painPoints[0]) {
      lines.push(`  Gap: ${escapeHtml(lead.painPoints[0])}`);
    }
    if (contact) {
      lines.push(`  Contact: ${escapeHtml(contact)}`);
    }
    lines.push('');
  }

  const url = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: lines.join('\n').slice(0, 3900),
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  });

  if (!res.ok) {
    throw new Error(`Telegram Bot API failed with HTTP ${res.status}`);
  }
}
