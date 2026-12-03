/**
 * Legacy OpenRouter-compatible helpers, now backed by the server-side NVIDIA model.
 * ---------------------------------------------------------------
 * Exports are retained to avoid breaking screens which still import this file.
 */
import { isNemotronAvailable, nemotronChat } from '@/lib/nemotron';

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OpenRouterChatOptions {
  systemPrompt?: string;
  temperature?: number;
  maxOutputTokens?: number;
  history?: OpenRouterMessage[];
  /** Força JSON output usando response_format. */
  jsonMode?: boolean;
}

/** Verifica se a chave OpenRouter está configurada. */
export function isOpenRouterConfigured(): boolean {
  return isNemotronAvailable();
}

/**
 * Chamada centralizada com fallback de modelo.
 */
async function callOpenRouter(
  messages: OpenRouterMessage[],
  options: {
    temperature: number;
    maxOutputTokens: number;
    jsonMode?: boolean;
  },
): Promise<string> {
  if (!isOpenRouterConfigured()) {
    throw new Error("NVIDIA_AI_NOT_CONFIGURED");
  }
  const systemPrompt = [
    messages.find((message) => message.role === 'system')?.content,
    options.jsonMode ? 'Devolve apenas um objeto JSON válido, sem markdown.' : '',
  ].filter(Boolean).join('\n\n');
  const conversation = messages.filter((message) => message.role !== 'system');
  const last = conversation.at(-1);
  if (!last || last.role !== 'user') throw new Error('A mensagem final deve ser do utilizador');
  const result = await nemotronChat({
    mode: 'raw',
    systemPrompt,
    history: conversation.slice(0, -1),
    userMessage: last.content,
    temperature: options.temperature,
    max_tokens: options.maxOutputTokens,
  });
  return result.text.trim();
}

/**
 * Chat com system prompt + histórico opcional.
 *
 * @example
 * const reply = await openRouterChat(
 *   "Paciente com febre 39°C há 2 dias.",
 *   { systemPrompt: "És um enfermeiro moçambicano..." }
 * );
 */
export async function openRouterChat(
  prompt: string,
  options: OpenRouterChatOptions = {},
): Promise<string> {
  const {
    systemPrompt,
    temperature = 0.4,
    maxOutputTokens = 600,
    history = [],
    jsonMode = false,
  } = options;

  const messages: OpenRouterMessage[] = [];
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }
  for (const m of history) {
    messages.push(m);
  }
  messages.push({ role: "user", content: prompt });

  return callOpenRouter(messages, { temperature, maxOutputTokens, jsonMode });
}

/**
 * Resposta JSON estruturada com fallback.
 */
export async function openRouterStructured<T>(
  prompt: string,
  options: OpenRouterChatOptions & { fallback: T },
): Promise<T> {
  const { fallback, ...rest } = options;
  const enforcedPrompt = `${prompt}\n\nResponde APENAS com JSON válido, sem markdown, sem texto adicional. O JSON deve ser um objeto (não array).`;

  try {
    const text = await openRouterChat(enforcedPrompt, {
      ...rest,
      jsonMode: true,
    });
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return fallback;
    return JSON.parse(jsonMatch[0]) as T;
  } catch {
    return fallback;
  }
}

/**
 * Fallback local — usado quando OpenRouter falha.
 * Mantém o app utilizável mesmo sem qualquer cloud IA.
 */
export function simulateOpenRouterResponse(prompt: string): string {
  void prompt;
  return 'A inteligência artificial está temporariamente indisponível. Esta resposta não substitui avaliação profissional; se houver sinais graves, procure imediatamente um serviço de urgência.';
}
