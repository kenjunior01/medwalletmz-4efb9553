const GATEWAY_BASE = 'https://connector-gateway.lovable.dev/udc_nvidia_nim';
import { safeLanguageTag } from './aiInputPolicy.ts';

const ALLOWED_PATHS = new Set(['chat/completions', 'embeddings', 'models']);
const RIVA_LANGUAGE_CODES = new Set([
  'ar', 'bg', 'cs', 'da', 'de', 'el', 'en', 'es-es', 'es-us', 'et', 'fi', 'fr', 'hi', 'hr',
  'hu', 'id', 'it', 'ja', 'ko', 'lt', 'lv', 'nl', 'no', 'pl', 'pt-br', 'pt-pt', 'ro', 'ru',
  'sk', 'sl', 'sv', 'th', 'tr', 'uk', 'vi', 'zh-cn', 'zh-tw',
]);

/** Sends server-side NVIDIA NIM requests through the project's linked connector. */
export async function nvidiaRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const normalizedPath = path.replace(/^\/+/, '');
  if (!ALLOWED_PATHS.has(normalizedPath)) {
    throw new Error('NVIDIA endpoint is not allowed');
  }

  const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
  const connectorApiKey = Deno.env.get('UDC_NVIDIA_NIM_API_KEY');
  if (!lovableApiKey || !connectorApiKey) {
    throw new Error('NVIDIA connector is not configured for this server');
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${lovableApiKey}`);
  headers.set('X-Connection-Api-Key', connectorApiKey);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(`${GATEWAY_BASE}/${normalizedPath}`, { ...init, headers });
}

function normalizeRivaLanguage(code: string): string | null {
  const normalized = code.trim().toLowerCase().replaceAll('_', '-');
  if (normalized === 'pt' || normalized === 'pt-mz') return 'pt-pt';
  if (normalized === 'es') return 'es-es';
  return RIVA_LANGUAGE_CODES.has(normalized) ? normalized : null;
}

function readChatText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const choices = (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices;
  const content = choices?.[0]?.message?.content;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => part && typeof part === 'object' && 'text' in part ? String(part.text) : '')
      .join('')
      .trim();
  }
  return '';
}

/** Uses NVIDIA's dedicated translation model where its language tags apply, otherwise Nemotron. */
export async function nvidiaTranslate(text: string, sourceLanguage: string, targetLanguage: string): Promise<string> {
  const validSource = safeLanguageTag(sourceLanguage);
  const validTarget = safeLanguageTag(targetLanguage);
  if (!validSource || !validTarget || validTarget === 'auto') throw new Error('Invalid translation language');
  const source = normalizeRivaLanguage(sourceLanguage);
  const target = normalizeRivaLanguage(targetLanguage);
  const useRiva = source !== null && target !== null;
  const model = useRiva ? 'nvidia/riva-translate-4b-instruct-v2' : 'nvidia/nemotron-3-ultra-550b-a55b';
  const system = useRiva
    ? `Translate faithfully from ${source} to ${target}. Use the language-pair tag [${source}-${target}]. Preserve names, numbers, placeholders, and line breaks. Return only the translation.`
    : `Translate faithfully from ${validSource === 'auto' ? 'the detected source language' : validSource} to ${validTarget}. Preserve names, numbers, placeholders, and line breaks. Return only the translation.`;

  const response = await nvidiaRequest('chat/completions', {
    method: 'POST',
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: text }],
      temperature: 0.1,
      max_tokens: 4096,
    }),
  });
  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`NVIDIA translation failed [${response.status}]: ${details.slice(0, 400)}`);
  }

  const translated = readChatText(await response.json());
  if (!translated) throw new Error('NVIDIA translation returned an empty result');
  return translated;
}