-- ============================================================
-- SEED_UK_LAUNCH.sql — Lançamento MedWallet: Reino Unido (GB)
-- Estratégia: GB é a região PADRÃO de lançamento (fallback de toda a app);
-- a deteção por IP só muda a região se o país detetado tiver dados.
-- Correr no Supabase Studio → SQL Editor. Idempotente (pode correr 2×).
-- ============================================================

-- -----------------------------------------------------------
-- 1) PAÍS GB activo — garante que a deteção por IP e o seletor
--    manual têm sempre o Reino Unido disponível.
--    (A app também tem GB em STATIC_COUNTRIES; esta linha garante
--     a presença na tabela `countries` com is_active = true.)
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
  is_active = EXCLUDED.is_active,
  config = EXCLUDED.config,
  updated_at = now();

-- -----------------------------------------------------------
-- 2) REGIONAL_CONTENT — conteúdo NHS para a home do Reino Unido
--    (language 'en'; só insere se ainda não existir título igual)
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
-- 3) COUNTRY_ONBOARDING — wizard de ativação da região GB.
--    `started_by` tem NOT NULL REFERENCES auth.users(id): só inserimos
--    se existir um admin em user_roles (caso contrário, apenas aviso).
-- -----------------------------------------------------------
DO $$
DECLARE
  admin_id uuid;
BEGIN
  SELECT ur.user_id INTO admin_id
  FROM public.user_roles ur
  WHERE ur.role = 'admin'
  ORDER BY ur.user_id
  LIMIT 1;

  IF admin_id IS NULL THEN
    RAISE NOTICE 'country_onboarding GB NAO inserido: nenhum utilizador com role admin encontrado em user_roles.';
  ELSE
    INSERT INTO public.country_onboarding
      (country_code, country_name, current_step, progress_percentage, wizard_data, is_activated, activated_at, started_by)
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
  END IF;
END $$;

-- -----------------------------------------------------------
-- 4) VERIFICAÇÃO (resultado esperado: GB activo + 4 conteúdos + onboarding)
-- -----------------------------------------------------------
SELECT id, name, currency_code, currency_symbol, is_active
FROM public.countries WHERE id = 'GB';

SELECT content_type, title, language, is_active
FROM public.regional_content WHERE country_code = 'GB' ORDER BY content_type;

SELECT country_code, current_step, progress_percentage, is_activated
FROM public.country_onboarding WHERE country_code = 'GB';
