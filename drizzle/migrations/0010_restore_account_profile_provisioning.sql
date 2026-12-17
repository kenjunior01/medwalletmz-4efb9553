CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE OR REPLACE FUNCTION public.ensure_current_user_profile() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_meta jsonb; v_email text; v_country text;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
 SELECT raw_user_meta_data, email INTO v_meta, v_email FROM auth.users WHERE id = v_uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'Account not found' USING ERRCODE = '42501'; END IF;
 SELECT id INTO v_country FROM public.countries WHERE id = v_meta->>'country_id';
 v_country := coalesce(v_country, 'MZ');
 INSERT INTO public.profiles(user_id,full_name,phone,email,country_id,user_type)
 VALUES(v_uid,left(coalesce(nullif(v_meta->>'full_name',''),nullif(v_meta->>'name',''),split_part(v_email,'@',1)),200),left(v_meta->>'phone',40),v_email,v_country,CASE WHEN v_meta->>'user_type' IN ('patient','health_worker','rider','promoter') THEN v_meta->>'user_type' ELSE 'patient' END)
 ON CONFLICT(user_id) DO UPDATE SET full_name=coalesce(public.profiles.full_name,excluded.full_name),phone=coalesce(public.profiles.phone,excluded.phone),email=coalesce(public.profiles.email,excluded.email),user_type=coalesce(public.profiles.user_type,excluded.user_type);
 INSERT INTO public.user_roles(user_id,role) VALUES(v_uid,'customer') ON CONFLICT DO NOTHING;
 INSERT INTO public.patient_profiles(user_id) VALUES(v_uid) ON CONFLICT DO NOTHING;
 INSERT INTO public.wallets(user_id) VALUES(v_uid) ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.ensure_current_user_profile() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ensure_current_user_profile() TO authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC,anon,authenticated;