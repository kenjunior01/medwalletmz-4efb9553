// src/pages/AiAssistant.tsx — MedWallet (v3, F58 — lançamento Reino Unido)
// Página do Assistente de Saúde + botão reutilizável «Explicar com IA».
// v3 — REGIONALIZAÇÃO (GB primeiro):
//   - lê o país do CountryContext (localStorage selectedCountryId; default GB)
//   - envia `country` à Edge Function → resposta da IA no idioma/serviço certo
//   - regras de urgência no cliente agora cobrem PT **e EN**
//   - texto de emergência + botão tel: regionais (GB: 999/NHS 111; MZ: 119)
// v2 — camada DUPLA de urgência:
//   1. Client-side: antes de enviar, regras locais interrompem a conversa
//      (não chega a chamar a IA e funciona sem sessão iniciada)
//   2. Server-side: a Edge Function repete a verificação (fonte de verdade)
// Rota no App.tsx (já existente):
//   const AiAssistant = lazy(() => import("./pages/AiAssistant"));
//   <Route path="/assistente-ia" element={<AiAssistant />} />
import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Msg = { role: "user" | "assistant"; content: string; reasoning?: string };

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

// País atual (mesma fonte do CountryContext: localStorage; default = GB).
// Lido em cada chamada/render — mudanças no seletor do Header aplicam-se de imediato.
function requestCountryId(): string {
  try {
    return localStorage.getItem("selectedCountryId") || localStorage.getItem("selectedCountry") || "GB";
  } catch {
    return "GB";
  }
}

const PT_COUNTRIES = ["MZ", "PT", "BR", "AO", "CV", "ST", "GW"];
function isPtCountry(countryId: string): boolean {
  return PT_COUNTRIES.includes(countryId);
}

// Erro dedicado: sessão necessária (mostra botão «Entrar» em vez de erro cru)
class SessaoNecessariaError extends Error {}

async function callAI(action: string, body: Record<string, unknown> = {}, permitirAnonimo = false) {
  const { data } = await supabase.auth.getSession();
  let token: string | undefined = data.session?.access_token;
  // ping não acede a dados de utilizador → pode usar a chave pública (anon)
  if (!token && permitirAnonimo && SUPABASE_PUBLISHABLE_KEY) {
    token = SUPABASE_PUBLISHABLE_KEY;
  }
  if (!token) throw new SessaoNecessariaError();
  if (!SUPABASE_URL) throw new Error("Ligação ao serviço indisponível.");
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/ai-assistant`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ action, country: requestCountryId(), ...body }),
  });
  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`Erro ${resp.status}: ${t.slice(0, 300)}`);
  }
  return resp;
}

async function streamChat(
  message: string,
  sessionId: string | null,
  onMeta: (sid: string) => void,
  onReasoning: (t: string) => void,
  onContent: (t: string) => void,
  onError: (t: string) => void,
  onEmergency: (instrucao: string, sinais: string[]) => void,
) {
  const resp = await callAI("chat", { message, sessionId });
  if (!resp.body) { onError("Sem corpo de resposta"); return; }
  const reader = resp.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const ev = JSON.parse(payload);
        if (ev.type === "meta" && ev.sessionId) onMeta(ev.sessionId);
        else if (ev.type === "reasoning") onReasoning(ev.text);
        else if (ev.type === "content") onContent(ev.text);
        else if (ev.type === "error") onError(ev.text);
        else if (ev.type === "emergency") onEmergency(String(ev.instrucao ?? ""), Array.isArray(ev.sinais) ? ev.sinais.map(String) : []);
      } catch { /* ignora linhas parciais */ }
    }
  }
}

// ────────────────────────────────────────────────────────────────────────
// CAMADA 1 — detecção de urgência NO CLIENTE (fora da IA).
// Espelho EXACTO das regras da Edge Function (que é a fonte de verdade).
// Interrompe a conversa antes de chamar a IA — e funciona sem sessão.
// v3: cada regra cobre PT e EN; `key` identifica, pt/en são os rótulos.
// ────────────────────────────────────────────────────────────────────────
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const REGRAS_URGENCIA_CLIENTE: { key: string; pt: string; en: string; re: RegExp }[] = [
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
    re: /(envenenamento|envenenou|engoli veneno|bebeu veneno|tomou veneno|overdose|tomou todos os comprimidos|tomou todos os remedios|swallowed poison|drank poison|took poison|took all (of )?(my |the )?(pills|tablets|medication|medicines))/ },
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

function detectarUrgenciaLocal(texto: string): string[] {
  const t = norm(texto);
  return REGRAS_URGENCIA_CLIENTE.filter((r) => r.re.test(t)).map((r) => r.key);
}

function sinalLabel(key: string, countryId: string): string {
  const r = REGRAS_URGENCIA_CLIENTE.find((x) => x.key === key);
  if (!r) return key;
  return isPtCountry(countryId) ? r.pt : r.en;
}

// Texto de urgência REGIONAL (espelho do servidor):
// GB → 999 + NHS 111 (en) · MZ → 119 · PT → 112 + SNS 24 · BR → 192 · resto → en genérico
function textoUrgencia(countryId: string): string {
  switch (countryId) {
    case "GB":
      return "EMERGENCY SIGNS DETECTED\n\n" +
        "Based on what you wrote, you need URGENT medical help.\n\n" +
        "• For life-threatening emergencies, call 999 NOW.\n" +
        "• For urgent advice when it is NOT life-threatening, call NHS 111 (or go to 111.nhs.uk).\n" +
        "• If you are told to go to hospital, go to your nearest A&E. Do not drive yourself — ask someone to take you or wait for an ambulance.\n" +
        "• Do not wait to see if it passes.\n\n" +
        "These symptoms can have several causes and only an in-person assessment can identify the problem. This tool does not replace medical assessment.";
    case "MZ":
      return "SINAL DE EMERGÊNCIA DETETADO\n\n" +
        "Com base no que escreveste, é preciso ajuda médica URGENTE.\n\n" +
        "• Vai AGORA ao centro de saúde ou hospital mais próximo.\n" +
        "• Se poderes, pede a alguém para te acompanhar.\n" +
        "• Em Moçambique liga 119 (emergência), se disponível na tua zona.\n" +
        "• Não esperes para ver se passa.\n\n" +
        "Os sintomas podem ter várias causas e só uma avaliação presencial pode identificar o problema. Esta ferramenta não substitui avaliação médica.";
    case "PT":
      return "SINAL DE EMERGÊNCIA DETETADO\n\n" +
        "Com base no que escreveste, é preciso ajuda médica URGENTE.\n\n" +
        "• Em Portugal, ligue 112 (emergência) ou SNS 24 — 808 24 24 24.\n" +
        "• Vá AGORA ao serviço de urgência mais próximo, se indicado.\n" +
        "• Não espere para ver se passa.\n\n" +
        "Os sintomas podem ter várias causas e só uma avaliação presencial pode identificar o problema. Esta ferramenta não substitui avaliação médica.";
    case "BR":
      return "SINAL DE EMERGÊNCIA DETETADO\n\n" +
        "Com base no que você escreveu, é preciso ajuda médica URGENTE.\n\n" +
        "• No Brasil, ligue 192 (SAMU) em emergências.\n" +
        "• Vá AGORA à UPA ou ao hospital mais próximo, se indicado.\n" +
        "• Não espere para ver se passa.\n\n" +
        "Os sintomas podem ter várias causas e só uma avaliação presencial pode identificar o problema. Esta ferramenta não substitui avaliação médica.";
    default:
      return "EMERGENCY SIGNS DETECTED\n\n" +
        "Based on what you wrote, you need URGENT medical help.\n\n" +
        "• Call your local emergency number NOW (for example 112 in the EU, 999 in the UK, 911 in the US).\n" +
        "• Go to the nearest emergency department if you are told to.\n" +
        "• If you can, ask someone to stay with you.\n" +
        "• Do not wait to see if it passes.\n\n" +
        "These symptoms can have several causes and only an in-person assessment can identify the problem. This tool does not replace medical assessment.";
  }
}

function numeroEmergencia(countryId: string): string {
  switch (countryId) {
    case "GB": return "999";
    case "MZ": return "119";
    case "BR": return "192";
    default: return "112";
  }
}

// Acções rápidas — por idioma da região
const ACCOES_PT = [
  { label: "Explicar receita", texto: "Ajuda-me a entender uma receita médica em linguagem simples. Está escrito assim: " },
  { label: "Preparação para exames", texto: "Vou fazer um exame e quero saber como me preparar (jejum, medicação, o que levar). O exame é: " },
  { label: "Perguntas para a consulta", texto: "Prepara uma lista de perguntas para levar à consulta médica. Os meus sintomas ou dúvidas são: " },
  { label: "Prevenção", texto: "Como posso prevenir problemas relacionados com: " },
  { label: "Farmácias e serviços", texto: "Que tipo de serviço de saúde devo procurar (farmácia, centro de saúde, hospital) para: " },
];
const ACCOES_EN = [
  { label: "Explain a prescription", texto: "Help me understand a medical prescription in plain language. It says: " },
  { label: "Prepare for a test", texto: "I am having a medical test and want to know how to prepare (fasting, medication, what to bring). The test is: " },
  { label: "Questions for my GP", texto: "Prepare a list of questions to take to my GP appointment. My symptoms or questions are: " },
  { label: "Prevention", texto: "How can I prevent problems related to: " },
  { label: "Pharmacies & services", texto: "Which health service should I use (pharmacy, GP surgery, urgent care, A&E) for: " },
];

// Botão reutilizável «Explicar com IA» para páginas de medicamentos/exames
export function ExplicarComIABotao({ pergunta, label }: { pergunta: string; label?: string }) {
  const countryId = requestCountryId();
  const isPt = isPtCountry(countryId);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [error, setError] = useState("");
  const [mostrarPensamento, setMostrarPensamento] = useState(false);

  const explicar = async () => {
    setOpen(true); setLoading(true); setContent(""); setReasoning(""); setError("");
    try {
      await streamChat(pergunta, null,
        () => {}, (t) => setReasoning((r) => r + t),
        (t) => setContent((c) => c + t), (t) => setError(t), () => {});
    } catch (e: any) { setError(String(e.message ?? e)); }
    setLoading(false);
  };

  return (
    <div className="my-2">
      <Button variant="secondary" size="sm" onClick={explicar}>{label ?? (isPt ? "Explicar com IA" : "Explain with AI")}</Button>
      {open && (
        <div className="mt-2 rounded-lg border p-3 text-sm space-y-2">
          {error && <p className="text-red-600 text-xs whitespace-pre-wrap">{isPt ? "Erro: " : "Error: "}{error}</p>}
          {reasoning && (
            <div>
              <button className="text-xs text-muted-foreground underline" onClick={() => setMostrarPensamento(!mostrarPensamento)}>
                {mostrarPensamento ? (isPt ? "Esconder pensamento" : "Hide AI thinking") : (isPt ? "Mostrar pensamento da IA" : "Show AI thinking")}
              </button>
              {mostrarPensamento && <p className="mt-1 text-xs text-muted-foreground whitespace-pre-wrap">{reasoning}</p>}
            </div>
          )}
          <p className="whitespace-pre-wrap">{content || (loading ? (isPt ? "A pensar..." : "Thinking...") : "")}</p>
          {!loading && content && (
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>{isPt ? "Fechar" : "Close"}</Button>
          )}
        </div>
      )}
    </div>
  );
}

// Página completa: /assistente-ia
export default function AiAssistant() {
  const countryId = requestCountryId();
  const isPt = isPtCountry(countryId);
  const numero = numeroEmergencia(countryId);

  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [semSessao, setSemSessao] = useState(false);
  const [diagnostico, setDiagnostico] = useState("");
  const [embedStatus, setEmbedStatus] = useState("");
  const [emergency, setEmergency] = useState<{ instrucao: string; sinais: string[]; local: boolean } | null>(null);
  const [mostrarPensamento, setMostrarPensamento] = useState(false);

  const diagnosticar = async () => {
    setDiagnostico(isPt ? "A testar a ligação à NVIDIA..." : "Testing the NVIDIA connection...");
    try {
      const resp = await callAI("ping", {}, true); // v2: funciona sem login
      const j = await resp.json();
      setDiagnostico(j.ok
        ? `${isPt ? "OK: a chave funciona. Modelo" : "OK: the key works. Model"}: ${j.modelo}. ${isPt ? "Resposta" : "Reply"}: ${j.resposta}`
        : `${isPt ? "FALHOU" : "FAILED"} (HTTP ${j.http_status ?? "?"}): ${j.detalhe ?? j.erro ?? "?"}`);
    } catch (e: any) {
      setDiagnostico(e instanceof SessaoNecessariaError
        ? (isPt ? "FALHOU: sem sessão e sem chave pública para o teste." : "FAILED: no session and no public key for the test.")
        : (isPt ? "FALHOU: " : "FAILED: ") + String(e?.message ?? e));
    }
  };

  const validarEmbeddings = async () => {
    setEmbedStatus(isPt ? "A validar dimensões dos embeddings..." : "Validating embedding dimensions...");
    try {
      const resp = await callAI("embed", { texts: [isPt ? "teste de validação" : "validation test"], inputType: "query" });
      const j = await resp.json();
      setEmbedStatus(j.dimensions === 4096
        ? `${isPt ? "OK: dimensão" : "OK: dimension"} ${j.dimensions} (${isPt ? "compatível com o RPC" : "compatible with the RPC"} match_ai_meds)`
        : `${isPt ? "ATENÇÃO: dimensão" : "WARNING: dimension"} ${j.dimensions} ≠ 4096 — ${isPt ? "ajustar o RPC match_ai_meds e recriar embeddings" : "adjust the match_ai_meds RPC and rebuild embeddings"}`);
    } catch (e: any) {
      setEmbedStatus(e instanceof SessaoNecessariaError
        ? (isPt ? "Este teste precisa de sessão iniciada (entra na app primeiro)." : "This test needs a signed-in session (sign in first).")
        : (isPt ? "FALHOU: " : "FAILED: ") + String(e?.message ?? e));
    }
  };

  const novaConversa = () => {
    setMessages([]); setSessionId(null); setError(""); setEmergency(null); setInput(""); setSemSessao(false);
  };

  const enviar = async () => {
    const message = input.trim();
    if (!message || busy) return;
    setInput(""); setBusy(true); setError(""); setSemSessao(false); setEmergency(null);

    // CAMADA 1 (cliente): urgência interrompe ANTES de chamar a IA
    const sinaisLocais = detectarUrgenciaLocal(message);
    if (sinaisLocais.length) {
      setMessages((m) => [...m, { role: "user", content: message }]);
      setEmergency({ instrucao: textoUrgencia(requestCountryId()), sinais: sinaisLocais, local: true });
      setBusy(false);
      return;
    }

    setMessages((m) => [...m, { role: "user", content: message }, { role: "assistant", content: "" }]);
    const upd = (fn: (m: Msg) => Msg) =>
      setMessages((m) => [...m.slice(0, -1), fn(m[m.length - 1])]);
    try {
      await streamChat(message, sessionId,
        (sid) => setSessionId(sid),
        (t) => upd((m) => ({ ...m, reasoning: (m.reasoning ?? "") + t })),
        (t) => upd((m) => ({ ...m, content: m.content + t })),
        (t) => setError(t),
        (instr, sinais) => setEmergency({ instrucao: instr, sinais, local: false }));
    } catch (e: any) {
      if (e instanceof SessaoNecessariaError) setSemSessao(true);
      else setError(String(e?.message ?? e));
    }
    setBusy(false);
  };

  const accoes = isPt ? ACCOES_PT : ACCOES_EN;

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h1 className="text-xl font-bold">{isPt ? "Assistente de Saúde — IA" : "Health Assistant — AI"}</h1>

      {/* Banner fixo de segurança (v2, regional v3) */}
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-center text-[11px] text-amber-900">
        {isPt
          ? "Triagem assistida — esta ferramenta NÃO dá diagnósticos e não substitui avaliação médica. Em emergência, ligue " + numero + " ou vá ao centro de saúde mais próximo."
          : "Assisted triage — this tool does NOT give diagnoses and does not replace medical assessment. In an emergency, call " + numero + " (or NHS 111 if in the UK) or go to your nearest A&E."}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={diagnosticar}>{isPt ? "Diagnóstico da API" : "API diagnostics"}</Button>
        <Button variant="outline" size="sm" onClick={validarEmbeddings}>{isPt ? "Validar embeddings (4096)" : "Validate embeddings (4096)"}</Button>
        <Button variant="ghost" size="sm" onClick={novaConversa}>{isPt ? "Nova conversa" : "New conversation"}</Button>
      </div>
      {diagnostico && <p className="text-xs whitespace-pre-wrap rounded border p-2">{diagnostico}</p>}
      {embedStatus && <p className="text-xs whitespace-pre-wrap rounded border p-2">{embedStatus}</p>}

      {/* Acções rápidas (v2) */}
      <div className="grid grid-cols-2 gap-2">
        {accoes.map((a) => (
          <Button
            key={a.label}
            variant="secondary"
            size="sm"
            className="h-auto justify-start whitespace-normal py-2 text-left"
            onClick={() => setInput(a.texto)}
          >
            {a.label}
          </Button>
        ))}
      </div>

      {emergency && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800" role="alert">
          <p className="font-semibold">{isPt ? "A conversa normal foi interrompida." : "The normal conversation was interrupted."}</p>
          <p className="mt-2 whitespace-pre-wrap">{emergency.instrucao}</p>
          {emergency.sinais.length > 0 && (
            <p className="mt-2 text-xs text-red-700">
              {isPt ? "Sinais detetados" : "Detected signs"}: {emergency.sinais.map((k) => sinalLabel(k, requestCountryId())).join(" · ")}
              {emergency.local ? (isPt ? " (verificação local, antes da IA)" : " (local check, before the AI)") : ""}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              className="bg-red-700 text-white hover:bg-red-800"
              onClick={() => { window.location.href = "tel:" + numeroEmergencia(requestCountryId()); }}
            >
              {isPt ? "Ligar " + numeroEmergencia(requestCountryId()) + " (emergência)" : "Call " + numeroEmergencia(requestCountryId()) + " (emergency)"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEmergency(null)}>{isPt ? "Voltar à conversa" : "Back to conversation"}</Button>
            <Button variant="ghost" size="sm" onClick={novaConversa}>{isPt ? "Nova conversa" : "New conversation"}</Button>
          </div>
        </div>
      )}

      <div className="space-y-3 min-h-[200px]">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {isPt
              ? "Pergunta sobre medicamentos, sintomas ou prevenção (malária, VIH, cólera...). Usa uma acção rápida acima ou escreve livremente — sinais de emergência são detectados automaticamente."
              : "Ask about medicines, symptoms or NHS services (pharmacy, GP surgery, urgent care...). Use a quick action above or type freely — emergency signs are detected automatically."}
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : ""}>
            <div className={`inline-block rounded-lg px-3 py-2 text-sm max-w-[90%] whitespace-pre-wrap ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              {m.role === "assistant" && m.reasoning && (
                <div className="mb-2">
                  <button className="text-xs underline" onClick={() => setMostrarPensamento(!mostrarPensamento)}>
                    {mostrarPensamento ? (isPt ? "Esconder pensamento" : "Hide thinking") : (isPt ? "Mostrar pensamento" : "Show thinking")}
                  </button>
                  {mostrarPensamento && <p className="mt-1 text-xs opacity-70 whitespace-pre-wrap">{m.reasoning}</p>}
                </div>
              )}
              {m.content || (busy && i === messages.length - 1 ? (isPt ? "A pensar..." : "Thinking...") : "")}
            </div>
          </div>
        ))}
      </div>

      {semSessao && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {isPt
            ? "O chat com IA usa sessões seguras ligadas à tua conta (dados médicos protegidos)."
            : "The AI chat uses secure sessions tied to your account (medical data protected)."}
          <Link to="/auth" className="ml-1 font-medium underline">{isPt ? "Entrar na app" : "Sign in"}</Link>
        </div>
      )}
      {error && <p className="text-red-600 text-xs whitespace-pre-wrap">{isPt ? "Erro: " : "Error: "}{error}</p>}

      <div className="flex gap-2">
        <input
          className="flex-1 rounded-md border px-3 py-2 text-sm"
          placeholder={isPt ? "Escreve a tua pergunta..." : "Type your question..."}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") enviar(); }}
          disabled={busy}
        />
        <Button onClick={enviar} disabled={busy || !input.trim()}>{isPt ? "Enviar" : "Send"}</Button>
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        {isPt
          ? "Informação educativa — não substitui avaliação médica. Em emergência, ligue " + numeroEmergencia(requestCountryId()) + " ou procure o serviço de saúde mais próximo."
          : "Educational information — does not replace medical assessment. In an emergency, call " + numeroEmergencia(requestCountryId()) + " or NHS 111 (UK), or go to your nearest A&E."}
      </p>
    </div>
  );
}
