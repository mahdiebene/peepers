import type { CustomerLead } from '../types.js';

export async function sendGenericWebhook(
  webhookUrl: string,
  leads: CustomerLead[],
  profileName: string
): Promise<void> {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event: 'peepers.new_customers',
      profile: profileName,
      timestamp: new Date().toISOString(),
      count: leads.length,
      leads
    })
  });
  if (!res.ok) {
    throw new Error(`Generic webhook failed with HTTP ${res.status}`);
  }
}
