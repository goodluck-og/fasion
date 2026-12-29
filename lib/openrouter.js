import { HttpError } from './security.js';

// Server-side only. The API key never reaches the browser.
const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'anthropic/claude-haiku-4.5';
// Tried in order if the primary model errors or is rate-limited.
const FALLBACKS = ['google/gemini-2.5-flash-lite', 'meta-llama/llama-3.1-8b-instruct'];

export function isConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

// messages: [{ role, content }]. Returns { text, model }.
export async function chat(messages, { maxTokens = 900, temperature = 0.6, timeoutMs = 45000 } = {}) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new HttpError(503, 'The AI assistant is not connected. Add OPENROUTER_API_KEY to enable it.');

  const primary = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
  const models = [primary, ...FALLBACKS.filter((m) => m !== primary)];
  let lastReason = 'unknown error';

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:3000',
          'X-Title': 'FitCheck',
        },
        body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        lastReason = data?.error?.message || `model ${model} returned ${res.status}`;
        continue;
      }
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (text) return { text, model };
      lastReason = 'the AI returned an empty response';
    } catch (error) {
      lastReason = error.name === 'AbortError' ? 'the AI timed out' : error.message;
    } finally {
      clearTimeout(timer);
    }
  }
  console.error('OpenRouter failed:', lastReason);
  throw new HttpError(502, 'The AI assistant could not be reached. Please try again shortly.');
}
