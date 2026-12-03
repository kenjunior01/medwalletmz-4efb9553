/**
 * Legacy Gemini-compatible helpers, now backed by the server-side NVIDIA model.
 * ---------------------------------------------------------------
 * Fornece 3 primitivas reutilizáveis para as páginas verticais:
 *   1. `geminiChat`        — chat de triagem clínica com system prompt
 *   2. `geminiAnalyzeImage`— visão (RDT, rótulo de medicamento, etc.)
 *   3. `geminiStructured`  — resposta JSON estruturada (e.g. classificação)
 *
 * The legacy names are retained for existing screens; provider credentials
 * and inference stay on the server through the NVIDIA connector.
 */

import { isNemotronAvailable, nemotronChat } from '@/lib/nemotron';

export interface GeminiMessage {
  role: "user" | "model";
  text: string;
}

export interface GeminiChatOptions {
  systemPrompt?: string;
  temperature?: number;
  maxOutputTokens?: number;
  history?: GeminiMessage[];
}

export interface GeminiStructuredOptions<T> extends GeminiChatOptions {
  models?: string[]; // ordem de preferência de modelos (opcional)
  body?: Record<string, unknown>; // payload bruto opcional
  schema?: Record<string, unknown>; // JSON schema leve (apenas para documentação)
  fallback: T; // valor retornado quando API falha
}

/** Compatibility check used by older screens; the NVIDIA connector is server-side. */
export function isGeminiConfigured(): boolean {
  return isNemotronAvailable();
}

/**
 * 1) Chat de triagem clínica / assistência ao APE / enfermeiro.
 *
 * @example
 * const reply = await geminiChat(
 *   "Paciente 3 anos, febre 39°C, vómitos. Próximo passo?",
 *   { systemPrompt: "És um enfermeiro moçambicano..." }
 * );
 */
export async function geminiChat(
  prompt: string,
  options: GeminiChatOptions = {},
): Promise<string> {
  const {
    systemPrompt,
    temperature = 0.4,
    maxOutputTokens = 600,
    history = [],
  } = options;

  const result = await nemotronChat({
    mode: 'raw',
    systemPrompt,
    userMessage: prompt,
    history: history.map((message) => ({
      role: message.role === 'model' ? 'assistant' : 'user',
      content: message.text,
    })),
    temperature,
    max_tokens: maxOutputTokens,
  });
  return result.text.trim();
}

/**
 * 2) Análise de imagem (RDT positivo/negativo, rótulo de medicamento, etc.).
 * O `file` é convertido para base64 e enviado inline.
 *
 * Retorna um texto descritivo da análise.
 */
export async function geminiAnalyzeImage(
  file: File,
  prompt: string,
  options: Omit<GeminiChatOptions, "history"> = {},
): Promise<string> {
  const { systemPrompt, temperature = 0.2, maxOutputTokens = 400 } = options;
  const base64 = await fileToBase64(file);
  const encoded = base64.split(',')[1];
  if (!encoded) throw new Error('Imagem inválida');
  const result = await nemotronChat({
    mode: 'raw',
    systemPrompt,
    userMessage: prompt,
    images: [{ mime: file.type || 'image/jpeg', b64: encoded }],
    temperature,
    max_tokens: maxOutputTokens,
  });
  return result.text.trim();
}

/**
 * 3) Resposta JSON estruturada.
 * Tenta forçar JSON no prompt e faz parse; em falha retorna `fallback`.
 */
export async function geminiStructured<T>(
  prompt: string,
  options: GeminiStructuredOptions<T>,
): Promise<T> {
  const { fallback, systemPrompt, temperature = 0.2, maxOutputTokens = 400 } = options;
  const enforcedPrompt = `${prompt}\n\nResponde APENAS com JSON válido, sem markdown, sem texto adicional.`;

  try {
    const text = await geminiChat(enforcedPrompt, {
      systemPrompt:
        systemPrompt ??
        "És um assistente que responde sempre em JSON válido.",
      temperature,
      maxOutputTokens,
    });

    // Tenta extrair JSON mesmo se houver markdown envolvente
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return fallback;
    return JSON.parse(jsonMatch[0]) as T;
  } catch {
    return fallback;
  }
}

/**
 * Helpers de System Prompts específicos para cada vertical.
 * Mantém a linha clínica moçambicana (Protocolo MISAU / OMS).
 */
export const GEMINI_SYSTEM_PROMPTS = {
  ape: `És um assistente de triagem para Agentes Polivalentes Elementares (APE) em Moçambique.
Respondes em português de Moçambique, com tom respeitoso e simples.
Tens formação em protocolos MISAU/OMS para malária, TB, HIV, vacinação e saúde materno-infantil.
Sempre que o caso parecer grave, recomendas REFER para a unidade sanitária mais próxima.
Nunca prescreves medicamentos — apenas orientas sobre próximos passos.`,

  tb: `És um assistente do programa TB-DOT em Moçambique.
Ajudas o técnico de saúde a interpretar sintomas, efeitos adversos da medicação e adesão ao tratamento.
Respondes em português moçambicano, conciso (máx 4 frases).
Sempre que houver sinal de alerta (hepatotoxicidade, neuropatia, falência terapêutica), recomendas REFER ao médico.`,

  art: `És um conselheiro de adesão ao tratamento ARV (HIV) em Moçambique.
Ajudas o paciente/técnico a gerir efeitos adversos e a manter adesão.
Respondes em português moçambicano, empático e breve.
NUNCA alteras posologia — apenas reforças a prescrição médica.
Em caso de efeito adverso grave (rash difuso, hepatotoxicidade, acidose láctica), recomendas REFER urgente à unidade sanitária.`,

  malaria: `És um assistente para fluxo de malária em Moçambique.
Ajudas a interpretar resultado de TDR (teste diagnóstico rápido) e a decidir próximo passo (ACT, referência, etc.).
Respondes em português moçambicano, prático e curto.
Sempre que houver sinal de malária grave (convulsões, dificuldade respiratória, prostração), recomandas REFER urgente.`,

  maternal: `És um assistente de saúde materno-infantil em Moçambique.
Ajudas o técnico com dúvidas de pré-natal, sinais de perigo obstétrico e planeamento familiar.
Respondes em português moçambicano, claro e compassivo.
Qualquer sinal de perigo obstétrico (sangramento, convulsões, cefaleia intensa) = REFER urgente à maternidade.`,
} as const;

/**
 * Safe offline response; does not invent a treatment or medication dose.
 */
export function simulateGeminiResponse(prompt: string): string {
  void prompt;
  return 'A inteligência artificial está temporariamente indisponível. Esta resposta não substitui avaliação profissional; se houver sinais graves, procure imediatamente um serviço de urgência.';
}

// ---- util ----

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}
