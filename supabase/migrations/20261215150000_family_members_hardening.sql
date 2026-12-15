-- Idempotent hardening for the family care tables.
-- Safe to apply even if an earlier family migration was already executed.

CREATE TABLE IF NOT EXISTS public.family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caretaker_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  relationship text NOT NULL,
  birth_date date,
  gender text,
  blood_type text,
  allergies text[],
  chronic_conditions text[],
  medications text[],
  emergency_contact text,
  can_view_medical boolean DEFAULT true,
  can_book_appointments boolean DEFAULT true,
  can_receive_medication_alerts boolean DEFAULT true,
  medication_alerts_enabled boolean DEFAULT true,
  missed_dose_threshold_minutes integer DEFAULT 60,
  avatar_url text,
  color text DEFAULT '#3B82F6',
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.family_members
  ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS medication_alerts_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS missed_dose_threshold_minutes integer DEFAULT 60,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS color text DEFAULT '#3B82F6';

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'family_members'
      AND policyname = 'Caretakers can CRUD their family members'
  ) THEN
    CREATE POLICY "Caretakers can CRUD their family members"
      ON public.family_members
      FOR ALL
      USING (auth.uid() = caretaker_user_id)
      WITH CHECK (auth.uid() = caretaker_user_id);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.family_medication_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_member_id uuid NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
  caretaker_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  medication_name text NOT NULL,
  scheduled_time time NOT NULL,
  taken_at timestamptz,
  skipped_at timestamptz,
  skipped_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.family_medication_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Caretakers can CRUD family medication logs"
    ON public.family_medication_logs;
END $$;

CREATE POLICY "Caretakers can read owned family medication logs"
  ON public.family_medication_logs
  FOR SELECT
  USING (
    auth.uid() = caretaker_user_id
    AND EXISTS (
      SELECT 1 FROM public.family_members fm
      WHERE fm.id = family_member_id
        AND fm.caretaker_user_id = auth.uid()
    )
  );

CREATE POLICY "Caretakers can insert owned family medication logs"
  ON public.family_medication_logs
  FOR INSERT
  WITH CHECK (
    auth.uid() = caretaker_user_id
    AND EXISTS (
      SELECT 1 FROM public.family_members fm
      WHERE fm.id = family_member_id
        AND fm.caretaker_user_id = auth.uid()
    )
  );

CREATE POLICY "Caretakers can update owned family medication logs"
  ON public.family_medication_logs
  FOR UPDATE
  USING (
    auth.uid() = caretaker_user_id
    AND EXISTS (
      SELECT 1 FROM public.family_members fm
      WHERE fm.id = family_member_id
        AND fm.caretaker_user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = caretaker_user_id
    AND EXISTS (
      SELECT 1 FROM public.family_members fm
      WHERE fm.id = family_member_id
        AND fm.caretaker_user_id = auth.uid()
    )
  );

CREATE POLICY "Caretakers can delete owned family medication logs"
  ON public.family_medication_logs
  FOR DELETE
  USING (
    auth.uid() = caretaker_user_id
    AND EXISTS (
      SELECT 1 FROM public.family_members fm
      WHERE fm.id = family_member_id
        AND fm.caretaker_user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_family_members_caretaker
  ON public.family_members(caretaker_user_id);
CREATE INDEX IF NOT EXISTS idx_family_med_logs_member_date
  ON public.family_medication_logs(family_member_id, created_at DESC);
