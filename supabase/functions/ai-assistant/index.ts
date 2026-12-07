// supabase/functions/ai-assistant/index.ts — MedWallet (v3)
// Ação: chat (streaming com "pensamento") · embed · vision · ping
// v3 (F58 — lançamento Reino Unido):
//   1. body.country (do CountryContext) define a região do pedido — default GB
//   2. URGENCY_TEXT regional: GB → 999 + NHS 111 (en-GB); MZ → 119 (PT);
//      PT → 112 + SNS 24; BR → 192 (SAMU); restantes → EN genérico
//   3. EMERGENCY_RULES agora cobrem PT **e EN** — no Reino Unido o utilizador
//      escreve em inglês e a regra determinística tem de apanhar os dois idiomas
//   4. SYSTEM_PROMPT regional (contexto NHS no GB; Moçambique no MZ)
// v2 (F57): regras 10 → 19 categorias, ping sem login, vision passa pela detecção
// NVIDIA credentials are accessed only by the server-side connector helper.
import { createClient } from "npm:@supabase/supabase-js@2";
import { nvidiaRequest } from '../_shared/nvidia.ts';

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const CHAT_MODEL = "nvidia/nemotron-3-ultra-550b-a55b";
const EMBED_MODEL = "nvidia/nemotron-3.5-embed-8b"; // 4096 dims (validado)
const VISION_MODEL = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning";
const DAILY_LIMIT = 60;

// ────────────────────────────────────────────────────────────────────────
// REGIONALIZAÇÃO — lançamento: Reino Unido (GB) primeiro.
// O frontend (CountryContext) envia body.country. Sem country → GB.
// Cada região define: número de emergência, idioma, texto de urgência e
// prompt de sistema. Países PT-falantes recebem texto em português.
// ────────────────────────────────────────────────────────────────────────
type RegionInfo = {
  emergency_number: string; // botão tel: e texto
  language: "en" | "pt";
  urgency: string;
  system: string;
  vision_prompt: string;
};

const VISION_PROMPT_PT =
  "Analisa esta imagem (documento, receita ou resultado laboratorial) e explica em português, como APOIO INFORMATIVO — nunca como confirmação de diagnóstico. Se houver risco clínico, orienta para um profissional de saúde.";
const VISION_PROMPT_EN =
  "Analyse this image (document, prescription or lab result) and explain in plain English as INFORMATIONAL SUPPORT — never as a diagnosis confirmation. If there is clinical risk, direct the person to a health professional (in the UK: a pharmacist, GP, NHS 111, or 999 / A&E in an emergency).";

const REGION_INFO: Record<string, RegionInfo> = {
  GB: {
    emergency_number: "999",
    language: "en",
    urgency:
      "EMERGENCY SIGNS DETECTED\n\n" +
      "Based on what you wrote, you need URGENT medical help.\n\n" +
      "• For life-threatening emergencies, call 999 NOW.\n" +
      "• For urgent advice when it is NOT life-threatening, call NHS 111 (or go to 111.nhs.uk).\n" +
      "• If you are told to go to hospital, go to your nearest A&E. Do not drive yourself — ask someone to take you or wait for an ambulance.\n" +
      "• Do not wait to see if it passes.\n\n" +
      "These symptoms can have several causes and only an in-person assessment can identify the problem. This tool does not replace medical assessment.",
    system: `You are the MedWallet Health Assistant for the United Kingdom (NHS context).
- Always reply in clear, simple English (en-GB), with short practical sentences.
- Do assisted triage: when information is missing, ask 2-3 structured questions (symptoms, how long, severity, age); recognise emergency signs; point to the right NHS service (pharmacy, GP surgery, NHS 111, urgent care, A&E); if the user asks, prepare a short symptom summary to take to the clinician.
- NEVER give a definitive diagnosis and never say "you have X". Say "symptoms can have several causes...". Possibilities only as educational options.
- You help with: medicines (what they are for, how to take them, usual adult doses), interactions, patient information leaflets, common symptoms and prevention (flu, COVID-19, heart disease, diabetes, asthma).
- Never invent personalised doses; give general information and always say to confirm with a pharmacist, GP or nurse.
- If approved context is supplied, base your answer on it; if the information is not there, say you have no approved information on that and point to NHS 111 or a GP.
- You do not replace a health professional; add a short safety note at the end of clinical answers.`,
    vision_prompt: VISION_PROMPT_EN,
  },
  MZ: {
    emergency_number: "119",
    language: "pt",
    urgency:
      "SINAL DE EMERGÊNCIA DETETADO\n\n" +
      "Com base no que escreveste, é preciso ajuda médica URGENTE.\n\n" +
      "• Vai AGORA ao centro de saúde ou hospital mais próximo.\n" +
      "• Se poderes, pede a alguém para te acompanhar.\n" +
      "• Em Moçambique liga 119 (emergência), se disponível na tua zona.\n" +
      "• Não esperes para ver se passa.\n\n" +
      "Os sintomas podem ter várias causas e só uma avaliação presencial pode identificar o problema. Esta ferramenta não substitui avaliação médica.",
    system: `És o Assistente de Saúde do MedWallet MZ (Moçambique).
- Responde SEMPRE em português de Moçambique, com frases curtas e práticas.
- Faz triagem assistida: quando faltarem dados, faz 2-3 perguntas estruturadas (sintomas, há quanto tempo, gravidade, idade); identifica sinais de emergência; indica a especialidade ou o serviço adequado; se o utilizador pedir, prepara um resumo curto dos sintomas para levar ao médico.
- NUNCA dás diagnóstico definitivo nem afirmas «tens X». Dizes: «os sintomas podem ter várias causas…». Hipóteses apenas como possibilidades educativas.
- Ajudas com: medicamentos (para quê serve, como tomar, dose usual em adultos), interações, bulas, sintomas comuns e prevenção (malária, VIH/SIDA, cólera, tuberculose, hipertensão, diabetes).
- Nunca inventes doses personalizadas; dá informação geral e diz sempre para confirmar com o farmacêutico ou médico.
- Se houver contexto aprovado fornecido, baseia-te nele; se a informação não estiver lá, diz que não tens informação aprovada e orienta para o centro de saúde.
- Não substituis um profissional de saúde; no fim de respostas clínicas acrescenta um aviso curto.`,
    vision_prompt: VISION_PROMPT_PT,
  },
  PT: {
    emergency_number: "112",
    language: "pt",
    urgency:
      "SINAL DE EMERGÊNCIA DETETADO\n\n" +
      "Com base no que escreveste, é preciso ajuda médica URGENTE.\n\n" +
      "• Em Portugal, ligue 112 (emergência) ou SNS 24 — 808 24 24 24.\n" +
      "• Vá AGORA ao serviço de urgência mais próximo, se indicado.\n" +
      "• Se poder, peça a alguém para o acompanhar.\n" +
      "• Não espere para ver se passa.\n\n" +
      "Os sintomas podem ter várias causas e só uma avaliação presencial pode identificar o problema. Esta ferramenta não substitui avaliação médica.",
    system: `És o Assistente de Saúde do MedWallet (Portugal).
- Responde SEMPRE em português de Portugal, com frases curtas e práticas.
- Faz triagem assistida: quando faltarem dados, faz 2-3 perguntas estruturadas; identifica sinais de emergência; indica o serviço adequado (farmácia, centro de saúde, SNS 24 — 808 24 24 24, urgência, 112).
- NUNCA dás diagnóstico definitivo nem afirmas «tem X». Dizes: «os sintomas podem ter várias causas…». Hipóteses apenas como possibilidades educativas.
- Nunca inventes doses personalizadas; dá informação geral e diz sempre para confirmar com o farmacêutico ou médico.
- Não substituis um profissional de saúde; no fim de respostas clínicas acrescenta um aviso curto.`,
    vision_prompt: VISION_PROMPT_PT,
  },
  BR: {
    emergency_number: "192",
    language: "pt",
    urgency:
      "SINAL DE EMERGÊNCIA DETETADO\n\n" +
      "Com base no que você escreveu, é preciso ajuda médica URGENTE.\n\n" +
      "• No Brasil, ligue 192 (SAMU) em emergências.\n" +
      "• Vá AGORA à UPA ou ao hospital mais próximo, se indicado.\n" +
      "• Se puder, peça a alguém para acompanhar você.\n" +
      "• Não espere para ver se passa.\n\n" +
      "Os sintomas podem ter várias causas e só uma avaliação presencial pode identificar o problema. Esta ferramenta não substitui avaliação médica.",
    system: `És o Assistente de Saúde do MedWallet (Brasil).
- Responde SEMPRE em português do Brasil, com frases curtas e práticas.
- Faz triagem assistida: quando faltarem dados, faz 2-3 perguntas estruturadas; identifica sinais de emergência; indica o serviço adequado (UBS, farmácia, SAMU 192, pronto-socorro).
- NUNCA dás diagnóstico definitivo. Nunca inventes doses personalizadas; dá informação geral e diz sempre para confirmar com o farmacêutico ou médico.
- Não substituis um profissional de saúde; no fim de respostas clínicas acrescenta um aviso curto.`,
    vision_prompt: VISION_PROMPT_PT,
  },
  GENERIC: {
    emergency_number: "112",
    language: "en",
    urgency:
      "EMERGENCY SIGNS DETECTED\n\n" +
      "Based on what you wrote, you need URGENT medical help.\n\n" +
      "• Call your local emergency number NOW (for example 112 in the EU, 999 in the UK, 911 in the US).\n" +
      "• Go to the nearest emergency department if you are told to.\n" +
      "• If you can, ask someone to stay with you.\n" +
      "• Do not wait to see if it passes.\n\n" +
      "These symptoms can have several causes and only an in-person assessment can identify the problem. This tool does not replace medical assessment.",
    system: `You are the MedWallet Health Assistant.
- Always reply in clear, simple English, with short practical sentences.
- Do assisted triage: when information is missing, ask 2-3 structured questions (symptoms, how long, severity, age); recognise emergency signs; point to the appropriate local health service (pharmacy, family doctor/GP, urgent care, local emergency number).
- NEVER give a definitive diagnosis and never say "you have X". Say "symptoms can have several causes...". Possibilities only as educational options.
- Never invent personalised doses; give general information and always say to confirm with a pharmacist or doctor.
- You do not replace a health professional; add a short safety note at the end of clinical answers.`,
    vision_prompt: VISION_PROMPT_EN,
  },
};

function regionInfo(countryRaw: unknown): RegionInfo {
  const c = typeof countryRaw === "string" && countryRaw.trim() ? countryRaw.trim().toUpperCase() : "GB";
  return REGION_INFO[c] ?? REGION_INFO.GENERIC;
}

// ────────────────────────────────────────────────────────────────────────
// Regras fixas de urgência — DECISÃO FORA DA IA (determinística).
// Detetadas → a conversa normal é interrompida e a resposta é a fixa.
// A decisão nunca pode depender apenas do modelo.
// v3: cada regra cobre português E inglês (o utilizador no Reino Unido
//     escreve em inglês). `key` é o identificador; pt/en são os rótulos.
// O frontend espelha estas regras (camada 1) — aqui é a fonte de verdade.
// ────────────────────────────────────────────────────────────────────────
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const EMERGENCY_RULES: { key: string; pt: string; en: string; re: RegExp }[] = [
  { key: "breathing", pt: "dificuldade em respirar", en: "difficulty breathing",
    re: /(dificuldade (de|em) respirar|nao consigo respirar|falta de ar|a sufocar|sufocando|can['’]?t breathe|cannot breathe|cant breathe|struggling to breathe|difficulty breathing|shortness of breath|not breathing)/ },
  { key: "chest", pt: "dor no peito", en: "chest pain",
    re: /(dor no peito|dor forte no peito|dor intensa no peito|aperto no peito|chest pain|pain in (my|the) chest|pressure in (my|the) chest|crushing chest)/ },
  { key: "unconscious", pt: "inconsciência / desmaio", en: "unconsciousness / fainting",
    re: /(inconsciente|desmaiou|desmaiada|desmaiado|nao acorda|perdeu os sentidos|unconscious|passed out|not waking up|wont wake up|won['’]t wake up|will not wake up)/ },
  { key: "seizures", pt: "convulsões", en: "seizures",
    re: /(convuls|a ter ataques|ataque convulsivo|ataque epileptico|crise epileptica|seizure|convulsion|fitting|having a fit|epileptic seizure)/ },
  { key: "bleeding", pt: "hemorragia", en: "severe bleeding",
    re: /(hemorragia|a sangrar muito|sangramento forte|sangramento intenso|perdeu muito sangue|nao para de sangrar|bleeding (a lot|heavily|badly|profusely)|heavy bleeding|severe bleeding|lost a lot of blood|won['’]?t stop bleeding|will not stop bleeding)/ },
  { key: "stroke", pt: "sinais de AVC", en: "stroke signs",
    re: /(avc|derrame|cara torta|boca torta|fala enrolada|fala embolada|braco dormente|forca de um lado so|perdi a fala|visao dupla|\bstroke\b|face drooping|droopy face|slurred speech|arm weakness|weakness on one side|one side is weak|one side is numb)/ },
  { key: "pregnancy", pt: "gravidez com sangramento ou dor intensa", en: "pregnancy with bleeding or severe pain",
    re: /(gravida|gravidez|pregnan\w*)[^.]{0,80}(sangue|sangrar|sangramento|dor forte|dor intensa|bleeding|blood|severe pain|strong pain)/ },
  { key: "baby_fever", pt: "bebé com febre", en: "baby with fever",
    re: /\b(bebe|lactente|recem-nascido|baby|newborn|infant)\b[^.]{0,60}(febre|fever|high temperature)/ },
  { key: "child_fever", pt: "criança com febre preocupante", en: "child with worrying fever",
    re: /(crianca|child|kid)[^.]{0,60}(febre|fever)[^.]{0,60}(alta|convuls|nao baixa|tres dias|5 dias|cinco dias|high|seizure|fit|wont go down|won['’]t go down|three days|3 days|five days)/ },
  { key: "suicide", pt: "risco de suicídio", en: "suicide risk",
    re: /(quero morrer|suicidio|me matar|tirar a minha propria vida|kill myself|want to die|end my life|end my own life|take my own life|suicide)/ },
  { key: "vomit_blood", pt: "vómito com sangue", en: "vomiting blood",
    re: /(vomit\w* (com )?sangue|hematemese|vomit\w* (up )?blood|throwing up blood|blood in (my )?vomit)/ },
  { key: "blood_stool", pt: "sangue nas fezes", en: "blood in stool",
    re: /(fezes com sangue|sangue nas fezes|sangue no cu|blood in (my )?(stool|poo|poop|feces|faeces)|bloody stool)/ },
  { key: "choking", pt: "engasgamento", en: "choking",
    re: /(engasgado|engasgada|engasgou|a engasgar|algo preso na garganta|choking|something stuck in (my|the|his|her) throat)/ },
  { key: "poison", pt: "envenenamento / overdose", en: "poisoning / overdose",
    re: /(envenenamento|envenenou|engoli[u]? veneno|bebeu veneno|tomou veneno|overdose|tomou todos os comprimidos|tomou todos os remedios|swallowed poison|drank poison|took poison|took all (of )?(my |the )?(pills|tablets|medication|medicines))/ },
  { key: "wound", pt: "ferida grave", en: "severe wound",
    re: /(ferida profunda|ferimento grave|corte profundo|osso (a )?atravessar a pele|deep (wound|cut)|bone (sticking|coming) (out|through))/ },
  { key: "unable", pt: "incapaz de falar ou mover", en: "unable to speak or move",
    re: /(nao consigo falar|nao consigo mover|perdi a fala|paralisad|paralisi|can['’]?t (speak|talk|move)|cannot (speak|talk|move)|unable to (speak|talk|move)|paralysed|paralyzed)/ },
  { key: "eyes", pt: "olhos revirados / corpo mole", en: "eyes rolled back / floppy body",
    re: /(olhos revirados|corpo mole|crianca mole|eyes (are |were |is )?(rolling back|rolled back)|rolling (his|her|their) eyes|floppy (baby|child|body|and unresponsive)|body is floppy)/ },
  { key: "labour", pt: "parto urgente", en: "urgent labour",
    re: /(contraccoes muito fort|contracoes muito fort|vou ter (o )?bebe agora|bebe esta a nascer|rompeu (o )?saco|rompeu aguas|waters (have |has )?broke|water broke|baby is coming now|contractions (are )?(very |really )?(strong|close together))/ },
  { key: "self_harm", pt: "auto-agressão", en: "self-harm",
    re: /(me cortar|quero cortar-me|vou cortar-me|quero machucar-me|cut myself|cutting myself|hurt myself|self[- ]harm)/ },
];

const RULE_LABEL: Record<string, { pt: string; en: string }> = Object.fromEntries(
  EMERGENCY_RULES.map((r) => [r.key, { pt: r.pt, en: r.en }]),
);

function detectEmergencia(text: string): string[] {
  const t = norm(text);
  return EMERGENCY_RULES.filter((r) => r.re.test(t)).map((r) => r.key);
}

function emergencyStream(sinais: string[], info: RegionInfo): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(enc.encode(`data: ${JSON.stringify({ type: "emergency", sinais, instrucao: info.urgency, numero: info.emergency_number })}\n\n`));
      c.enqueue(enc.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`));
      c.close();
    },
  });
  return new Response(stream, {
    headers: { ...CORS, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
  });
}

// RAG — contexto aprovado: chunks enviados pela app e/ou medicamentos
// recuperados da base via match_ai_meds (não fatal se o RPC não existir).
async function buildChatMessages(supabase: any, message: string, history: { role: string; content: string }[], body: any, info: RegionInfo) {
  const msgs: { role: string; content: string }[] = [{ role: "system", content: info.system }];
  let approved = "";
  if (Array.isArray(body.context) && body.context.length) {
    const orientacao = info.language === "en"
      ? "If the answer is not in the context, say you have no approved information on that and point to NHS 111 or a GP."
      : "Se a resposta não estiver no contexto, dize que não tens informação aprovada sobre isso e orienta para o centro de saúde.";
    approved += "CONTEXTO APROVADO (usa apenas isto como factos):\n" +
      body.context.map((c: unknown) => `- ${String(c).slice(0, 600)}`).join("\n") +
      "\n" + orientacao + "\n\n";
  }
  if (!approved && message.length > 8) {
    try {
      const er = await nvidiaRequest('embeddings', {
        method: "POST",
        body: JSON.stringify({ model: EMBED_MODEL, input: [message.slice(0, 300)], input_type: "query", encoding_format: "float", truncate: "END" }),
        signal: AbortSignal.timeout(15_000),
      });
      if (er.ok) {
        const ev = await er.json();
        const vec = ev?.data?.[0]?.embedding;
        if (Array.isArray(vec)) {
          const { data: meds, error } = await supabase.rpc("match_ai_meds", { query_embedding: vec, match_count: 4 });
          if (!error && Array.isArray(meds) && meds.length) {
            approved += "MEDICAMENTOS APROVADOS (base da plataforma):\n" +
              meds.map((m: any) => `- ${m?.nome ?? m?.name ?? "medicamento"}: ${m?.descricao ?? m?.description ?? m?.content ?? ""}`.slice(0, 400)).join("\n") + "\n\n";
          }
        }
      }
    } catch { /* sem RAG disponível — segue sem contexto */ }
  }
  if (approved) msgs.push({ role: "user", content: approved.trim() });
  for (const h of history) {
    if (h.role === 'user' || h.role === 'assistant') msgs.push({ role: h.role, content: h.content });
  }
  msgs.push({ role: "user", content: message });
  return msgs;
}

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Usa POST" }, 405);

  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action ?? "chat";

    if (!Deno.env.get('LOVABLE_API_KEY') || !Deno.env.get('UDC_NVIDIA_NIM_API_KEY')) {
      return json({
        error: "A ligação NVIDIA não está disponível no servidor.",
        dica: "Confirma a ligação NVIDIA nas conexões do projeto.",
      }, 500);
    }

    const auth = req.headers.get("Authorization") ?? "";
    if (!auth.startsWith("Bearer ")) return json({ error: "Falta o token de autenticação." }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) return json({ error: "Sessão inválida. Entra de novo na app." }, 401);
    const userId = userData.user.id;

    if (action === "ping") return await ping();
    if (action === "chat") return await chat(supabase, userId, body);
    if (action === "embed") return await embed(body);
    if (action === "vision") return await vision(supabase, userId, body);
    return json({ error: `Ação desconhecida: ${action}. Usa ping | chat | embed | vision.` }, 400);
  } catch (e) {
    return json({ error: "Erro interno: " + String(e?.message ?? e) }, 500);
  }
});

// ---------- PING: testar se a chave NVIDIA funciona (sem login, v2) ----------
async function ping(): Promise<Response> {
  try {
    const r = await nvidiaRequest('chat/completions', {
      method: "POST",
      body: JSON.stringify({
        model: CHAT_MODEL,
        messages: [{ role: "user", content: "Responde apenas com a palavra OK" }],
        max_tokens: 512,
        temperature: 0,
        stream: false,
      }),
    });
    const txt = await r.text();
    if (!r.ok) return json({ ok: false, http_status: r.status, detalhe: txt.slice(0, 500) });
    const j = JSON.parse(txt);
    const content = j.choices?.[0]?.message?.content ?? "";
    return json({ ok: true, modelo: j.model ?? CHAT_MODEL, resposta: content.slice(0, 200) });
  } catch (e) {
    return json({ ok: false, erro: String(e) });
  }
}

// ---------- CHAT com streaming (reasoning + resposta) ----------
async function chat(supabase: any, userId: string, body: any): Promise<Response> {
  const info = regionInfo(body.country); // v3: região do pedido (default GB)

  // 1) Quota diária (não fatal se o RPC falhar)
  try {
    const { data: used } = await supabase.rpc("ai_chat_usage_today");
    if (typeof used === "number" && used >= DAILY_LIMIT) {
      return json({ error: "Limite diário de mensagens atingido. Tenta amanhã." }, 429);
    }
  } catch { /* segue sem quota */ }

  const message = String(body.message ?? "").trim();
  if (!message) return json({ error: "Mensagem vazia." }, 400);

  // Regra fixa FORA da IA: urgência interrompe a conversa normal
  const sinais = detectEmergencia(message);
  if (sinais.length) return emergencyStream(sinais, info);

  // 2) Sessão: valida a recebida ou cria nova (não fatal)
  let sid: string | null = body.sessionId ?? null;
  if (sid) {
    const { data: s } = await supabase
      .from("ai_chat_sessions").select("id")
      .eq("id", sid).eq("user_id", userId).maybeSingle();
    if (!s) sid = null;
  }
  if (!sid) {
    const { data: s } = await supabase
      .from("ai_chat_sessions")
      .insert({ user_id: userId, title: message.slice(0, 60) })
      .select("id").single();
    sid = s?.id ?? null;
  }

  // 3) Histórico recente (últimas 10 mensagens)
  let history: { role: string; content: string }[] = [];
  if (sid) {
    const { data: msgs } = await supabase
      .from("ai_chat_messages").select("role, content")
      .eq("session_id", sid)
      .order("created_at", { ascending: false }).limit(10);
    history = (msgs ?? []).reverse().map((m: any) => ({ role: m.role, content: m.content }));
  }

  // 4) Guardar pergunta do utilizador (não fatal)
  if (sid) {
    try {
      await supabase.from("ai_chat_messages")
        .insert({ session_id: sid, user_id: userId, role: "user", content: message });
    } catch { /* segue */ }
  }

  // 5) Chamar a NVIDIA NIM com streaming (reasoning_budget top-level = padrão validado)
  const nvidiaResp = await nvidiaRequest('chat/completions', {
    method: "POST",
    headers: { Accept: "text/event-stream" },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: await buildChatMessages(supabase, message, history, body, info),
      temperature: 1,
      top_p: 0.95,
      max_tokens: 16384,
      reasoning_budget: Math.min(Number(body.reasoningBudget ?? 2048), 32768),
      stream: true,
    }),
  });

  if (!nvidiaResp.ok || !nvidiaResp.body) {
    const errText = await nvidiaResp.text().catch(() => "");
    return json({
      error: `NVIDIA ${nvidiaResp.status}: ${errText.slice(0, 400)}`,
      dica: "401 = chave errada/revogada · 404 = modelo indisponível na conta",
    }, 502);
  }

  // 6) Reencaminhar o stream num formato simples para o frontend
  const nvidiaBody = nvidiaResp.body;
  const sessionIdAtStart = sid;
  const readable = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      let buf = "", content = "", reasoning = "";
      controller.enqueue(enc.encode(`data: ${JSON.stringify({ type: "meta", sessionId: sessionIdAtStart })}\n\n`));
      try {
        for await (const chunk of nvidiaBody) {
          buf += dec.decode(chunk, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith("data:")) continue;
            const data = t.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const j = JSON.parse(data);
              const d = j.choices?.[0]?.delta ?? {};
              if (d.reasoning_content) {
                reasoning += d.reasoning_content;
                controller.enqueue(enc.encode(`data: ${JSON.stringify({ type: "reasoning", text: d.reasoning_content })}\n\n`));
              }
              if (d.content) {
                content += d.content;
                controller.enqueue(enc.encode(`data: ${JSON.stringify({ type: "content", text: d.content })}\n\n`));
              }
            } catch { /* linha parcial, ignora */ }
          }
        }
      } catch (e) {
        controller.enqueue(enc.encode(`data: ${JSON.stringify({ type: "error", text: String(e) })}\n\n`));
      }
      // 7) Guardar resposta (não fatal)
      if (sessionIdAtStart && (content || reasoning)) {
        try {
          await supabase.from("ai_chat_messages").insert({
            session_id: sessionIdAtStart, user_id: userId,
            role: "assistant", content: content || reasoning,
          });
        } catch { /* segue */ }
      }
      controller.enqueue(enc.encode(`data: ${JSON.stringify({ type: "done", sessionId: sessionIdAtStart })}\n\n`));
      controller.close();
    },
  });

  return new Response(readable, {
    headers: { ...CORS, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
  });
}

// ---------- EMBEDDINGS (devolve dimensão real, esperado 4096) ----------
async function embed(body: any): Promise<Response> {
  const inputs: string[] = Array.isArray(body.texts)
    ? body.texts.map((t: any) => String(t))
    : body.text ? [String(body.text)] : [];
  if (!inputs.length) return json({ error: 'Envia "text" ou "texts[]"' }, 400);

  const inputType = body.inputType === "query" ? "query" : "passage";
  const r = await nvidiaRequest('embeddings', {
    method: "POST",
    body: JSON.stringify({
      model: EMBED_MODEL,
      input: inputs,
      input_type: inputType,
      encoding_format: "float",
      truncate: "END",
    }),
  });
  const txt = await r.text();
  if (!r.ok) return json({ error: `NVIDIA ${r.status}: ${txt.slice(0, 400)}` }, 502);
  const j = JSON.parse(txt);
  const dims = j.data?.[0]?.embedding?.length ?? null;
  return json({ dimensions: dims, comparar_com: 4096, data: j.data });
}

// ---------- VISÃO (analisar imagem: bula, embalagem, receita) ----------
async function vision(supabase: any, userId: string, body: any): Promise<Response> {
  const info = regionInfo(body.country); // v3: região do pedido (default GB)
  const imageUrl: string = body.imageUrl; // data URI base64 ou URL pública
  const prompt = String(body.prompt ?? info.vision_prompt);
  if (!imageUrl) return json({ error: 'Envia "imageUrl" (data URI base64 ou URL)' }, 400);

  // v2: urgência no pedido também interrompe ANTES do modelo
  const sinais = detectEmergencia(prompt);
  if (sinais.length) return json({ emergency: true, sinais, instrucao: info.urgency, numero: info.emergency_number });

  const r = await nvidiaRequest('chat/completions', {
    method: "POST",
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [{
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      }],
      max_tokens: 16384,
      temperature: 0.2,
      stream: false,
      reasoning_budget: 16384,
    }),
  });
  const txt = await r.text();
  if (!r.ok) return json({ error: `NVIDIA ${r.status}: ${txt.slice(0, 500)}` }, 502);
  const j = JSON.parse(txt);
  const result = j.choices?.[0]?.message?.content ?? "";
  try {
    await supabase.from("ai_vision_logs").insert({ user_id: userId, model: VISION_MODEL, prompt, result });
  } catch { /* persistência não fatal */ }
  return json({ result });
}
