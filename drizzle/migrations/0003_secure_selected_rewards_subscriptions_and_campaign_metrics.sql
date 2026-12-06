ALTER TABLE public.user_challenges ADD COLUMN IF NOT EXISTS progress_verified_at timestamptz;
CREATE OR REPLACE FUNCTION public.guard_challenge_progress() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF current_user IN ('anon','authenticated') AND NOT public.has_role(auth.uid(),'admin') THEN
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
END $$;
REVOKE ALL ON FUNCTION public.guard_challenge_progress() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_challenge_progress BEFORE INSERT OR UPDATE ON public.user_challenges FOR EACH ROW EXECUTE FUNCTION public.guard_challenge_progress();
CREATE POLICY "Admins verify challenge progress" ON public.user_challenges FOR UPDATE TO authenticated USING ((SELECT public.has_role(auth.uid(),'admin'))) WITH CHECK ((SELECT public.has_role(auth.uid(),'admin')));
CREATE POLICY "Admins read challenge progress" ON public.user_challenges FOR SELECT TO authenticated USING ((SELECT public.has_role(auth.uid(),'admin')));
CREATE OR REPLACE FUNCTION public.claim_challenge_reward(p_challenge_id uuid) RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); c public.challenges%ROWTYPE; progress public.user_challenges%ROWTYPE; coins int; xp int;
BEGIN
 IF u IS NULL THEN RETURN json_build_object('success',false,'error','not_authenticated'); END IF;
 SELECT * INTO c FROM public.challenges WHERE id=p_challenge_id;
 IF NOT FOUND THEN RETURN json_build_object('success',false,'error','challenge_not_found'); END IF;
 SELECT * INTO progress FROM public.user_challenges WHERE user_id=u AND challenge_id=c.id FOR UPDATE;
 IF NOT FOUND THEN RETURN json_build_object('success',false,'error','not_enrolled'); END IF;
 IF progress.completed_at IS NOT NULL THEN RETURN json_build_object('success',false,'error','already_claimed'); END IF;
 IF NOT COALESCE(c.is_active,false) OR c.starts_at>now() OR c.ends_at<now() THEN RETURN json_build_object('success',false,'error','challenge_not_active'); END IF;
 IF progress.progress_verified_at IS NULL OR progress.current_value<c.target_value THEN RETURN json_build_object('success',false,'error','target_not_reached'); END IF;
 UPDATE public.user_challenges SET completed_at=now() WHERE id=progress.id;
 INSERT INTO public.user_gamification(user_id,joy_coins,experience_points) VALUES(u,COALESCE(c.joy_coins_reward,0),COALESCE(c.xp_reward,0)) ON CONFLICT(user_id) DO UPDATE SET joy_coins=user_gamification.joy_coins+EXCLUDED.joy_coins,experience_points=user_gamification.experience_points+EXCLUDED.experience_points,updated_at=now() RETURNING joy_coins,experience_points INTO coins,xp;
 UPDATE public.user_gamification SET current_level=GREATEST(1,FLOOR(xp/500.0)::int+1) WHERE user_id=u;
 IF c.joy_coins_reward>0 THEN INSERT INTO public.joy_coin_transactions(user_id,amount,transaction_type,description,reference_id) VALUES(u,c.joy_coins_reward,'challenge_reward','Recompensa do desafio: '||c.title,c.id::text); END IF;
 RETURN json_build_object('success',true,'joy_coins_awarded',c.joy_coins_reward,'xp_awarded',c.xp_reward,'total_joy_coins',coins,'total_xp',xp,'level',GREATEST(1,FLOOR(xp/500.0)::int+1));
END $$;
REVOKE ALL ON FUNCTION public.claim_challenge_reward(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_challenge_reward(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.guard_donation_completion() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF OLD.status='completed' AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.donor_user_id IS DISTINCT FROM OLD.donor_user_id OR NEW.request_id IS DISTINCT FROM OLD.request_id OR NEW.completed_at IS DISTINCT FROM OLD.completed_at) THEN RAISE EXCEPTION 'Completed donation cannot be reopened' USING ERRCODE='42501'; END IF;
  IF NEW.donor_user_id IS DISTINCT FROM OLD.donor_user_id OR NEW.request_id IS DISTINCT FROM OLD.request_id THEN RAISE EXCEPTION 'Donation identity cannot change' USING ERRCODE='42501'; END IF;
 END IF;
 IF current_user IN ('anon','authenticated') AND NOT public.has_role(auth.uid(),'admin') THEN
  IF TG_OP='INSERT' THEN
   IF NEW.status IS DISTINCT FROM 'offered' OR NEW.completed_at IS NOT NULL THEN RAISE EXCEPTION 'Donation requires confirmation' USING ERRCODE='42501'; END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='completed' OR NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN RAISE EXCEPTION 'Donation requires confirmation' USING ERRCODE='42501'; END IF;
 END IF;
 IF NEW.status='completed' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'completed') THEN NEW.completed_at:=now(); END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_donation_completion() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_donation_completion BEFORE INSERT OR UPDATE ON public.blood_donation_matches FOR EACH ROW EXECUTE FUNCTION public.guard_donation_completion();
CREATE OR REPLACE FUNCTION public.guard_subscription_activation() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF current_user NOT IN ('anon','authenticated') OR public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
 IF NEW.status IS DISTINCT FROM 'pending' OR NEW.payment_method='free_trial' OR NEW.started_at IS NOT NULL OR NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL THEN RAISE EXCEPTION 'Subscription activation requires approval' USING ERRCODE='42501'; END IF;
 IF TG_OP='UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'Subscription owner cannot change' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_subscription_activation() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_subscription_activation BEFORE INSERT OR UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.guard_subscription_activation();
CREATE OR REPLACE FUNCTION public.start_free_trial(p_plan_slug text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); plan uuid; sid uuid; expiry timestamptz:=now()+interval '30 days';
BEGIN
 IF u IS NULL THEN RETURN jsonb_build_object('success',false,'errorCode','NO_USER'); END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(u::text,773));
 IF p_plan_slug NOT IN ('plus-individual','plus-gravida','plus-cronico','premium-individual') OR p_plan_slug IS NULL THEN RETURN jsonb_build_object('success',false,'errorCode','PLAN_NOT_ELIGIBLE'); END IF;
 IF EXISTS(SELECT 1 FROM public.subscriptions WHERE user_id=u AND (payment_method='free_trial' OR admin_notes ILIKE '%FREE_TRIAL%')) THEN RETURN jsonb_build_object('success',false,'errorCode','ALREADY_USED_TRIAL'); END IF;
 IF EXISTS(SELECT 1 FROM public.subscriptions WHERE user_id=u AND status='active' AND (expires_at IS NULL OR expires_at>now())) THEN RETURN jsonb_build_object('success',false,'errorCode','ALREADY_ACTIVE'); END IF;
 SELECT id INTO plan FROM public.subscription_plans WHERE slug=p_plan_slug AND is_active;
 IF plan IS NULL THEN RETURN jsonb_build_object('success',false,'errorCode','PLAN_NO_UUID'); END IF;
 INSERT INTO public.subscriptions(user_id,plan_id,status,payment_method,amount_paid,started_at,expires_at,admin_notes) VALUES(u,plan,'active','free_trial',0,now(),expiry,'FREE_TRIAL · '||p_plan_slug||' · 30d') RETURNING id INTO sid;
 RETURN jsonb_build_object('success',true,'subscriptionId',sid,'expiresAt',expiry);
END $$;
REVOKE ALL ON FUNCTION public.start_free_trial(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_free_trial(text) TO authenticated;
REVOKE ALL ON FUNCTION public.award_pulse_points(text,integer,integer) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.score_education_answers(p_article_id text,p_answers integer[]) RETURNS integer LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE key integer[]; correct int:=0; i int;
BEGIN
 key:=CASE p_article_id WHEN 'malaria-sintomas-tratamento' THEN ARRAY[0,1,0] WHEN 'tb-sintomas-tratamento' THEN ARRAY[0,0,1] WHEN 'gravidez-cuidados-pre-natais' THEN ARRAY[1,0,0] WHEN 'arv-adesao-tratamento' THEN ARRAY[0,0,0] WHEN 'nutricao-crianca-1000-dias' THEN ARRAY[0,0,0] WHEN 'hipertensao-diabetes-cronicos' THEN ARRAY[0,0,0] ELSE NULL END;
 IF key IS NULL OR p_answers IS NULL OR array_ndims(p_answers)<>1 OR array_lower(p_answers,1)<>1 OR cardinality(p_answers)<>cardinality(key) THEN RAISE EXCEPTION 'Invalid quiz submission' USING ERRCODE='22023'; END IF;
 FOR i IN 1..cardinality(key) LOOP
  IF p_answers[i] IS NULL OR p_answers[i]<0 OR p_answers[i]>2 THEN RAISE EXCEPTION 'Invalid quiz answer' USING ERRCODE='22023'; END IF;
  IF p_answers[i]=key[i] THEN correct:=correct+1; END IF;
 END LOOP;
 RETURN correct;
END $$;
REVOKE ALL ON FUNCTION public.score_education_answers(text,integer[]) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.submit_education_quiz(p_article_id text,p_answers integer[]) RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE correct int;
BEGIN
 IF auth.uid() IS NULL THEN RETURN json_build_object('success',false,'error','not_authenticated'); END IF;
 correct:=public.score_education_answers(p_article_id,p_answers);
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,774));
 RETURN public.award_pulse_points(p_article_id,correct,10);
END $$;
REVOKE ALL ON FUNCTION public.submit_education_quiz(text,integer[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_education_quiz(text,integer[]) TO authenticated;
CREATE OR REPLACE FUNCTION public.increment_content_clicks(content_id uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'regional_manager') OR public.has_role(auth.uid(),'regional_ceo')) THEN RAISE EXCEPTION 'Campaign metrics require manager access' USING ERRCODE='42501'; END IF;
 UPDATE public.regional_content SET clicks_count=COALESCE(clicks_count,0)+1 WHERE id=content_id AND is_active;
END $$;
REVOKE ALL ON FUNCTION public.increment_content_clicks(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.increment_content_clicks(uuid) TO authenticated,service_role;