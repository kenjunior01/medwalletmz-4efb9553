# Auditoria das integrações da MedWallet

## Resumo executivo

O repositório contém um número grande de integrações, mas a presença de uma função ou variável não comprova que a conta externa esteja ligada no ambiente Manus/Supabase. A classificação abaixo usa quatro estados: **implementada no código**, quando há cliente ou Edge Function funcional; **condicionada**, quando depende de secrets, OAuth, webhook ou configuração externa; **parcial/legada**, quando há referências mas falta um caminho completo ou há código que não parece ser usado; e **não confirmável pelo repositório**, quando a confirmação depende do ambiente remoto.

## Integrações implementadas no código

| Integração | Evidência | Estado técnico |
|---|---|---|
| Supabase Database/Auth/Edge Functions | `src/integrations/supabase/client.ts`, RLS e dezenas de `supabase/functions` | Implementada. Usa PKCE, persistência de sessão e funções server-side. Sem variáveis públicas, o cliente vira um dummy no-op e apenas regista erro; isso evita crash, mas pode mascarar configuração incompleta. |
| Google Maps/Places | `src/lib/googlePlaces.ts`, `healthcare-places`, `GoogleMap`, `GoogleMapEmbed`, `StaticMapImage` | Implementada e recentemente ajustada para consultas autenticadas sob demanda. A chave de browser precisa estar restrita por domínio, APIs e quotas no Google Cloud. |
| Google Routes | `src/lib/googleRoutes.ts`, uso em tracking e nearby providers | Implementada através de `healthcare-places`. Tem fallback Haversine. Existe uma função Mapbox legada que retorna `via: 'google_routes'` mesmo quando usa Mapbox, o que deve ser corrigido. |
| OpenStreetMap/Nominatim | `src/lib/openStreetMap.ts` | Implementada diretamente no browser, com cache local, User-Agent e espaçamento de 1 segundo. Para escala real, deve ser movida para proxy/backend ou usar um provedor dedicado, pois o rate limit é por cliente. |
| Shopify Storefront | `src/lib/shopify/client.ts`, `src/lib/shopify/api.ts`, `ShopifyCartContext` | Implementada para catálogo, pesquisa, coleções, produtos e carrinho com checkout hospedado. Depende de domínio e Storefront token públicos válidos. |
| Google Analytics | `src/lib/analytics.ts` | Implementada com consentimento explícito, sem page view automático, Google Signals e personalização de anúncios desativados. Depende do ID armazenado em `VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY`. |
| PostHog | `src/services/analytics.ts` | Implementado com carregamento lazy, opt-in/opt-out, DNT e fallback no-op. Depende de `VITE_POSTHOG_KEY`, que não está documentada no `.env.example` atual. |
| Capacitor mobile | `apps/mobile`, `capacitor.config.ts`, dependências Capacitor | Implementado no código para Android/iOS, localização, câmera, filesystem, notificações, haptics, share, rede e lock do app. O funcionamento nativo depende de build, permissões e configuração dos projetos móveis. |

## Integrações condicionadas a secrets ou configuração externa

| Integração | Funções/arquivos | O que precisa estar configurado |
|---|---|---|
| NVIDIA NIM via conector server-side | `_shared/nvidia.ts`, `ai-assistant`, `ai-triage`, `meddy-copilot`, traduções e embeddings | `LOVABLE_API_KEY` e `UDC_NVIDIA_NIM_API_KEY` no runtime server-side. Sem elas o código devolve erro de conector não configurado. |
| PayPal | `_shared/paypal.ts`, `uk-paypal-subscriptions`, `uk-paypal-webhook` | Client ID, secret, environment, webhook ID, URL HTTPS pública e IDs de planos trial/standard. A verificação de assinatura do webhook está implementada. |
| Daily video | `daily-room`, `@daily-co/daily-js` | `DAILY_API_KEY`, sessão válida e permissões de sala/token. A função cria salas e meeting tokens no servidor. |
| ElevenLabs | `elevenlabs-tts` | `ELEVENLABS_API_KEY`, sessão autenticada e texto entre 1 e 2500 caracteres. |
| Brevo | `brevo-notify`, `src/lib/brevoNotify.ts` | `BREVO_API_KEY`, gateway/connector server-side e dados do utilizador. O cliente não acessa a API diretamente. |
| Google Calendar | `google-calendar-sync`, `src/lib/calendarSync.ts` | Conector OAuth pessoal do utilizador. A função recusa sincronizar quando a agenda ainda não está ligada. |
| Klipy/GIFs | `klipy`, usos de stickers/GIFs | `KLIPY_API_KEY` e `KLIPY_GATEWAY_URL`. |
| Google OAuth | `AuthContext.tsx` e Supabase Auth | Provider Google configurado no Supabase, client ID/secret no provedor OAuth e URLs de redirect. A variável `VITE_GOOGLE_CLIENT_ID` do `.env.example` não é consumida pelo frontend. |
| Google regional context | `regional-environment`, `_shared/googleRegionalContext.ts` | `LOVABLE_API_KEY` e `GOOGLE_MAPS_API_KEY`. Tem política de opt-in, sessão verificada, coordenadas arredondadas e limite de consultas. |
| Africa's Talking | funções de notificações/finanças | `AFRICAS_TALKING_API_KEY` e username. A implementação existe no backend, mas a ligação real depende do secret e da conta. |
| Email transacional alternativo | funções de email/queue | `EMAIL_API_KEY`, `EMAIL_SEND_URL`, `LOVABLE_SEND_URL` ou configuração equivalente, conforme a função. |

## Integrações parciais, legadas ou suspeitas

### Stripe

Há referências a Stripe no `CountryContext` e no registro de métodos de pagamento, mas não foi encontrada uma Edge Function Stripe equivalente ao fluxo PayPal. Isso indica que Stripe está apresentado como método/catálogo ou abstração de UI, não necessariamente como cobrança funcional de ponta a ponta. Deve ser considerado **não confirmado** até existir checkout, webhook e reconciliação server-side.

### Mapbox

O `.env.example` declara `VITE_MAPBOX_TOKEN`, mas o frontend não mostra uso consistente dessa variável. Existe código de fallback Mapbox dentro de `googleRoutes.ts`, porém ele usa `MAPBOX_TOKEN` server-side apenas se chamado e rotula o resultado como `google_routes`, o que é semanticamente incorreto. A variável pública `VITE_MAPBOX_TOKEN` parece legado ou incompleta.

### Importações Google em massa

As funções `import-google-complete` e `seed-mz-google` ainda existem no repositório. A tela administrativa destrutiva foi removida, mas os endpoints continuam sendo código disponível e devem permanecer fortemente protegidos ou ser desativados. Não devem ser usados para transformar o Google Places em diretório permanente sem revisão de licença e origem.

### Google Places e fotos

O fluxo atual de `healthcare-places` é coerente com consulta autenticada sob demanda. O frontend mantém caches em memória para passes/fotos, mas isso não é uma persistência durável. A atribuição e os links para Google Maps devem permanecer visíveis na interface. Fotos e reviews não devem ser migradas em massa para as tabelas locais.

### Nominatim

A integração funciona como protótipo e para baixo volume, mas consultas diretas do browser podem gerar muitos clientes com o mesmo User-Agent e não garantem o cumprimento operacional da política do Nominatim. É recomendável limitar funcionalidades, adicionar debounce global e preferir um proxy com cache ou provedor comercial em produção.

### PostHog e consentimento

O PostHog possui opt-out, mas a decisão de inicialização depende principalmente da presença de `VITE_POSTHOG_KEY`; a auditoria deve confirmar se o consentimento de analytics bloqueia também o PostHog antes de sua primeira inicialização. Google Analytics tem esse bloqueio explícito no módulo analisado.

## Variáveis declaradas sem uso claro no frontend

- `VITE_GOOGLE_CLIENT_ID`: o login Google parece passar pelo Supabase Auth, não por um cliente Google criado no browser.
- `VITE_GOOGLE_MAPS_CHANNEL`: declarado, mas não apareceu no uso efetivo analisado.
- `VITE_MAPBOX_TOKEN`: não aparece como integração principal ativa no frontend.
- `VITE_POSTHOG_KEY` e `VITE_POSTHOG_HOST`: usados pelo serviço, mas ausentes do `.env.example`.
- `VITE_SHOPIFY_API_VERSION`: declarada/documentada, mas a URL/configuração deve ser verificada no módulo Shopify.

## Conclusão

O núcleo mais sólido hoje é Supabase, autenticação, Google Maps sob demanda, Google Routes, Shopify Storefront, analytics com proteções de privacidade e o conjunto de Edge Functions server-side. IA, PayPal, Daily, ElevenLabs, Brevo e Calendar estão tecnicamente preparados, mas a confirmação de ligação exige inspeção das secrets e dos conectores no projeto remoto. Stripe, Mapbox e algumas importações Google não devem ser apresentados como integrações plenamente concluídas sem completar ou desativar os caminhos incompletos.
