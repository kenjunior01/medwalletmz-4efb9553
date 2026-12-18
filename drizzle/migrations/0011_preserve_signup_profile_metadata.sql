CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE bonus_amt numeric; v_country text;
BEGIN
 SELECT id INTO v_country FROM public.countries WHERE id = NEW.raw_user_meta_data->>'country_id';
 v_country := coalesce(v_country,'MZ');
 INSERT INTO public.profiles(user_id,full_name,phone,email,country_id,user_type)
 VALUES(NEW.id,left(coalesce(nullif(NEW.raw_user_meta_data->>'full_name',''),nullif(NEW.raw_user_meta_data->>'name',''),split_part(NEW.email,'@',1)),200),left(NEW.raw_user_meta_data->>'phone',40),NEW.email,v_country,CASE WHEN NEW.raw_user_meta_data->>'user_type' IN ('patient','health_worker','rider','promoter','worker','caregiver') THEN NEW.raw_user_meta_data->>'user_type' ELSE 'patient' END) ON CONFLICT DO NOTHING;
 INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'customer') ON CONFLICT DO NOTHING;
 INSERT INTO public.patient_profiles(user_id) VALUES(NEW.id) ON CONFLICT DO NOTHING;
 INSERT INTO public.wallets(user_id) VALUES(NEW.id) ON CONFLICT DO NOTHING;
 SELECT coalesce((value::text)::numeric,0) INTO bonus_amt FROM public.platform_settings WHERE key='welcome_bonus_mzn';
 IF coalesce(bonus_amt,0)>0 THEN BEGIN PERFORM public.wallet_credit(NEW.id,bonus_amt,'bonus',NULL,'Bonus de boas-vindas MedWallet'); EXCEPTION WHEN OTHERS THEN NULL; END; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC,anon,authenticated;