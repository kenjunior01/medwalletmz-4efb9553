ALTER TABLE public.clinics
  ADD COLUMN IF NOT EXISTS beds_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS operating_hours text NOT NULL DEFAULT '';

ALTER TABLE public.doctor_profiles
  ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS specialization text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS education text NOT NULL DEFAULT '';

ALTER TABLE public.patient_profiles
  ADD COLUMN IF NOT EXISTS medical_id text;

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS delivery_radius_km numeric,
  ADD COLUMN IF NOT EXISTS operating_hours text NOT NULL DEFAULT '';
