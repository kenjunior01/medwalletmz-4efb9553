-- 1. Challenge progress: administrators cannot verify their own progress.
CREATE OR REPLACE FUNCTION public.guard_challenge_progress()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE own_row boolean := COALESCE(NEW.user_id = auth.uid(), false);
BEGIN
 IF TG_OP='UPDATE' THEN own_row := own_row OR COALESCE(OLD.user_id = auth.uid(), false); END IF;
 IF current_user IN ('anon','authenticated') AND (own_row OR NOT public.has_role(auth.uid(),'admin')) THEN
  IF TG_OP='INSERT' THEN
   IF NEW.current_value<>0 OR NEW.completed_at IS NOT NULL OR NEW.progress_verified_at IS NOT NULL THEN RAISE EXCEPTION 'Challenge progress requires verification' USING ERRCODE='42501'; END IF;
  ELSE
   IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.challenge_id IS DISTINCT FROM OLD.challenge_id OR NEW.current_value IS DISTINCT FROM OLD.current_value OR NEW.completed_at IS DISTINCT FROM OLD.completed_at OR NEW.progress_verified_at IS DISTINCT FROM OLD.progress_verified_at THEN RAISE EXCEPTION 'Challenge progress requires verification' USING ERRCODE='42501'; END IF;
  END IF;
 ELSE
  IF TG_OP='INSERT' THEN NEW.progress_verified_at:=now();
  ELSIF NEW.current_value IS DISTINCT FROM OLD.current_value THEN NEW.progress_verified_at:=now(); END IF;
 END IF;
 RETURN NEW;
END $function$;

-- 2. Blood donations: administrators cannot complete their own donation.
CREATE OR REPLACE FUNCTION public.guard_donation_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE own_row boolean := COALESCE(NEW.donor_user_id = auth.uid(), false);
BEGIN
 IF TG_OP='UPDATE' THEN
  own_row := own_row OR COALESCE(OLD.donor_user_id = auth.uid(), false);
  IF OLD.status='completed' AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.donor_user_id IS DISTINCT FROM OLD.donor_user_id OR NEW.request_id IS DISTINCT FROM OLD.request_id OR NEW.completed_at IS DISTINCT FROM OLD.completed_at) THEN RAISE EXCEPTION 'Completed donation cannot be reopened' USING ERRCODE='42501'; END IF;
  IF NEW.donor_user_id IS DISTINCT FROM OLD.donor_user_id OR NEW.request_id IS DISTINCT FROM OLD.request_id THEN RAISE EXCEPTION 'Donation identity cannot change' USING ERRCODE='42501'; END IF;
 END IF;
 IF current_user IN ('anon','authenticated') AND (own_row OR NOT public.has_role(auth.uid(),'admin')) THEN
  IF TG_OP='INSERT' THEN
   IF NEW.status IS DISTINCT FROM 'offered' OR NEW.completed_at IS NOT NULL THEN RAISE EXCEPTION 'Donation requires confirmation' USING ERRCODE='42501'; END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='completed' OR NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN RAISE EXCEPTION 'Donation requires confirmation' USING ERRCODE='42501'; END IF;
 END IF;
 IF NEW.status='completed' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'completed') THEN NEW.completed_at:=now(); END IF;
 RETURN NEW;
END $function$;

-- 3. Donor verification: nobody verifies their own donor record.
CREATE OR REPLACE FUNCTION public.guard_donor_verification()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE own_row boolean := COALESCE(NEW.user_id = auth.uid(), false);
BEGIN
 IF current_user NOT IN ('anon','authenticated') THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' THEN own_row := own_row OR COALESCE(OLD.user_id = auth.uid(), false); END IF;
 IF NOT own_row AND public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.verified_at IS NOT NULL THEN RAISE EXCEPTION 'Verification requires approval' USING ERRCODE='42501'; END IF;
 ELSIF NEW.verified_at IS DISTINCT FROM OLD.verified_at OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
  RAISE EXCEPTION 'Verification requires approval' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.guard_donor_verification() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_donor_verification ON public.blood_donors;
CREATE TRIGGER guard_donor_verification BEFORE INSERT OR UPDATE ON public.blood_donors
 FOR EACH ROW EXECUTE FUNCTION public.guard_donor_verification();

-- 4. Health score: streak values change only through the server check-in.
CREATE OR REPLACE FUNCTION public.guard_selected_privileged_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE n jsonb := to_jsonb(NEW); o jsonb; field text;
BEGIN
 IF current_user NOT IN ('anon','authenticated') THEN RETURN NEW; END IF;
 IF public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' THEN
  o:=to_jsonb(OLD);
  FOREACH field IN ARRAY TG_ARGV LOOP
   IF n->field IS DISTINCT FROM o->field THEN RAISE EXCEPTION 'Protected field' USING ERRCODE='42501'; END IF;
  END LOOP;
 ELSE
  FOREACH field IN ARRAY TG_ARGV LOOP
   IF field='is_verified' AND COALESCE((n->>field)::boolean,false) THEN RAISE EXCEPTION 'Verification requires approval' USING ERRCODE='42501'; END IF;
   IF field='verified_at' AND n->>field IS NOT NULL THEN RAISE EXCEPTION 'Verification requires approval' USING ERRCODE='42501'; END IF;
   IF field IN ('joy_coins','experience_points','streak_days') AND COALESCE((n->>field)::numeric,0)<>0 THEN RAISE EXCEPTION 'Rewards require verified activity' USING ERRCODE='42501'; END IF;
   IF field='last_check_in_date' AND n->>field IS NOT NULL THEN RAISE EXCEPTION 'Rewards require verified activity' USING ERRCODE='42501'; END IF;
   IF field='current_level' AND COALESCE((n->>field)::numeric,1)<>1 THEN RAISE EXCEPTION 'Rewards require verified activity' USING ERRCODE='42501'; END IF;
  END LOOP;
 END IF;
 RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS guard_gamification_balance ON public.user_gamification;
CREATE TRIGGER guard_gamification_balance BEFORE INSERT OR UPDATE ON public.user_gamification
 FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('joy_coins','experience_points','current_level','streak_days','last_check_in_date');

-- 5. Consultations: patients may only cancel; clinicians start and complete.
CREATE OR REPLACE FUNCTION public.guard_consultation_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
 IF current_user NOT IN ('anon','authenticated') THEN RETURN NEW; END IF;
 IF public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
 IF OLD.doctor_id = auth.uid() AND OLD.patient_id IS DISTINCT FROM auth.uid() THEN RETURN NEW; END IF;
 IF NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN
  RAISE EXCEPTION 'Only the clinician can complete this consultation' USING ERRCODE='42501';
 END IF;
 IF NEW.status IS DISTINCT FROM OLD.status AND (OLD.status='completed' OR NEW.status IS DISTINCT FROM 'cancelled') THEN
  RAISE EXCEPTION 'Only the clinician can change this consultation status' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.guard_consultation_status() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_consultation_status ON public.consultations;
CREATE TRIGGER guard_consultation_status BEFORE UPDATE ON public.consultations
 FOR EACH ROW EXECUTE FUNCTION public.guard_consultation_status();

-- 6. Content views: signed-in readers only, published content only.
CREATE OR REPLACE FUNCTION public.increment_content_views(content_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  UPDATE public.regional_content
     SET views_count = COALESCE(views_count, 0) + 1
   WHERE id = content_id
     AND auth.uid() IS NOT NULL
     AND is_active = true
     AND (starts_at IS NULL OR starts_at <= now())
     AND (ends_at IS NULL OR ends_at >= now());
$function$;
REVOKE ALL ON FUNCTION public.increment_content_views(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_content_views(uuid) TO authenticated, service_role;

-- 7. Manual M-Pesa top-ups: no self-confirmation, mandatory unique transaction ID.
CREATE UNIQUE INDEX IF NOT EXISTS mpesa_confirmed_transaction_unique
  ON public.mpesa_manual_payments (upper(btrim(mpesa_transaction_id)))
  WHERE status = 'confirmed' AND mpesa_transaction_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.confirm_mpesa_payment(_id uuid, _mpesa_tx_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  p record;
  credited jsonb;
  tx text;
BEGIN
  IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'country_manager')) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
  END IF;
  SELECT * INTO p FROM public.mpesa_manual_payments WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  IF p.status <> 'pending' THEN RAISE EXCEPTION 'already_%', p.status; END IF;
  IF p.user_id IS NULL THEN RAISE EXCEPTION 'no_user_linked'; END IF;
  IF p.user_id = auth.uid() THEN
    RAISE EXCEPTION 'self_confirmation_not_allowed' USING ERRCODE='42501';
  END IF;

  tx := upper(btrim(COALESCE(NULLIF(btrim(_mpesa_tx_id), ''), p.mpesa_transaction_id, '')));
  IF tx !~ '^[A-Z0-9]{8,20}$' THEN RAISE EXCEPTION 'transaction_id_required'; END IF;
  IF EXISTS (SELECT 1 FROM public.mpesa_manual_payments
              WHERE id <> _id AND status = 'confirmed' AND upper(btrim(mpesa_transaction_id)) = tx) THEN
    RAISE EXCEPTION 'transaction_id_already_used';
  END IF;

  credited := public.wallet_deposit(p.user_id, p.amount_mzn, 'mpesa_manual', _id);

  UPDATE public.mpesa_manual_payments
     SET status = 'confirmed',
         confirmed_at = now(),
         confirmed_by = auth.uid(),
         mpesa_transaction_id = tx
   WHERE id = _id;

  RETURN jsonb_build_object('ok', true, 'balance', credited->'balance');
END; $function$;
REVOKE ALL ON FUNCTION public.confirm_mpesa_payment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_mpesa_payment(uuid, text) TO authenticated, service_role;