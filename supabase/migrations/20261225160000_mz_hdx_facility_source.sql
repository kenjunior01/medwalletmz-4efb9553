-- MedWallet MZ — fonte nacional histórica de estabelecimentos de saúde
-- Fonte: HDX, SIS-MA/MISAU, publicado sob Public Domain / CC0.
-- Estes registros entram em curadoria e não são publicados automaticamente.

ALTER TABLE public.place_proposals
  DROP CONSTRAINT IF EXISTS place_proposals_source_check;

ALTER TABLE public.place_proposals
  ADD CONSTRAINT place_proposals_source_check
  CHECK (source IN ('google_places', 'user_submit', 'sisma_hdx_cc0_2017'));

COMMENT ON COLUMN public.place_proposals.source IS
  'Origem da proposta. sisma_hdx_cc0_2017 é a lista histórica CC0 do HDX; requer verificação antes de publicação.';

CREATE INDEX IF NOT EXISTS idx_place_proposals_hdx_source
  ON public.place_proposals (source, city, status);
