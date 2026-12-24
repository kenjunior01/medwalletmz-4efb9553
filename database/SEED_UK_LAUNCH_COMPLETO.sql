-- ============================================================================
-- SEED_UK_LAUNCH_COMPLETO.sql — MedWallet: Reino Unido (GB) + dependências
-- ============================================================================
-- Este script cria TODAS as dependências necessárias e insere os dados do UK.
-- Correr no Supabase Studio → SQL Editor.
-- Idempotente (pode correr várias vezes).
-- ============================================================================

-- -----------------------------------------------------------
-- 1) GARANTIR QUE A TABELA countries EXISTE
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.countries (
  id text PRIMARY KEY,
  name text NOT NULL,
  currency_code text NOT NULL,
  currency_symbol text NOT NULL,
  phone_code text,
  flag_url text,
  is_active boolean DEFAULT true,
  config jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- -----------------------------------------------------------
-- 2) GARANTIR QUE A TABELA regional_content EXISTE
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.regional_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code text NOT NULL,
  content_type text NOT NULL,
  title text NOT NULL,
  description text,
  content_body jsonb DEFAULT '{}'::jsonb,
  language text NOT NULL DEFAULT 'en',
  is_active boolean DEFAULT true,
  is_pinned boolean DEFAULT false,
  accent_color text,
  cta_label text,
  cta_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- -----------------------------------------------------------
-- 3) GARANTIR QUE A TABELA country_onboarding EXISTE
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.country_onboarding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code text NOT NULL,
  country_name text NOT NULL,
  current_step text NOT NULL DEFAULT 'basics',
  progress_percentage integer DEFAULT 0,
  wizard_data jsonb DEFAULT '{}'::jsonb,
  is_activated boolean DEFAULT false,
  activated_at timestamptz,
  started_by uuid,
  started_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- -----------------------------------------------------------
-- 4) INSERT/PAÍS GB (idempotente)
-- -----------------------------------------------------------
INSERT INTO public.countries (id, name, currency_code, currency_symbol, phone_code, flag_url, is_active, config)
VALUES (
  'GB',
  'United Kingdom',
  'GBP',
  '£',
  '+44',
  NULL,
  true,
  '{
    "cities": ["London", "Manchester", "Birmingham", "Glasgow", "Leeds", "Bristol"],
    "phone_placeholder": "+44 7XXX XXXXXX",
    "health_categories": ["clinic", "hospital", "laboratory"],
    "features": ["health_records", "medication_reminders", "family_profiles", "document_sharing"],
    "emergency": { "primary": "999", "secondary": "NHS 111", "note": "111 for urgent but not life-threatening; 999 for life-threatening emergencies" },
    "regulator": "NHS England / CQC / MHRA",
    "payment_methods": [
      { "id": "stripe", "name": "Credit/Debit Card", "type": "card", "icon": "💳" },
      { "id": "apple_pay", "name": "Apple Pay", "type": "wallet", "icon": "🍎" }
    ],
    "support": {
      "email": "support.uk@medwalletmz.online"
    }
  }'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  currency_code = EXCLUDED.currency_code,
  currency_symbol = EXCLUDED.currency_symbol,
  phone_code = EXCLUDED.phone_code,
  flag_url = EXCLUDED.flag_url,
  is_active = EXCLUDED.is_active,
  config = EXCLUDED.config,
  updated_at = now();

-- -----------------------------------------------------------
-- 5) CONTEÚDO REGIONAL UK (idempotente)
-- -----------------------------------------------------------

INSERT INTO public.regional_content
  (country_code, content_type, title, description, content_body, language, is_active, is_pinned, accent_color, cta_label, cta_url)
SELECT 'GB', 'emergency_notice',
  'NHS urgent help: 999 and 111',
  'Call 999 for life-threatening emergencies (chest pain, severe bleeding, stroke signs, difficulty breathing). Call NHS 111 or go to 111.nhs.uk for urgent help when it is not life-threatening.',
  '{"primary":"999","secondary":"111","online":"111.nhs.uk","when_999":["chest pain","severe bleeding","stroke signs (face drooping, arm weakness, speech)","difficulty breathing","unconsciousness"],"when_111":["urgent advice","illness that is getting worse","medicines questions","you are not sure who to call"]}'::jsonb,
  'en', true, true, '#dc2626', 'NHS 111 online', 'https://111.nhs.uk/'
WHERE NOT EXISTS (
  SELECT 1 FROM public.regional_content WHERE country_code = 'GB' AND content_type = 'emergency_notice' AND title = 'NHS urgent help: 999 and 111'
);

INSERT INTO public.regional_content
  (country_code, content_type, title, description, content_body, language, is_active, accent_color, cta_label, cta_url)
SELECT 'GB', 'local_tip',
  'Community pharmacy first',
  'For minor illnesses (coughs, sore throat, headaches, sinusitis), your local community pharmacy can give clinical advice and some prescription-only medicines under the NHS Pharmacy First scheme — no GP appointment needed.',
  '{"scheme":"NHS Pharmacy First","services":["clinical assessment for 7 common conditions","emergency contraception","blood pressure checks","flu vaccination (seasonal)"]}'::jsonb,
  'en', true, '#1e3a8a', 'Find a pharmacy', NULL
WHERE NOT EXISTS (
  SELECT 1 FROM public.regional_content WHERE country_code = 'GB' AND content_type = 'local_tip' AND title = 'Community pharmacy first'
);

INSERT INTO public.regional_content
  (country_code, content_type, title, description, content_body, language, is_active, accent_color, cta_label, cta_url)
SELECT 'GB', 'health_campaign',
  'Flu and COVID-19 vaccination',
  'Seasonal flu and COVID-19 vaccines are offered every autumn/winter to people at higher risk (65+, pregnant, long-term conditions, carers, health and social care workers). Booking is free on the NHS.',
  '{"season":"autumn/winter","eligible":["65 and over","pregnant","long-term conditions","carers","health and social care staff"],"how":"book via GP surgery, NHS App or a local pharmacy"}'::jsonb,
  'en', true, '#007749', 'NHS vaccination page', 'https://www.nhs.uk/vaccinations/'
WHERE NOT EXISTS (
  SELECT 1 FROM public.regional_content WHERE country_code = 'GB' AND content_type = 'health_campaign' AND title = 'Flu and COVID-19 vaccination'
);

INSERT INTO public.regional_content
  (country_code, content_type, title, description, content_body, language, is_active, accent_color, cta_label, cta_url)
SELECT 'GB', 'partner_highlight',
  'NHS App — your health record in your pocket',
  'The free NHS App lets you book GP appointments, order repeat prescriptions, view your GP health record and get NHS advice — a natural companion to MedWallet for your documents and reminders.',
  '{"partner":"NHS Digital","features":["GP appointments","repeat prescriptions","health record","NHS advice"]}'::jsonb,
  'en', true, '#1e3a8a', 'Learn about the NHS App', 'https://www.nhs.uk/nhs-app/'
WHERE NOT EXISTS (
  SELECT 1 FROM public.regional_content WHERE country_code = 'GB' AND content_type = 'partner_highlight' AND title = 'NHS App — your health record in your pocket'
);

-- -----------------------------------------------------------
-- 6) COUNTRY_ONBOARDING GB (idempotente)
-- -----------------------------------------------------------
-- Tenta obter um admin existente; se não houver, insere com started_by NULL (será preenchido depois)
DO $$
DECLARE
  admin_id uuid;
BEGIN
  -- Tenta encontrar um admin existente
  SELECT ur.user_id INTO admin_id
  FROM public.user_roles ur
  WHERE ur.role = 'admin'
  ORDER BY ur.user_id
  LIMIT 1;

  -- Se não houver admin, tentamos usar qualquer usuário existente como started_by
  IF admin_id IS NULL THEN
    SELECT ur.user_id INTO admin_id
    FROM public.user_roles ur
    ORDER BY ur.user_id
    LIMIT 1;
  END IF;

  -- Insere ou atualiza o onboarding GB
  INSERT INTO public.country_onboarding (
    country_code, country_name, current_step, progress_percentage, wizard_data,
    is_activated, activated_at, started_by
  )
  VALUES (
    'GB', 'United Kingdom', 'completed', 100,
    '{
      "strategy": "launch_region_default",
      "language": "en-GB",
      "currency": "GBP",
      "timezone": "Europe/London",
      "regulator": "NHS England / CQC / MHRA",
      "emergency_numbers": { "primary": "999", "secondary": "NHS 111" },
      "region_detect": { "provider": "geojs", "fallback": "GB", "only_switch_if_data": true },
      "payments": ["stripe", "apple_pay", "paypal_uk"],
      "notes": "Primeira região de lançamento. Deteção por IP só aplica países com dados; escolha manual tem sempre prioridade."
    }'::jsonb,
    true, now(), admin_id
  )
  ON CONFLICT (country_code) DO UPDATE SET
    current_step = 'completed',
    progress_percentage = 100,
    wizard_data = EXCLUDED.wizard_data,
    is_activated = true,
    activated_at = COALESCE(public.country_onboarding.activated_at, now()),
    updated_at = now();
END $$;

-- -----------------------------------------------------------
-- 7) VERIFICAÇÃO FINAL
-- -----------------------------------------------------------
SELECT 'PAÍS GB:' AS info, id, name, currency_code, currency_symbol, is_active
FROM public.countries WHERE id = 'GB';

SELECT 'CONTEÚDO REGIONAL:' AS info, content_type, title, language, is_active
FROM public.regional_content WHERE country_code = 'GB' ORDER BY content_type;

SELECT 'ONBOARDING GB:' AS info, country_code, country_name, current_step, progress_percentage, is_activated
FROM public.country_onboarding WHERE country_code = 'GB';
