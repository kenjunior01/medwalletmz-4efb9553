# UK Region Launch — região padrão Reino Unido (GB)

Estratégia de lançamento do MedWallet: **o Reino Unido (GB) é a região padrão** e o fallback de toda a app. A visão mundial mantém-se — os restantes países continuam disponíveis no seletor manual — mas nenhum utilizador cai por omissão numa região sem dados.

## Cascata de resolução de região

Implementada em `src/contexts/CountryContext.tsx` (com `src/lib/regionDetect.ts`):

1. **Escolha manual** — país guardado em `localStorage` (`selectedCountryId` / `selectedCountry`) pelo seletor do Header. Tem SEMPRE prioridade.
2. **Deteção por IP** — só na 1ª visita (sem país guardado), via GeoJS (`get.geojs.io`, gratuito, sem chave, CORS, timeout 4 s, cache em `sessionStorage` por 24 h). O país detetado **só é aplicado se tiver dados** (lista = `countries` com `is_active = true` + GB garantido).
3. **Fallback** — Reino Unido (`GB`), padrão de lançamento.

## Emergências regionais (F58)

A regra determinística de urgência nunca dependia da região: texto fixo em português com «liga 119». Agora:

- `supabase/functions/ai-assistant/index.ts` lê `body.country` (enviado pelo frontend a partir do CountryContext; default `GB`).
- `EMERGENCY_RULES` deteta sinais em **português E inglês** (no Reino Unido o utilizador escreve em inglês) — 19 categorias, decisão fora da IA.
- Texto de urgência e número regionais: **GB → 999 + NHS 111 (en-GB)** · MZ → 119 · PT → 112 + SNS 24 · BR → 192 (SAMU) · restantes → EN genérico (112/999).
- `SYSTEM_PROMPT` regional: no GB a IA orienta para serviços NHS (farmácia, GP surgery, NHS 111, urgent care, A&E) e responde em `en-GB`; no MZ mantém o comportamento PT-MZ.
- O frontend (`src/pages/AiAssistant.tsx`) espelha tudo: regras cliente (camada 1), textos, botão `tel:` e envio de `country`.
- Regressão: `node scripts/test_emergencia.mjs` (19 casos PT + 19 casos EN + 12 falsos positivos).

## Seed do Reino Unido

`database/SEED_UK_LAUNCH.sql` (Supabase Studio → SQL Editor, idempotente):

1. `countries` — linha `GB` activa com config (GBP, cidades UK, NHS 999/111, Stripe/Apple Pay).
2. `regional_content` — 4 conteúdos NHS em `en` (emergência 999/111 fixado, Pharmacy First, vacinação sazonal, NHS App).
3. `country_onboarding` — entrada GB marcada `completed`/`is_activated` (só se existir um admin em `user_roles`).
4. Queries de verificação no fim.

## Futuro (visão mundial)

Adicionar novos países = inserir na tabela `countries` (com dados) + seed `regional_content`; a deteção por IP passa automaticamente a sugerir a região quando ela existir com dados. Nenhuma alteração de código é necessária para novos territórios.
