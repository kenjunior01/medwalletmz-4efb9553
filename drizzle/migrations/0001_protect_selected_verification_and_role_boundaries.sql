CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE bonus_amt numeric;
BEGIN
 INSERT INTO public.profiles (user_id, full_name) VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name') ON CONFLICT DO NOTHING;
 INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
 INSERT INTO public.patient_profiles (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
 INSERT INTO public.wallets (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
 SELECT COALESCE((value::text)::numeric, 0) INTO bonus_amt FROM public.platform_settings WHERE key = 'welcome_bonus_mzn';
 IF COALESCE(bonus_amt, 0) > 0 THEN
  BEGIN PERFORM public.wallet_credit(NEW.id, bonus_amt, 'bonus', NULL, 'Bonus de boas-vindas MedWallet'); EXCEPTION WHEN OTHERS THEN NULL; END;
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.bootstrap_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_admin() TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (
  SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.user_id = r.user_id
  WHERE r.user_id = _user_id AND r.role = _role AND p.is_active IS DISTINCT FROM false
 ) AND (
  auth.role() IS NULL OR auth.role() = 'service_role' OR _user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.user_roles a JOIN public.profiles p ON p.user_id=a.user_id WHERE a.user_id=auth.uid() AND a.role='admin' AND p.is_active IS DISTINCT FROM false)
 );
$$;
CREATE OR REPLACE FUNCTION public.has_free_premium(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.referral_free_rewards WHERE user_id=_user_id AND free_until>now())
 AND (auth.role() IS NULL OR auth.role()='service_role' OR _user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
$$;
CREATE OR REPLACE FUNCTION public.count_patient_referrals(_user_id uuid)
RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.role() IN ('anon','authenticated') AND _user_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN
  RAISE EXCEPTION 'Access denied' USING ERRCODE='42501';
 END IF;
 RETURN (SELECT COUNT(*)::int FROM public.user_referrals r LEFT JOIN public.profiles p ON p.user_id=r.referred_id
 WHERE r.referrer_id=_user_id AND r.status='completed' AND COALESCE(p.user_type,'patient')='patient');
END $$;

CREATE OR REPLACE FUNCTION public.guard_selected_privileged_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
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
   IF field IN ('joy_coins','experience_points') AND COALESCE((n->>field)::numeric,0)<>0 THEN RAISE EXCEPTION 'Rewards require verified activity' USING ERRCODE='42501'; END IF;
   IF field='current_level' AND COALESCE((n->>field)::numeric,1)<>1 THEN RAISE EXCEPTION 'Rewards require verified activity' USING ERRCODE='42501'; END IF;
  END LOOP;
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_selected_privileged_fields() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_selected_privileged_fields() TO authenticated,service_role;
CREATE TRIGGER guard_doctor_verification BEFORE INSERT OR UPDATE ON public.doctor_profiles FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('is_verified');
CREATE TRIGGER guard_clinic_verification BEFORE INSERT OR UPDATE ON public.clinics FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('is_verified');
CREATE TRIGGER guard_donor_verification BEFORE INSERT OR UPDATE ON public.blood_donors FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('verified_at');
CREATE TRIGGER guard_gamification_balance BEFORE INSERT OR UPDATE ON public.user_gamification FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('joy_coins','experience_points','current_level');
CREATE TRIGGER guard_profile_suspension BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('is_active');

CREATE OR REPLACE FUNCTION public.guard_advertisement_review()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 IF current_user IN ('anon','authenticated') AND NOT public.has_role(auth.uid(),'admin') THEN
  IF TG_OP='INSERT' THEN
   IF NEW.status NOT IN ('pending','draft') THEN RAISE EXCEPTION 'Review required' USING ERRCODE='42501'; END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.status NOT IN ('pending','draft') THEN
   RAISE EXCEPTION 'Review required' USING ERRCODE='42501';
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_advertisement_review() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.guard_advertisement_review() TO authenticated,service_role;
CREATE TRIGGER guard_advertisement_review BEFORE INSERT OR UPDATE ON public.advertisements FOR EACH ROW EXECUTE FUNCTION public.guard_advertisement_review();