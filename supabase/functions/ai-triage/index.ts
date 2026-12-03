import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createLogger, getRequestId, requestIdHeaders } from '../_shared/log.ts';
import { nvidiaRequest } from '../_shared/nvidia.ts';

interface CountryConfig {
  name: string;
  emergency_phone: string;
  dialect: string;
  health_system: string;
}

const COUNTRY_CONFIGS: Record<string, CountryConfig> = {
  MZ: { name: 'Moçambique', emergency_phone: '117 ou 84 144 (INAS)', dialect: 'Português de Moçambique', health_system: 'Hospital Geral ou Centro de Saúde local' },
  BR: { name: 'Brasil', emergency_phone: '192 (SAMU)', dialect: 'Português do Brasil', health_system: 'UBS, UPA ou Hospital do SUS' },
  AO: { name: 'Angola', emergency_phone: '112', dialect: 'Português de Angola', health_system: 'Posto de Saúde ou Hospital Público' },
  PT: { name: 'Portugal', emergency_phone: '112 (INEM) ou 808 24 24 24 (Saúde 24)', dialect: 'Português de Portugal', health_system: 'Centro de Saúde ou Hospital do SNS' },
  IN: { name: 'Índia', emergency_phone: '102/108', dialect: 'English (India)', health_system: 'Government Hospital or local Clinic' },
};

type Severity = 'baixa' | 'moderada' | 'alta' | 'emergência';
type DataQuality = 'insuficiente' | 'parcial' | 'adequada';

interface TriageResult {
  severity: Severity;
  recommendation: string;
  suggested_specialty: string;
  summary?: string;
  red_flags?: string[];
  self_care?: string[];
  possible_causes?: { name: string; likelihood?: 'baixa' | 'média' | 'alta' }[];
  when_to_seek_help?: string;
  follow_up_questions?: string[];
  information_gaps?: string[];
  data_quality?: DataQuality;
  _provider?: string;
}

interface TriageInput {
  symptoms: string;
  age: number | null;
  duration: string | null;
  temperatureC: number | null;
  painLevel: number | null;
  additionalContext: string;
  country: string;
}

const EMERGENCY_KEYWORDS = [
  'dificuldade respirar', 'nao respiro', 'nao consigo respirar', 'sem ar', 'sufocar', 'afogar', 'falta de ar grave',
  'dor no peito forte', 'aperto no peito', 'opressao no peito', 'convulsao', 'convulsoes',
  'inconsciente', 'desmaio', 'desmaiou', 'perdeu os sentidos', 'hemorragia',
  'sangramento intenso', 'sangramento nao para', 'avc', 'fraqueza num lado', 'boca torta',
  'fala arrastada', 'anafilaxia', 'inchaco da garganta', 'suicidio', 'pensamentos suicidas',
  'auto-mutilacao', 'vomito com sangue', 'sangue nas fezes', 'overdose', 'envenenamento',
];

const HIGH_KEYWORDS = [
  'febre alta', 'febre 40', 'febre 41', 'calafrios intensos', 'vomitos persistentes',
  'nao consigo comer', 'dor abdominal forte', 'dor na barriga forte', 'dor intensa', 'sangue na urina',
  'sangue nas fezes', 'fezes pretas', 'ictericia', 'olhos amarelos', 'pele amarela',
  'dor lombar intensa', 'tosse com sangue', 'rigidez nuca', 'urina escassa', 'sem urina',
];

const MODERATE_KEYWORDS = [
  'febre', 'temperatura alta', 'calafrios', 'dor de cabeca', 'cefaleia', 'enxaqueca',
  'tosse', 'dor de garganta', 'amigdalite', 'dor abdominal', 'dor na barriga', 'diarreia',
  'vomito', 'nausea', 'dor articular', 'dor muscular', 'tontura', 'vertigem', 'erupcao cutanea',
  'manchas na pele', 'comichao', 'coceira', 'olho vermelho', 'conjuntivite', 'infeccao urinaria',
  'ardor ao urinar', 'sangramento',
];

function normalizeText(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function detectSpecialty(text: string): string {
  const value = normalizeText(text);
  if (value.includes('peito') || value.includes('coracao')) return 'Cardiologia';
  if (value.includes('crianca') || value.includes('bebe') || value.includes('lactente')) return 'Pediatria';
  if (value.includes('gravida') || value.includes('menstrua') || value.includes('gestacao')) return 'Ginecologia / Obstetrícia';
  if (value.includes('pele') || value.includes('cutanea') || value.includes('mancha')) return 'Dermatologia';
  if (value.includes('olho') || value.includes('visao')) return 'Oftalmologia';
  if (value.includes('ouvido') || value.includes('surdez')) return 'Otorrinolaringologia';
  if (value.includes('dente') || value.includes('gengiva')) return 'Odontologia';
  if (value.includes('mente') || value.includes('depressao') || value.includes('ansiedade')) return 'Saúde Mental';
  if (value.includes('osso') || value.includes('fratura') || value.includes('articulacao')) return 'Ortopedia';
  if (value.includes('urina') || value.includes('rim') || value.includes('bexiga')) return 'Urologia / Nefrologia';
  if (value.includes('estomago') || value.includes('intestino')) return 'Gastroenterologia';
  return 'Clínica Geral';
}

function localTriage(
  symptoms: string,
  age: number | null,
  duration: string | null,
  config: CountryConfig,
  temperatureC: number | null = null,
  painLevel: number | null = null,
): TriageResult {
  const text = normalizeText(symptoms);
  const pregnancyBleeding = /(gravida|gravidez|gestante)/.test(text) && /(sangramento|sangue|hemorragia)/.test(text);

  if (pregnancyBleeding || EMERGENCY_KEYWORDS.some((keyword) => text.includes(normalizeText(keyword)))) {
    return {
      severity: 'emergência',
      recommendation: `Os sinais descritos podem exigir ajuda imediata. Ligue para ${config.emergency_phone} ou dirija-se agora ao serviço de urgência mais próximo. Não espere pela triagem online.`,
      suggested_specialty: 'Urgência / Emergência',
      red_flags: ['Procure atendimento médico imediato', `Contacte ${config.emergency_phone}`, 'Peça a alguém para acompanhar a pessoa'],
      data_quality: 'parcial',
    };
  }

  if ((temperatureC !== null && temperatureC >= 40) || (painLevel !== null && painLevel >= 9) || HIGH_KEYWORDS.some((keyword) => text.includes(normalizeText(keyword)))) {
    return {
      severity: 'alta',
      recommendation: `Procure avaliação médica presencial nas próximas horas em ${config.health_system}. Se houver piora ou surgir um sinal de emergência, vá imediatamente à urgência.`,
      suggested_specialty: 'Clínica Geral / Medicina Interna',
      red_flags: ['Monitore a evolução dos sintomas', 'Procure atendimento urgente se piorarem'],
      data_quality: 'parcial',
    };
  }

  if (age !== null && (age <= 5 || age >= 65)) {
    return {
      severity: 'alta',
      recommendation: `Por se tratar de um grupo etário mais vulnerável, recomendamos avaliação presencial nas próximas horas em ${config.health_system}.`,
      suggested_specialty: age <= 14 ? 'Pediatria' : 'Clínica Geral',
      red_flags: ['Idade aumenta a necessidade de avaliação cuidadosa', 'Procure atendimento se os sintomas piorarem'],
      data_quality: 'parcial',
    };
  }

  const longDuration = duration !== null && /(semana|mes|ano)/i.test(normalizeText(duration));
  if (MODERATE_KEYWORDS.some((keyword) => text.includes(normalizeText(keyword)))) {
    return {
      severity: longDuration ? 'alta' : 'moderada',
      recommendation: longDuration
        ? `Como os sintomas persistem, marque uma avaliação presencial em ${config.health_system} nas próximas 24–48 horas.`
        : `Marque uma avaliação em ${config.health_system} nas próximas 24–48 horas; procure urgência se os sintomas piorarem.`,
      suggested_specialty: detectSpecialty(symptoms),
      red_flags: longDuration ? ['A persistência merece avaliação presencial'] : [],
      data_quality: 'parcial',
    };
  }

  return {
    severity: 'moderada',
    recommendation: `Não há informação suficiente para classificar os sintomas com segurança. Procure avaliação em ${config.health_system} nas próximas 24–48 horas.`,
    suggested_specialty: detectSpecialty(symptoms),
    data_quality: 'insuficiente',
    information_gaps: ['Descreva melhor os sintomas, quando começaram e se estão a piorar.'],
  };
}

function optionalNumber(value: unknown, min: number, max: number, integer = false): number | null | undefined {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
  if (!Number.isFinite(parsed) || parsed < min || parsed > max || (integer && !Number.isInteger(parsed))) return undefined;
  return parsed;
}

function cleanList(value: unknown, maxItems = 5): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 240)).slice(0, maxItems);
}

function extractText(content: unknown): string {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content.map((part) => part && typeof part === 'object' && 'text' in part ? String(part.text) : '').join('').trim();
  }
  return '';
}

async function triageWithNvidia(input: TriageInput, config: CountryConfig): Promise<TriageResult | null> {
  const system = `És um sistema de triagem clínica de apoio em ${config.name}. Responde sempre em ${config.dialect}.
Não és médico, não fazes diagnóstico e não substituis avaliação presencial. Usa apenas os dados fornecidos; nunca inventes sinais vitais, antecedentes ou sintomas.
Prioriza segurança: se houver sinal de emergência, recomenda atendimento imediato e ${config.emergency_phone}. Considera idade muito baixa/avançada, gravidez, doenças crónicas, imunidade reduzida, febre medida e dor intensa ao decidir urgência. Se faltarem dados, assume incerteza e faz até 3 perguntas úteis.
Não recomendes medicamentos, doses, antibióticos ou alterações de tratamento. Cuidados em casa apenas quando o risco for baixo/moderado e sem atrasar procura de ajuda.
Adapta o destino ao sistema local (${config.health_system}). Hipóteses são possibilidades educativas, nunca diagnósticos.
Devolve APENAS JSON válido com: severity (baixa|moderada|alta|emergência), recommendation, suggested_specialty, summary, red_flags (array), self_care (array), possible_causes (array de {name, likelihood: baixa|média|alta}), when_to_seek_help, follow_up_questions (array), information_gaps (array), data_quality (insuficiente|parcial|adequada).`;

  const response = await nvidiaRequest('chat/completions', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: JSON.stringify({
      model: 'nvidia/nemotron-3-ultra-550b-a55b',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: `Avalia este caso de triagem:\n${JSON.stringify(input)}` },
      ],
      temperature: 0.1,
      max_tokens: 1800,
      stream: false,
    }),
  });
  if (!response.ok) return null;

  const payload = await response.json();
  const rawText = extractText((payload as { choices?: Array<{ message?: { content?: unknown } }> })?.choices?.[0]?.message?.content);
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
  } catch {
    return null;
  }

  const allowedSeverities = new Set<Severity>(['baixa', 'moderada', 'alta', 'emergência']);
  if (!allowedSeverities.has(parsed.severity as Severity) || typeof parsed.recommendation !== 'string' || typeof parsed.suggested_specialty !== 'string') return null;

  const causes = Array.isArray(parsed.possible_causes) ? parsed.possible_causes
    .filter((cause): cause is Record<string, unknown> => !!cause && typeof cause === 'object')
    .slice(0, 4)
    .map((cause) => ({
      name: typeof cause.name === 'string' ? cause.name.trim().slice(0, 160) : '',
      likelihood: ['baixa', 'média', 'alta'].includes(String(cause.likelihood)) ? cause.likelihood as 'baixa' | 'média' | 'alta' : undefined,
    }))
    .filter((cause) => cause.name) : [];

  const severity = parsed.severity as Severity;
  return {
    severity,
    recommendation: parsed.recommendation.trim().slice(0, 700),
    suggested_specialty: parsed.suggested_specialty.trim().slice(0, 100),
    summary: typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 400) : undefined,
    red_flags: cleanList(parsed.red_flags),
    self_care: severity === 'baixa' || severity === 'moderada' ? cleanList(parsed.self_care, 6) : [],
    possible_causes: causes,
    when_to_seek_help: typeof parsed.when_to_seek_help === 'string' ? parsed.when_to_seek_help.trim().slice(0, 300) : undefined,
    follow_up_questions: cleanList(parsed.follow_up_questions, 3),
    information_gaps: cleanList(parsed.information_gaps, 5),
    data_quality: ['insuficiente', 'parcial', 'adequada'].includes(String(parsed.data_quality)) ? parsed.data_quality as DataQuality : 'parcial',
    _provider: 'nvidia_nim',
  };
}

function jsonResponse(body: unknown, status: number, headers: HeadersInit): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const requestId = getRequestId(req, 'ai-triage');
  const logger = createLogger('ai-triage', requestId);
  const jsonHeaders = { ...corsHeaders, ...requestIdHeaders(requestId), 'Content-Type': 'application/json' };

  if (req.method !== 'POST') return jsonResponse({ error: 'POST obrigatório', request_id: requestId }, 405, jsonHeaders);

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse({ error: 'Pedido inválido', request_id: requestId }, 400, jsonHeaders);
    }

    const record = body as Record<string, unknown>;
    const symptoms = typeof record.symptoms === 'string' ? record.symptoms.trim() : '';
    if (symptoms.length < 3 || symptoms.length > 2000) {
      return jsonResponse({ error: 'Descreva os sintomas (3 a 2000 caracteres)', request_id: requestId }, 400, jsonHeaders);
    }

    const age = optionalNumber(record.age, 0, 120, true);
    const temperatureC = optionalNumber(record.temperatureC, 30, 45);
    const painLevel = optionalNumber(record.painLevel, 0, 10, true);
    if (age === undefined || temperatureC === undefined || painLevel === undefined) {
      return jsonResponse({ error: 'Idade, temperatura ou intensidade da dor fora do intervalo permitido', request_id: requestId }, 400, jsonHeaders);
    }

    const duration = typeof record.duration === 'string' ? record.duration.trim().slice(0, 160) || null : null;
    const additionalContext = typeof record.additionalContext === 'string' ? record.additionalContext.trim().slice(0, 1200) : '';
    const country = typeof record.country === 'string' && Object.hasOwn(COUNTRY_CONFIGS, record.country) ? record.country : 'MZ';
    const config = COUNTRY_CONFIGS[country];
    const input: TriageInput = { symptoms, age, duration, temperatureC, painLevel, additionalContext, country };
    const emergencyText = [
      symptoms,
      additionalContext,
      temperatureC !== null && temperatureC >= 40 ? 'febre alta' : '',
      painLevel !== null && painLevel >= 9 ? 'dor intensa' : '',
    ].filter(Boolean).join(' ');
    logger.info('Triagem iniciada', { country, age, duration, symptomsLength: symptoms.length, hasAdditionalContext: Boolean(additionalContext) });

    const localResult = localTriage(emergencyText, age, duration, config, temperatureC, painLevel);
    if (localResult.severity === 'emergência') {
      logger.warn('Sinal de emergência determinístico', { country });
      return jsonResponse({ ...localResult, _provider: 'local_rules', _request_id: requestId }, 200, jsonHeaders);
    }

    try {
      const aiResult = await triageWithNvidia(input, config);
      if (aiResult) {
        logger.info('Triagem concluída via NVIDIA NIM', { country, severity: aiResult.severity });
        return jsonResponse({ ...aiResult, _request_id: requestId }, 200, jsonHeaders);
      }
      logger.warn('NVIDIA não devolveu uma avaliação válida; usando regras locais');
    } catch (error) {
      logger.warn('NVIDIA indisponível; usando regras locais', { error: error instanceof Error ? error.message : 'erro desconhecido' });
    }

    const result = localTriage(emergencyText || symptoms, age, duration, config, temperatureC, painLevel);
    return jsonResponse({
      ...result,
      _provider: 'local_rules',
      _note: 'A avaliação automática não ficou disponível; esta orientação usa regras locais e deve ser confirmada por um profissional.',
      _request_id: requestId,
    }, 200, jsonHeaders);
  } catch (error) {
    logger.error('Erro na triagem', error);
    return jsonResponse({ error: 'Não foi possível concluir a triagem', request_id: requestId }, 500, jsonHeaders);
  }
});