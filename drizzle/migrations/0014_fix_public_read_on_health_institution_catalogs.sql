DROP POLICY IF EXISTS "hospitals public read" ON public.hospitals;
CREATE POLICY "hospitals public read"
  ON public.hospitals
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "labs public read" ON public.laboratories;
CREATE POLICY "labs public read"
  ON public.laboratories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "clinics public read" ON public.medical_clinics;
CREATE POLICY "clinics public read"
  ON public.medical_clinics
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "pharm public read" ON public.pharmacies;
CREATE POLICY "pharm public read"
  ON public.pharmacies
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);