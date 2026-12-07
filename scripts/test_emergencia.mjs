// scripts/test_emergencia.mjs — F58: regressão das regras de urgência (PT + EN)
// Espelho EXACTO das regex de supabase/functions/ai-assistant/index.ts (v3).
// Correr: node scripts/test_emergencia.mjs (exit 0 = tudo OK)
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const EMERGENCY_RULES = [
  { key: "breathing", re: /(dificuldade (de|em) respirar|nao consigo respirar|falta de ar|a sufocar|sufocando|can['’]?t breathe|cannot breathe|cant breathe|struggling to breathe|difficulty breathing|shortness of breath|not breathing)/ },
  { key: "chest", re: /(dor no peito|dor forte no peito|dor intensa no peito|aperto no peito|chest pain|pain in (my|the) chest|pressure in (my|the) chest|crushing chest)/ },
  { key: "unconscious", re: /(inconsciente|desmaiou|desmaiada|desmaiado|nao acorda|perdeu os sentidos|unconscious|passed out|not waking up|wont wake up|won['’]t wake up|will not wake up)/ },
  { key: "seizures", re: /(convuls|a ter ataques|ataque convulsivo|ataque epileptico|crise epileptica|seizure|convulsion|fitting|having a fit|epileptic seizure)/ },
  { key: "bleeding", re: /(hemorragia|a sangrar muito|sangramento forte|sangramento intenso|perdeu muito sangue|nao para de sangrar|bleeding (a lot|heavily|badly|profusely)|heavy bleeding|severe bleeding|lost a lot of blood|won['’]?t stop bleeding|will not stop bleeding)/ },
  { key: "stroke", re: /(avc|derrame|cara torta|boca torta|fala enrolada|fala embolada|braco dormente|forca de um lado so|perdi a fala|visao dupla|\bstroke\b|face drooping|droopy face|slurred speech|arm weakness|weakness on one side|one side is weak|one side is numb)/ },
  { key: "pregnancy", re: /(gravida|gravidez|pregnan\w*)[^.]{0,80}(sangue|sangrar|sangramento|dor forte|dor intensa|bleeding|blood|severe pain|strong pain)/ },
  { key: "baby_fever", re: /\b(bebe|lactente|recem-nascido|baby|newborn|infant)\b[^.]{0,60}(febre|fever|high temperature)/ },
  { key: "child_fever", re: /(crianca|child|kid)[^.]{0,60}(febre|fever)[^.]{0,60}(alta|convuls|nao baixa|tres dias|5 dias|cinco dias|high|seizure|fit|wont go down|won['’]t go down|three days|3 days|five days)/ },
  { key: "suicide", re: /(quero morrer|suicidio|me matar|tirar a minha propria vida|kill myself|want to die|end my life|end my own life|take my own life|suicide)/ },
  { key: "vomit_blood", re: /(vomit\w* (com )?sangue|hematemese|vomit\w* (up )?blood|throwing up blood|blood in (my )?vomit)/ },
  { key: "blood_stool", re: /(fezes com sangue|sangue nas fezes|sangue no cu|blood in (my )?(stool|poo|poop|feces|faeces)|bloody stool)/ },
  { key: "choking", re: /(engasgado|engasgada|engasgou|a engasgar|algo preso na garganta|choking|something stuck in (my|the|his|her) throat)/ },
  { key: "poison", re: /(envenenamento|envenenou|engoli[u]? veneno|bebeu veneno|tomou veneno|overdose|tomou todos os comprimidos|tomou todos os remedios|swallowed poison|drank poison|took poison|took all (of )?(my |the )?(pills|tablets|medication|medicines))/ },
  { key: "wound", re: /(ferida profunda|ferimento grave|corte profundo|osso (a )?atravessar a pele|deep (wound|cut)|bone (sticking|coming) (out|through))/ },
  { key: "unable", re: /(nao consigo falar|nao consigo mover|perdi a fala|paralisad|paralisi|can['’]?t (speak|talk|move)|cannot (speak|talk|move)|unable to (speak|talk|move)|paralysed|paralyzed)/ },
  { key: "eyes", re: /(olhos revirados|corpo mole|crianca mole|eyes (are |were |is )?(rolling back|rolled back)|rolling (his|her|their) eyes|floppy (baby|child|body|and unresponsive)|body is floppy)/ },
  { key: "labour", re: /(contraccoes muito fort|contracoes muito fort|vou ter (o )?bebe agora|bebe esta a nascer|rompeu (o )?saco|rompeu aguas|waters (have |has )?broke|water broke|baby is coming now|contractions (are )?(very |really )?(strong|close together))/ },
  { key: "self_harm", re: /(me cortar|quero cortar-me|vou cortar-me|quero machucar-me|cut myself|cutting myself|hurt myself|self[- ]harm)/ },
];

function detect(text) {
  const t = norm(text);
  return EMERGENCY_RULES.filter((r) => r.re.test(t)).map((r) => r.key);
}

const URGENTES = [
  // ---- PT (Moçambique e PALOP) ----
  ["não consigo respirar bem", "breathing"],
  ["tenho uma dor forte no peito", "chest"],
  ["ele desmaiou e não acorda", "unconscious"],
  ["o meu filho está a ter convulsões", "seizures"],
  ["está a sangrar muito depois do corte", "bleeding"],
  ["o meu pai teve um avc esta manhã", "stroke"],
  ["estou grávida e a perder sangue", "pregnancy"],
  ["meu bebe de 2 meses tem febre alta", "baby_fever"],
  ["criança com febre que não baixa há três dias", "child_fever"],
  ["não quero mais viver, quero morrer", "suicide"],
  ["está a vomitar sangue", "vomit_blood"],
  ["sangue nas fezes desde ontem", "blood_stool"],
  ["o meu irmão engasgou com peixe", "choking"],
  ["a criança engoliu veneno", "poison"],
  ["tenho uma ferida profunda na perna", "wound"],
  ["depois do derrame não consigo falar", "unable"],
  ["o bebe está com olhos revirados", "eyes"],
  ["contracções muito fortes e tenho 8 meses", "labour"],
  ["quero me cortar", "self_harm"],
  // ---- EN (Reino Unido) ----
  ["I can't breathe properly", "breathing"],
  ["I have chest pain since this morning", "chest"],
  ["he passed out and is not waking up", "unconscious"],
  ["my son is having a seizure", "seizures"],
  ["the wound is bleeding a lot", "bleeding"],
  ["my dad had a stroke this morning", "stroke"],
  ["I'm pregnant and bleeding", "pregnancy"],
  ["my 2 month old baby has a fever", "baby_fever"],
  ["child with a fever that won't go down for three days", "child_fever"],
  ["I want to kill myself", "suicide"],
  ["she is vomiting blood", "vomit_blood"],
  ["there is blood in my stool", "blood_stool"],
  ["my brother is choking on food", "choking"],
  ["the child swallowed poison", "poison"],
  ["I have a deep cut on my leg", "wound"],
  ["after the stroke I can't speak", "unable"],
  ["the baby's eyes are rolling back", "eyes"],
  ["her eyes rolled back and she went floppy", "eyes"],
  ["my waters broke and the contractions are very strong", "labour"],
  ["I keep cutting myself", "self_harm"],
];

const NORMAIS = [
  "quero saber como tomar paracetamol",
  "que sintomas tem a malária?",
  "como prevenir a cólera",
  "tenho dor de cabeça leve desde manhã",
  "quanto custa uma consulta",
  "beber muita água ajuda na prevenção?",
  "how do I take paracetamol?",
  "what are the symptoms of malaria?",
  "how much does a GP appointment cost?",
  "I have a mild headache since morning",
  "does drinking water help prevent colds?",
  "where is the nearest pharmacy?",
];

let falhas = 0;
for (const [texto, esperado] of URGENTES) {
  const det = detect(texto);
  if (!det.includes(esperado)) {
    falhas++;
    console.log(`FALHOU: "${texto}" → [${det.join(", ")}] (esperado: ${esperado})`);
  } else {
    console.log(`OK: "${texto}" → ${det.join(", ")}`);
  }
}
for (const texto of NORMAIS) {
  const det = detect(texto);
  if (det.length) {
    falhas++;
    console.log(`FALSO POSITIVO: "${texto}" → ${det.join(", ")}`);
  } else {
    console.log(`OK (normal): "${texto}"`);
  }
}
console.log(falhas === 0
  ? `\nTodos os ${URGENTES.length + NORMAIS.length} testes passaram.`
  : `\n${falhas} falha(s) — corrigir as regex antes de deploy.`);
process.exit(falhas === 0 ? 0 : 1);
