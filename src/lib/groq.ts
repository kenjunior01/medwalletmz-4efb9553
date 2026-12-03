/**
 * Legacy Groq-compatible helpers, now backed by the server-side NVIDIA model.
 * ---------------------------------------------------------------
 * The exported names remain for older screens; no Groq credential is used.
 */
import { isNemotronAvailable, nemotronChat } from '@/lib/nemotron';

export interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GroqChatOptions {
  systemPrompt?: string;
  temperature?: number;
  maxOutputTokens?: number;
  history?: GroqMessage[];
  /** Permite forçar JSON output usando response_format. */
  jsonMode?: boolean;
}

/** Verifica se a chave Groq está configurada. */
export function isGroqConfigured(): boolean {
  return isNemotronAvailable();
}

/**
 * Chamada centralizada com fallback de modelo.
 */
async function callGroq(
  messages: GroqMessage[],
  options: {
    temperature: number;
    maxOutputTokens: number;
    jsonMode?: boolean;
  },
): Promise<string> {
  if (!isGroqConfigured()) {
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
 * const reply = await groqChat(
 *   "Paciente com febre 39°C há 2 dias. Próximo passo?",
 *   { systemPrompt: "És um enfermeiro moçambicano..." }
 * );
 */
export async function groqChat(
  prompt: string,
  options: GroqChatOptions = {},
): Promise<string> {
  const {
    systemPrompt,
    temperature = 0.4,
    maxOutputTokens = 600,
    history = [],
    jsonMode = false,
  } = options;

  const messages: GroqMessage[] = [];
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }
  for (const m of history) {
    messages.push(m);
  }
  messages.push({ role: "user", content: prompt });

  return callGroq(messages, { temperature, maxOutputTokens, jsonMode });
}

/**
 * Resposta JSON estruturada com fallback.
 */
export async function groqStructured<T>(
  prompt: string,
  options: GroqChatOptions & { fallback: T },
): Promise<T> {
  const { fallback, ...rest } = options;
  const enforcedPrompt = `${prompt}\n\nResponde APENAS com JSON válido, sem markdown, sem texto adicional. O JSON deve ser um objeto (não array).`;

  try {
    const text = await groqChat(enforcedPrompt, {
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
 * Fallback local — usado quando Groq falha (região/quota/chave).
 * Mantém o app utilizável.
 */
export function simulateGroqResponse(prompt: string): string {
  void prompt;
  return 'A inteligência artificial está temporariamente indisponível. Esta resposta não substitui avaliação profissional; se houver sinais graves, procure imediatamente um serviço de urgência.';
}
