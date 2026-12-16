import type { AiConfig, CustomerLead, DeveloperProfileConfig } from '../types.js';

export interface AiEnrichmentResponse {
  isRealCustomer: boolean;
  confidenceAdjustment: number;
  reason: string;
  pitchDraft: string;
}

function buildPrompt(lead: CustomerLead, profile: DeveloperProfileConfig): string {
  return [
    'You are qualifying a potential paying customer for an independent software developer/agency.',
    'STRICT RULE: Only real paying customers (businesses with website/tech gaps or founders hiring for a project/bounty) should pass. Reject W2 job posts or other devs self-promoting.',
    '',
    `Developer expertise: ${profile.expertise}`,
    `Developer offer: ${profile.offerSummary}`,
    `Developer skills: ${profile.skills.join(', ')}`,
    '',
    `Lead title: ${lead.title}`,
    `Lead type: ${lead.customerType}`,
    `Source: ${lead.sourceName}`,
    `Budget: ${lead.budgetText ?? 'Not stated'}`,
    `Pain points: ${lead.painPoints.join('; ') || 'None'}`,
    `Buyer signals: ${lead.buyerSignals.join('; ') || 'None'}`,
    `Description: ${lead.description.slice(0, 900)}`,
    '',
    'Respond ONLY with valid JSON matching this schema:',
    '{"isRealCustomer": true, "confidenceAdjustment": 0, "reason": "1-sentence why this is/is not a strong customer", "pitchDraft": "Short, human, helpful, non-spammy 4-6 sentence outreach message"}'
  ].join('\n');
}

function parseJsonFromModel(text: string): AiEnrichmentResponse | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1)) as Partial<AiEnrichmentResponse>;
    if (typeof parsed.isRealCustomer !== 'boolean') return null;
    const adj =
      typeof parsed.confidenceAdjustment === 'number'
        ? Math.max(-25, Math.min(15, Math.round(parsed.confidenceAdjustment)))
        : 0;
    return {
      isRealCustomer: parsed.isRealCustomer,
      confidenceAdjustment: adj,
      reason: typeof parsed.reason === 'string' ? parsed.reason.trim() : '',
      pitchDraft: typeof parsed.pitchDraft === 'string' ? parsed.pitchDraft.trim() : ''
    };
  } catch {
    return null;
  }
}

async function callProvider(prompt: string, ai: AiConfig): Promise<string> {
  const apiKey = ai.apiKeyEnv ? process.env[ai.apiKeyEnv] : undefined;

  if (ai.provider === 'ollama') {
    const base = (ai.baseUrl ?? 'http://localhost:11434').replace(/\/$/, '');
    const res = await fetch(`${base}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ai.model || 'llama3.2',
        prompt,
        stream: false,
        format: 'json'
      })
    });
    if (!res.ok) throw new Error(`Ollama returned HTTP ${res.status}`);
    const data = (await res.json()) as { response?: string };
    return data.response ?? '';
  }

  if (ai.provider === 'gemini') {
    const key = apiKey ?? process.env.GEMINI_API_KEY;
    if (!key) throw new Error(`Missing Gemini API key in env (${ai.apiKeyEnv ?? 'GEMINI_API_KEY'})`);
    const model = ai.model || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.3 }
      })
    });
    if (!res.ok) throw new Error(`Gemini API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  // Groq or OpenAI-compatible free/local endpoint
  const defaultBase =
    ai.provider === 'groq' ? 'https://api.groq.com/openai/v1' : 'https://api.openai.com/v1';
  const base = (ai.baseUrl ?? defaultBase).replace(/\/$/, '');
  const key = apiKey ?? (ai.provider === 'groq' ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY);
  if (!key) throw new Error(`Missing API key in env (${ai.apiKeyEnv ?? 'GROQ_API_KEY'})`);

  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`
    },
    body: JSON.stringify({
      model: ai.model || (ai.provider === 'groq' ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini'),
      temperature: 0.3,
      messages: [
        { role: 'system', content: 'Return strict JSON only.' },
        { role: 'user', content: prompt }
      ]
    })
  });
  if (!res.ok) throw new Error(`AI endpoint returned HTTP ${res.status}`);
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content ?? '';
}

export async function enrichLeadWithAi(
  lead: CustomerLead,
  profile: DeveloperProfileConfig,
  ai: AiConfig
): Promise<CustomerLead> {
  if (!ai.enabled) return lead;

  const rawText = await callProvider(buildPrompt(lead, profile), ai);
  const parsed = parseJsonFromModel(rawText);
  if (!parsed) return lead;

  const adjustedScore = parsed.isRealCustomer
    ? Math.max(0, Math.min(100, lead.score + parsed.confidenceAdjustment))
    : Math.max(0, Math.min(35, lead.score - 45));

  return {
    ...lead,
    score: adjustedScore,
    tier: adjustedScore >= 75 ? 'hot' : adjustedScore >= 50 ? 'warm' : 'cold',
    pitchDraft: parsed.pitchDraft || lead.pitchDraft,
    aiEnhanced: true,
    aiReason: parsed.reason || undefined
  };
}
