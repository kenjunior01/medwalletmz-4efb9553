/**
 * Triage Local Fallback — mirror seguro do Edge Function `ai-triage`
 * -----------------------------------------------------------
 * Quando a função de triagem falha, o cliente usa apenas regras locais:
 *
 * This avoids a second provider call after an uncertain failure.
 *
 * Isto garante que a triagem continua a funcionar mesmo se:
 *   - O Edge Function não estiver deployed
 *   - O Edge Function estiver crashando
 *   - O Supabase estiver em manutenção
 *   - the backend is paused or the NVIDIA provider is unavailable
 *
 */

import { geminiChat } from "@/lib/gemini";
import { groqChat, isGroqConfigured } from "@/lib/groq";
import { logger } from '@/lib/logger';
import {
  openRouterChat,
  isOpenRouterConfigured,
} from "@/lib/openrouter";

export interface TriageResult {
  severity: "baixa" | "moderada" | "alta" | "emergência" | string;
  recommendation: string;
  suggested_specialty: string;
  red_flags?: string[];
  _provider?: string;
  _note?: string;
}

interface CountryConfig {
  name: string;
  emergency_phone: string;
  non_emergency_phone?: string;
  dialect: string;
  health_system: string;
}

export const COUNTRY_CONFIGS: Record<string, CountryConfig> = {
  MZ: {
    name: "Moçambique",
    emergency_phone: "117 ou 84 144 (INAS)",
    dialect: "Português de Moçambique",
    health_system: "Hospital Geral ou Centro de Saúde local",
  },
  BR: {
    name: "Brasil",
    emergency_phone: "192 (SAMU)",
    dialect: "Português do Brasil",
    health_system: "UBS, UPA ou Hospital do SUS",
  },
  AO: {
    name: "Angola",
    emergency_phone: "112",
    dialect: "Português de Angola",
    health_system: "Posto de Saúde ou Hospital Público",
  },
  PT: {
    name: "Portugal",
    emergency_phone: "112 (INEM) ou 808 24 24 24 (Saúde 24)",
    dialect: "Português de Portugal",
    health_system: "Centro de Saúde ou Hospital do SNS",
  },
  IN: {
    name: "Índia",
    emergency_phone: "102/108",
    dialect: "English (India)",
    health_system: "Government Hospital or local Clinic",
  },
  GB: {
    name: "United Kingdom",
    emergency_phone: "999 or 112",
    non_emergency_phone: "111 (NHS 111, for urgent medical advice that is not an emergency)",
    dialect: "British English",
    health_system: "NHS 111, your GP, an urgent treatment centre or A&E",
  },
};

function normalizeText(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// =====================================================================
// MOTOR LOCAL DE TRIAGEM (cópia exacta do Edge Function)
// =====================================================================

const EMERGENCY_KEYWORDS = [
  "dificuldade respirar", "nao respiro", "nao consigo respirar", "sem ar", "sufocar", "afogar",
  "dor no peito forte", "aperto no peito", "opressao no peito",
  "convulsao", "convulsoes", "ataque",
  "inconsciente", "desmaio", "desmaiou", "perdeu os sentidos",
  "hemorragia", "sangramento intenso", "sangramento nao para",
  "queimadura grave", "queimadura extensa",
  "acidente", "acidente de via", "atropelamento",
  "avc", "fraqueza num lado", "boca torta", "fala arrastada",
  "anafilaxia", "choque anafilático", "inchaço da garganta",
  "suicidio", "pensamentos suicidas", "auto-mutilação",
  "difficulty breathing", "shortness of breath", "cannot breathe", "cant breathe",
  "severe chest pain", "crushing chest pain", "unconscious", "not waking up",
  "seizure", "heavy bleeding", "bleeding heavily", "bleeding wont stop",
  "stroke symptoms", "face drooping", "slurred speech", "weakness on one side",
  "throat swelling", "anaphylaxis", "suicidal thoughts", "want to kill myself",
  "overdose", "poisoning", "vomiting blood",
];

const HIGH_KEYWORDS = [
  "febre alta", "febre 40", "febre 41", "calafrios intensos",
  "vómitos persistentes", "nauseas e vómitos", "nao consigo comer",
  "dor abdominal forte", "dor na barriga forte", "dor intensa", "dor aguda",
  "sangue na urina", "sangue nas fezes", "fezes pretas",
  "icterícia", "olhos amarelos", "pele amarela",
  "dor lombar intensa", "dor nas costas intensa",
  "tosse com sangue", "hemoptise",
  "rigidez nuca", "nuca rigida", "fotofobia",
  "urina escassa", "sem urina", "anuria",
  "high fever", "persistent vomiting", "severe abdominal pain", "black stools",
  "blood in urine", "blood in stool", "coughing blood", "stiff neck",
  "very little urine", "not passing urine",
];

const MODERATE_KEYWORDS = [
  "febre", "temperatura alta", "calafrios",
  "dor de cabeça", "cefaleia", "enxaqueca",
  "tosse", "tosse seca", "tosse com catarro",
  "dor de garganta", "amigdalite",
  "dor abdominal", "dor na barriga", "dispepsia",
  "diarreia", "diarréia", "fezes liquidas",
  "vómito", "nausea", "náusea",
  "dor articular", "dor nas articulacoes", "artrite",
  "dor muscular", "mialgia",
  "tontura", "vertigem",
  "erupção cutânea", "manchas na pele", "comichão", "coceira",
  "olho vermelho", "conjuntivite",
  "infecção urinária", "ardor ao urinar", "disúria",
  "sangramento", "fluxo anormal",
  "fever", "headache", "migraine", "cough", "sore throat", "abdominal pain",
  "diarrhoea", "diarrhea", "vomiting", "nausea", "joint pain", "muscle pain",
  "dizziness", "rash", "itching", "red eye", "urinary infection", "painful urination",
];

const LOW_KEYWORDS = [
  "cansaço", "fadiga", "sem energia",
  "dor leve", "incomodoo", "pequena dor",
  "espirro", "nariz entupido", "coriza",
  "olho seco", "boca seca",
  "insónia", "insônia", "dormir mal",
  "pergunta", "conselho", "dúvida",
  "mild nasal congestion", "blocked nose", "runny nose", "sneezing", "mild discomfort",
];

function detectSpecialty(text: string): string {
  if (text.includes("chest") || text.includes("heart")) return "Cardiology";
  if (text.includes("child") || text.includes("baby") || text.includes("infant")) return "Paediatrics";
  if (text.includes("pregnan") || text.includes("menstrual")) return "Gynaecology / Obstetrics";
  if (text.includes("skin") || text.includes("rash")) return "Dermatology";
  if (text.includes("eye") || text.includes("vision")) return "Ophthalmology";
  if (text.includes("ear") || text.includes("hearing")) return "Otolaryngology";
  if (text.includes("tooth") || text.includes("gum")) return "Dentistry";
  if (text.includes("mental") || text.includes("depression") || text.includes("anxiety")) return "Mental health";
  if (text.includes("bone") || text.includes("fracture") || text.includes("joint")) return "Orthopaedics";
  if (text.includes("peito") || text.includes("coração") || text.includes("coracao")) return "Cardiologia";
  if (text.includes("crianca") || text.includes("criança") || text.includes("bebe") || text.includes("bebé")) return "Pediatria";
  if (text.includes("mulher") || text.includes("gravida") || text.includes("grávida") || text.includes("menstrua")) return "Ginecologia / Obstetrícia";
  if (text.includes("pele") || text.includes("cutanea") || text.includes("mancha")) return "Dermatologia";
  if (text.includes("olho") || text.includes("visao") || text.includes("visão")) return "Oftalmologia";
  if (text.includes("ouvido") || text.includes("ouvir") || text.includes("surdez")) return "Otorrinolaringologia";
  if (text.includes("dente") || text.includes("gengiva")) return "Odontologia";
  if (text.includes("mente") || text.includes("depressao") || text.includes("ansiedade")) return "Psiquiatria";
  if (text.includes("osso") || text.includes("fractura") || text.includes("fratura") || text.includes("articulacao")) return "Ortopedia";
  return "Clínica Geral";
}

export function localTriage(
  symptoms: string,
  age: number | null,
  duration: string | null,
  config: CountryConfig,
): TriageResult {
  const text = normalizeText(symptoms || "");
  const isUk = config.name === "United Kingdom";
  const pregnancyBleeding = (/(gravida|gravidez|gestante)/.test(text) || /pregnan/.test(text))
    && /(sangramento|sangue|hemorragia|bleeding)/.test(text);

  if (pregnancyBleeding) {
    return {
      severity: "emergência",
      recommendation: isUk
        ? `Heavy bleeding during pregnancy may need immediate medical attention. Call ${config.emergency_phone} now; do not wait for this assessment.`
        : `Sangramento durante a gravidez pode exigir atendimento imediato. Ligue para ${config.emergency_phone} ou dirija-se agora a ${config.health_system}.`,
      suggested_specialty: isUk ? "Emergency care / Obstetrics" : "Urgência / Obstetrícia",
      red_flags: isUk
        ? ["Call 999 or 112 now for immediate danger", "Do not wait for an online assessment"]
        : ["Procure atendimento imediatamente", `Contacte ${config.emergency_phone}`],
    };
  }

  for (const kw of EMERGENCY_KEYWORDS) {
    if (text.includes(normalizeText(kw))) {
      return {
        severity: "emergência",
        recommendation: isUk
          ? `These symptoms may be an emergency. Call ${config.emergency_phone} now. Do not wait for this assessment or travel alone.`
          : `Sintomas sugerem uma emergência médica. Ligue imediatamente para ${config.emergency_phone} ou dirija-se ao serviço de urgência do hospital mais próximo. Não aguarde.`,
        suggested_specialty: isUk ? "Emergency care" : "Urgência / Emergência",
        red_flags: isUk ? [
          "Call 999 or 112 now if there is immediate danger",
          "Do not wait for this online assessment",
        ] : [
          "Procure atendimento médico IMEDIATO",
          `Contacte ${config.emergency_phone}`,
          "Não conduza veículo se sentir tonturas ou fraqueza",
        ],
      };
    }
  }

  for (const kw of HIGH_KEYWORDS) {
    if (text.includes(normalizeText(kw))) {
      return {
        severity: "alta",
        recommendation: isUk
          ? "Seek urgent medical advice from NHS 111 or your GP. Call 999 or 112 if anyone is in immediate danger."
          : `Sintomas exigem avaliação médica rápida (nas próximas 2-6 horas). Dirija-se a ${config.health_system} ou contacte um serviço de urgência. Mantenha-se hidratado.`,
        suggested_specialty: isUk ? "General practice" : "Clínica Geral / Medicina Interna",
        red_flags: isUk ? [
          "Contact NHS 111 for urgent advice when this is not an emergency",
          "Call 999 or 112 for immediate danger",
        ] : [
          "Monitore temperatura e hidratação",
          "Procure atendimento se sintomas piorarem",
          "Não use automedicação sem orientação",
        ],
      };
    }
  }

  if (age !== null && age >= 0 && (age <= 5 || age >= 65)) {
    return {
      severity: "alta",
      recommendation: isUk
        ? "Because age can affect health risks, contact your GP or NHS 111 for advice, particularly if symptoms worsen or you are concerned."
        : `Por ser um grupo de risco (${age <= 5 ? "criança" : "idoso"}), recomendamos avaliação médica nas próximas horas em ${config.health_system}. Não subestime sintomas nestas idades.`,
      suggested_specialty: age <= 14
        ? (isUk ? "Paediatrics" : "Pediatria")
        : (isUk ? "General practice" : "Clínica Geral"),
      red_flags: isUk
        ? ["Seek urgent advice if symptoms worsen or you are concerned"]
        : ["Grupo de risco etário", "Procure avaliação presencial"],
    };
  }

  for (const kw of MODERATE_KEYWORDS) {
    if (text.includes(normalizeText(kw))) {
      const longDuration = duration && (
        /semana|mes|ano|week|month|year/i.test(normalizeText(duration))
      );
      if (longDuration) {
        return {
          severity: "alta",
          recommendation: isUk
            ? `These symptoms have lasted for some time. Contact your GP or NHS 111 for advice on arranging an assessment.`
            : `Sintomas persistem há bastante tempo. Recomendamos consulta médica presencial em ${config.health_system} nas próximas 24-48h para avaliação completa.`,
          suggested_specialty: isUk && detectSpecialty(text) === "Clínica Geral"
            ? "General practice"
            : detectSpecialty(text),
          red_flags: isUk
            ? ["Persistent symptoms should be assessed by a healthcare professional"]
            : ["Duração prolongada aumenta preocupação", "Não adie consulta médica"],
        };
      }
      return {
        severity: "moderada",
        recommendation: isUk
          ? `Consider contacting your GP or NHS 111 for advice, especially if symptoms worsen or you are concerned.`
          : `Sintomas sugerem necessidade de avaliação médica. Agende consulta em ${config.health_system} nas próximas 24-48 horas. Mantenha repouso e hidratação adequada.`,
        suggested_specialty: isUk && detectSpecialty(text) === "Clínica Geral"
          ? "General practice"
          : detectSpecialty(text),
      };
    }
  }

  for (const kw of LOW_KEYWORDS) {
    if (text.includes(normalizeText(kw))) {
      return {
        severity: "baixa",
        recommendation: isUk
          ? "For mild symptoms, monitor how you feel and seek advice from your GP or NHS 111 if they worsen, persist or concern you."
          : `Sintomas leves. Repouso, hidratação e observação. Se persistirem por mais de 3 dias ou piorarem, agende consulta em ${config.health_system}.`,
        suggested_specialty: isUk ? "General practice" : "Clínica Geral",
      };
    }
  }

  return {
    severity: "moderada",
    recommendation: isUk
      ? "We cannot safely assess these symptoms from the information provided. Contact your GP or NHS 111 for advice; call 999 or 112 if anyone is in immediate danger."
      : `Não conseguimos classificar os sintomas com precisão. Recomendamos avaliação em ${config.health_system} nas próximas 24-48h para diagnóstico adequado.`,
    suggested_specialty: isUk ? "General practice" : "Clínica Geral",
  };
}

// =====================================================================
// Compatibility helper routed through the shared NVIDIA client.
// =====================================================================

export async function triageWithGeminiLocal(
  symptoms: string,
  age: number | null,
  duration: string | null,
  config: CountryConfig,
): Promise<TriageResult | null> {
  const system = `És um assistente de triagem médica em ${config.name}. Responde sempre em ${config.dialect}.
Avalia sintomas e devolve APENAS JSON válido com: severity ("baixa"|"moderada"|"alta"|"emergência"), recommendation (texto curto e claro), suggested_specialty (ex: "Clínica Geral", "Pediatria", "Cardiologia"), red_flags (array de strings).
Adapta a tua recomendação ao contexto local: ${config.health_system}.
NUNCA dês diagnóstico definitivo. Em caso de "emergência" recomenda ligar para ${config.emergency_phone} ou ir ao hospital mais próximo.`;

  const userMsg = `Sintomas: ${symptoms}\nIdade: ${age ?? "n/d"}\nDuração: ${duration ?? "n/d"}\nPaís: ${config.name}\n\nDevolde APENAS o JSON.`;

  try {
    const text = await geminiChat(userMsg, {
      systemPrompt: system,
      temperature: 0.3,
      maxOutputTokens: 600,
    });

    // Extrai JSON mesmo se houver markdown envolvente
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]) as Partial<TriageResult>;
    if (!parsed.severity || !parsed.recommendation) return null;

    return {
      severity: parsed.severity,
      recommendation: parsed.recommendation,
      suggested_specialty: parsed.suggested_specialty ?? "Clínica Geral",
      red_flags: parsed.red_flags,
      _provider: "gemini-browser",
    };
  } catch (e) {
    logger.warn("Triage NVIDIA falhou:", { error: e });
    return null;
  }
}

// =====================================================================
// HANDLER PRINCIPAL — chaamdo quando Edge Function falha
// =====================================================================

export async function triageWithGroqLocal(
  symptoms: string,
  age: number | null,
  duration: string | null,
  config: CountryConfig,
): Promise<TriageResult | null> {
  if (!isGroqConfigured()) return null;

  const system = `És um assistente de triagem médica em ${config.name}. Responde sempre em ${config.dialect}.
Avalia sintomas e devolve APENAS JSON válido com: severity ("baixa"|"moderada"|"alta"|"emergência"), recommendation (texto curto e claro), suggested_specialty (ex: "Clínica Geral", "Pediatria", "Cardiologia"), red_flags (array de strings).
Adapta a tua recomendação ao contexto local: ${config.health_system}.
NUNCA dês diagnóstico definitivo. Em caso de "emergência" recomenda ligar para ${config.emergency_phone} ou ir ao hospital mais próximo.`;

  const userMsg = `Sintomas: ${symptoms}\nIdade: ${age ?? "n/d"}\nDuração: ${duration ?? "n/d"}\nPaís: ${config.name}\n\nDevolve APENAS o JSON, sem markdown.`;

  try {
    const text = await groqChat(userMsg, {
      systemPrompt: system,
      temperature: 0.3,
      maxOutputTokens: 600,
      jsonMode: true,
    });

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]) as Partial<TriageResult>;
    if (!parsed.severity || !parsed.recommendation) return null;

    return {
      severity: parsed.severity,
      recommendation: parsed.recommendation,
      suggested_specialty: parsed.suggested_specialty ?? "Clínica Geral",
      red_flags: parsed.red_flags,
      _provider: "groq-browser",
    };
  } catch (e) {
    logger.warn("Triage NVIDIA fallback falhou:", { error: e });
    return null;
  }
}

// =====================================================================
// CAMADA 3: OPENROUTER (gateway multi-modelo)
// =====================================================================

export async function triageWithOpenRouterLocal(
  symptoms: string,
  age: number | null,
  duration: string | null,
  config: CountryConfig,
): Promise<TriageResult | null> {
  if (!isOpenRouterConfigured()) return null;

  const system = `És um assistente de triagem médica em ${config.name}. Responde sempre em ${config.dialect}.
Avalia sintomas e devolve APENAS JSON válido com: severity ("baixa"|"moderada"|"alta"|"emergência"), recommendation (texto curto e claro), suggested_specialty (ex: "Clínica Geral", "Pediatria", "Cardiologia"), red_flags (array de strings).
Adapta a tua recomendação ao contexto local: ${config.health_system}.
NUNCA dês diagnóstico definitivo. Em caso de "emergência" recomenda ligar para ${config.emergency_phone} ou ir ao hospital mais próximo.`;

  const userMsg = `Sintomas: ${symptoms}\nIdade: ${age ?? "n/d"}\nDuração: ${duration ?? "n/d"}\nPaís: ${config.name}\n\nDevolve APENAS o JSON, sem markdown.`;

  try {
    const text = await openRouterChat(userMsg, {
      systemPrompt: system,
      temperature: 0.3,
      maxOutputTokens: 600,
      jsonMode: true,
    });

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]) as Partial<TriageResult>;
    if (!parsed.severity || !parsed.recommendation) return null;

    return {
      severity: parsed.severity,
      recommendation: parsed.recommendation,
      suggested_specialty: parsed.suggested_specialty ?? "Clínica Geral",
      red_flags: parsed.red_flags,
      _provider: "openrouter-browser",
    };
  } catch (e) {
    logger.warn("Triage local OpenRouter falhou:", { error: e });
    return null;
  }
}

// =====================================================================
// HANDLER PRINCIPAL — chamado quando Edge Function falha
// Regras locais only; avoid a second inference after an uncertain failure.
// =====================================================================

export async function triageLocalFallback(
  symptoms: string,
  age: number | null,
  duration: string | null,
  countryCode: string,
): Promise<TriageResult> {
  const config = COUNTRY_CONFIGS[countryCode] || COUNTRY_CONFIGS.GB;

  const localResult = localTriage(symptoms, age, duration, config);
  return {
    ...localResult,
    _provider: "local_rules",
    _note: countryCode === "GB"
      ? "Advanced assessment is temporarily unavailable. This basic safety guidance is not a diagnosis and should be confirmed with a healthcare professional."
      : "A avaliação automática não ficou disponível; esta orientação usa regras locais e deve ser confirmada por um profissional.",
  };
}
