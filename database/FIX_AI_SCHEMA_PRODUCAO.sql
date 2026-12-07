-- =============================================================================
-- MedWallet MZ — FIX: alinhar o esquema IA da base de produção com o código atual
-- Ficheiro: database/FIX_AI_SCHEMA_PRODUCAO.sql
--
-- DIAGNÓSTICO (verificado na produção a 2026-12-08 via REST/OpenAPI):
--   A base tem uma versão ANTIGA do esquema IA (criada antes do repo atual):
--     · ai_med_embeddings com colunas med_name/description/source/metadata/user_id
--       (o código novo espera nome/descricao/content/fonte — sem user_id)
--     · match_ai_meds com parâmetros p_query_embedding/p_match_count
--       (a Edge Function chama com query_embedding/match_count → PGRST202)
--     · ai_chat_messages SEM coluna user_id (histórico do chat falha em silêncio)
--     · ai_vision_logs com coluna response (o código novo escreve result)
--   Consequência: o RAG do assistente nunca devolve contexto e o seed do
--   ai-embed-catalog falharia mesmo com os secrets configurados.
--
-- SEGURO: ai_med_embeddings está VAZIA (0 linhas verificadas) → DROP não perde
--   dados. As restantes alterações são ADD COLUMN IF NOT EXISTS / CREATE OR REPLACE.
--
-- ONDE EXECUTAR: Supabase Dashboard → SQL Editor → New query → colar tudo → Run.
-- IDEMPOTENTE: pode correr N vezes.
-- Depois disto: 1) supabase functions deploy ai-assistant
--               2) supabase secrets set NVIDIA_API_KEY=... EMBED_SYNC_SECRET=...
--               3) seed: curl -X POST .../functions/v1/ai-embed-catalog
--                  -H "x-embed-secret: ..." -d '{"mode":"seed"}'
-- =============================================================================

-- 1) Extensão pgvector --------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- 2) ai_med_embeddings: substituir o esquema antigo pelo novo (tabela vazia) ---
DROP TABLE IF EXISTS public.ai_med_embeddings CASCADE;
CREATE TABLE public.ai_med_embeddings (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome       text NOT NULL,
  descricao  text,
  content    text,
  embedding  vector(4096) NOT NULL,
  fonte      text NOT NULL DEFAULT 'manual', -- manual | embed-catalog | misau
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_med_embeddings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "leitura para autenticados" ON public.ai_med_embeddings;
CREATE POLICY "leitura para autenticados" ON public.ai_med_embeddings
  FOR SELECT TO authenticated USING (true);

-- 3) match_ai_meds: remover TODAS as assinaturas antigas e criar a nova -------
--    (a antiga usa p_query_embedding/p_match_count; a Edge Function chama com
--     nomes query_embedding/match_count — param names fazem parte da assinatura)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'match_ai_meds'
  LOOP
    EXECUTE format('DROP FUNCTION %s CASCADE;', r.sig);
    RAISE NOTICE 'match_ai_meds antiga removida: %', r.sig;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.match_ai_meds(
  query_embedding  vector(4096),
  match_count      int              DEFAULT 5,
  match_threshold  double precision DEFAULT 0.25
)
RETURNS TABLE (
  id         uuid,
  nome       text,
  descricao  text,
  similarity double precision
)
LANGUAGE sql STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
  SELECT e.id,
         e.nome,
         e.descricao,
         1 - (e.embedding <=> query_embedding) AS similarity
  FROM public.ai_med_embeddings e
  WHERE 1 - (e.embedding <=> query_embedding) > match_threshold
  ORDER BY e.embedding <=> query_embedding ASC
  LIMIT LEAST(GREATEST(match_count, 1), 20);
$$;

GRANT EXECUTE ON FUNCTION public.match_ai_meds(vector(4096), int, double precision) TO authenticated;

-- 4) ai_chat_messages: adicionar user_id (o histórico grava quem enviou) ------
ALTER TABLE public.ai_chat_messages
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_ai_chat_messages_user_day
  ON public.ai_chat_messages (user_id, created_at DESC);

-- 5) ai_vision_logs: adicionar result (o código novo escreve result) ----------
--    A coluna antiga response mantém-se para o histórico que lá estiver.
ALTER TABLE public.ai_vision_logs ADD COLUMN IF NOT EXISTS result text;

-- 6) ai_chat_sessions: garantir colunas que o código novo usa -----------------
ALTER TABLE public.ai_chat_sessions ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.ai_chat_sessions ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 7) Quota diária — recriar com a definição canónica (60/dia) -----------------
CREATE OR REPLACE FUNCTION public.ai_chat_usage_today()
RETURNS int
LANGUAGE sql STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT count(*)::int
  FROM public.ai_chat_messages
  WHERE user_id = auth.uid()
    AND role = 'user'
    AND created_at >= date_trunc('day', now());
$$;

GRANT EXECUTE ON FUNCTION public.ai_chat_usage_today() TO authenticated;

-- 8) SMOKE TESTS --------------------------------------------------------------
SELECT 'ai_med_embeddings' AS tabela, count(*) FROM public.ai_med_embeddings
UNION ALL SELECT 'ai_chat_sessions', count(*) FROM public.ai_chat_sessions
UNION ALL SELECT 'ai_chat_messages', count(*) FROM public.ai_chat_messages
UNION ALL SELECT 'ai_vision_logs',   count(*) FROM public.ai_vision_logs;

-- Validar a nova assinatura do RPC (vector nulo → devolve vazio, só prova que existe)
SELECT public.match_ai_meds(NULL::extensions.vector(4096), 3, 0.25);

-- Validar quota
SELECT public.ai_chat_usage_today();

-- Esperado: 4 tabelas listadas (todas com contagem 0 ou do histórico existente),
-- match_ai_meds a devolver 0 linhas e quota a devolver 0.
