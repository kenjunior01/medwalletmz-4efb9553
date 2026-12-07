CREATE TABLE public.uk_subscription_plans (
  slug text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  price_gbp numeric(8, 2) NOT NULL CHECK (price_gbp > 0),
  billing_period text NOT NULL DEFAULT 'monthly' CHECK (billing_period = 'monthly'),
  trial_days integer NOT NULL DEFAULT 14 CHECK (trial_days = 14),
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  badge text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.uk_subscription_plans
  (slug, name, description, price_gbp, features, badge, sort_order)
VALUES
  ('basic', 'Basic', 'Personal health information, organised in one place.', 4.99,
    '["Organise health records and documents", "Medication reminders", "Private health timeline"]'::jsonb,
    NULL, 1),
  ('family', 'Family', 'Coordinate health information for the people you care for.', 7.99,
    '["Everything in Basic", "Family health profiles", "Share selected information with carers"]'::jsonb,
    'Most popular', 2),
  ('premium', 'Premium', 'More room for your family’s health information and care coordination.', 12.99,
    '["Everything in Family", "Priority support", "Expanded family care tools"]'::jsonb,
    NULL, 3)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_gbp = EXCLUDED.price_gbp,
  billing_period = 'monthly',
  trial_days = 14,
  features = EXCLUDED.features,
  badge = EXCLUDED.badge,
  sort_order = EXCLUDED.sort_order,
  is_active = true,
  updated_at = now();

CREATE TABLE public.uk_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_slug text NOT NULL REFERENCES public.uk_subscription_plans(slug) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'trialing', 'active', 'past_due', 'cancelled', 'expired', 'failed')),
  has_trial boolean NOT NULL DEFAULT false,
  paypal_subscription_id text UNIQUE,
  paypal_plan_id text,
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  next_billing_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX uk_subscriptions_user_created_idx
  ON public.uk_subscriptions(user_id, created_at DESC);
CREATE UNIQUE INDEX uk_subscriptions_one_open_per_user_idx
  ON public.uk_subscriptions(user_id)
  WHERE status IN ('pending', 'trialing', 'active', 'past_due');
CREATE UNIQUE INDEX uk_subscriptions_one_trial_per_user_idx
  ON public.uk_subscriptions(user_id)
  WHERE trial_started_at IS NOT NULL;

CREATE TABLE public.uk_paypal_webhook_events (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  subscription_id uuid NOT NULL REFERENCES public.uk_subscriptions(id) ON DELETE RESTRICT,
  received_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.uk_subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uk_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uk_paypal_webhook_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.uk_subscription_plans FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.uk_subscriptions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.uk_paypal_webhook_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.uk_subscription_plans TO anon, authenticated;
GRANT SELECT ON public.uk_subscriptions TO authenticated;
GRANT ALL ON public.uk_subscription_plans TO service_role;
GRANT ALL ON public.uk_subscriptions TO service_role;
GRANT ALL ON public.uk_paypal_webhook_events TO service_role;

CREATE POLICY "Public can read active UK subscription plans"
  ON public.uk_subscription_plans FOR SELECT TO anon, authenticated
  USING (is_active);
CREATE POLICY "Users can read own UK subscriptions"
  ON public.uk_subscriptions FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.create_uk_subscription_request(p_plan_slug text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_plan public.uk_subscription_plans%ROWTYPE;
  v_existing public.uk_subscriptions%ROWTYPE;
  v_trial_eligible boolean;
  v_subscription_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_authenticated');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text, 773));

  SELECT * INTO v_plan
  FROM public.uk_subscription_plans
  WHERE slug = p_plan_slug AND is_active AND billing_period = 'monthly';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'plan_not_available');
  END IF;

  SELECT * INTO v_existing
  FROM public.uk_subscriptions
  WHERE user_id = v_user_id AND status = 'pending'
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing.plan_slug <> p_plan_slug THEN
      RETURN jsonb_build_object('success', false, 'error', 'subscription_already_open');
    END IF;
    RETURN jsonb_build_object(
      'success', true,
      'subscription_id', v_existing.id,
      'plan_slug', v_existing.plan_slug,
      'has_trial', v_existing.has_trial,
      'trial_days', CASE WHEN v_existing.has_trial THEN v_plan.trial_days ELSE 0 END
    );
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.uk_subscriptions
    WHERE user_id = v_user_id
      AND status IN ('pending', 'trialing', 'active', 'past_due')
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'subscription_already_open');
  END IF;

  v_trial_eligible :=
    NOT EXISTS (
      SELECT 1 FROM public.uk_subscriptions
      WHERE user_id = v_user_id AND trial_started_at IS NOT NULL
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.subscriptions
      WHERE user_id = v_user_id
        AND (payment_method = 'free_trial' OR admin_notes ILIKE '%FREE_TRIAL%')
    );

  INSERT INTO public.uk_subscriptions (user_id, plan_slug, has_trial)
  VALUES (v_user_id, p_plan_slug, v_trial_eligible)
  RETURNING id INTO v_subscription_id;

  RETURN jsonb_build_object(
    'success', true,
    'subscription_id', v_subscription_id,
    'plan_slug', v_plan.slug,
    'has_trial', v_trial_eligible,
    'trial_days', CASE WHEN v_trial_eligible THEN v_plan.trial_days ELSE 0 END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_uk_subscription_request(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_uk_subscription_request(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_uk_paypal_subscription(
  p_subscription_id uuid,
  p_paypal_subscription_id text,
  p_paypal_plan_id text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_subscription public.uk_subscriptions%ROWTYPE;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Service role required' USING ERRCODE = '42501';
  END IF;
  IF p_paypal_subscription_id IS NULL OR p_paypal_plan_id IS NULL THEN
    RAISE EXCEPTION 'PayPal subscription identifiers are required' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_subscription
  FROM public.uk_subscriptions
  WHERE id = p_subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending UK subscription not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_subscription.status <> 'pending'
     AND v_subscription.paypal_subscription_id = p_paypal_subscription_id
     AND v_subscription.paypal_plan_id = p_paypal_plan_id THEN
    RETURN true;
  END IF;
  IF v_subscription.status <> 'pending' THEN
    RAISE EXCEPTION 'Pending UK subscription not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_subscription.paypal_subscription_id IS NOT NULL
     AND v_subscription.paypal_subscription_id <> p_paypal_subscription_id THEN
    RAISE EXCEPTION 'PayPal subscription cannot be replaced' USING ERRCODE = '42501';
  END IF;

  UPDATE public.uk_subscriptions
  SET paypal_subscription_id = p_paypal_subscription_id,
      paypal_plan_id = p_paypal_plan_id,
      updated_at = now()
  WHERE id = p_subscription_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.set_uk_paypal_subscription(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_uk_paypal_subscription(uuid, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.fail_uk_subscription_request(p_subscription_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Service role required' USING ERRCODE = '42501';
  END IF;

  UPDATE public.uk_subscriptions
  SET status = 'failed', updated_at = now()
  WHERE id = p_subscription_id
    AND status = 'pending'
    AND paypal_subscription_id IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.fail_uk_subscription_request(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fail_uk_subscription_request(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.apply_uk_paypal_event(
  p_event_id text,
  p_event_type text,
  p_subscription_id uuid,
  p_paypal_subscription_id text,
  p_paypal_plan_id text,
  p_provider_status text,
  p_started_at timestamptz DEFAULT NULL,
  p_next_billing_at timestamptz DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_subscription public.uk_subscriptions%ROWTYPE;
  v_plan public.uk_subscription_plans%ROWTYPE;
  v_trial_ends_at timestamptz;
  v_status text;
  v_started_at timestamptz;
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Service role required' USING ERRCODE = '42501';
  END IF;
  IF p_event_id IS NULL OR p_event_type IS NULL
     OR p_paypal_subscription_id IS NULL OR p_paypal_plan_id IS NULL THEN
    RAISE EXCEPTION 'PayPal event identifiers are required' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_subscription
  FROM public.uk_subscriptions
  WHERE id = p_subscription_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'UK subscription not found' USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.uk_paypal_webhook_events
    WHERE event_id = p_event_id AND subscription_id = p_subscription_id
  ) THEN
    RETURN true;
  END IF;
  IF EXISTS (SELECT 1 FROM public.uk_paypal_webhook_events WHERE event_id = p_event_id) THEN
    RAISE EXCEPTION 'PayPal event is already linked to another subscription' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_plan
  FROM public.uk_subscription_plans
  WHERE slug = v_subscription.plan_slug;

  IF v_subscription.paypal_subscription_id IS NOT NULL
     AND v_subscription.paypal_subscription_id <> p_paypal_subscription_id THEN
    RAISE EXCEPTION 'PayPal subscription does not match' USING ERRCODE = '42501';
  END IF;
  IF v_subscription.paypal_plan_id IS DISTINCT FROM p_paypal_plan_id THEN
    RAISE EXCEPTION 'PayPal plan does not match' USING ERRCODE = '42501';
  END IF;

  v_status := CASE p_provider_status
    WHEN 'ACTIVE' THEN 'active'
    WHEN 'CANCELLED' THEN 'cancelled'
    WHEN 'SUSPENDED' THEN 'past_due'
    WHEN 'EXPIRED' THEN 'expired'
    WHEN 'PAST_DUE' THEN 'past_due'
    ELSE NULL
  END;
  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Unsupported PayPal subscription status' USING ERRCODE = '22023';
  END IF;

  v_started_at := COALESCE(p_started_at, v_subscription.trial_started_at, now());
  IF v_status = 'active' AND v_subscription.has_trial THEN
    IF v_subscription.trial_started_at IS NULL THEN
      IF EXISTS (
        SELECT 1 FROM public.uk_subscriptions
        WHERE user_id = v_subscription.user_id
          AND trial_started_at IS NOT NULL
          AND id <> v_subscription.id
      ) THEN
        RAISE EXCEPTION 'UK free trial has already been used' USING ERRCODE = '23505';
      END IF;
      v_trial_ends_at := v_started_at + make_interval(days => v_plan.trial_days);
    ELSE
      v_trial_ends_at := v_subscription.trial_ends_at;
    END IF;

    IF v_trial_ends_at > now() THEN
      v_status := 'trialing';
    END IF;
  END IF;

  IF p_event_type = 'BILLING.SUBSCRIPTION.PAYMENT.FAILED' THEN
    v_status := 'past_due';
  END IF;

  UPDATE public.uk_subscriptions
  SET status = v_status,
      paypal_subscription_id = COALESCE(paypal_subscription_id, p_paypal_subscription_id),
      trial_started_at = CASE
        WHEN has_trial AND v_status IN ('trialing', 'active')
          THEN COALESCE(trial_started_at, v_started_at)
        ELSE trial_started_at
      END,
      trial_ends_at = CASE
        WHEN has_trial AND v_status IN ('trialing', 'active')
          THEN COALESCE(trial_ends_at, v_trial_ends_at)
        ELSE trial_ends_at
      END,
      next_billing_at = COALESCE(p_next_billing_at, next_billing_at),
      cancelled_at = CASE WHEN v_status = 'cancelled' THEN COALESCE(cancelled_at, now()) ELSE cancelled_at END,
      updated_at = now()
  WHERE id = p_subscription_id;

  INSERT INTO public.uk_paypal_webhook_events (event_id, event_type, subscription_id)
  VALUES (p_event_id, p_event_type, p_subscription_id);

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_uk_paypal_event(text, text, uuid, text, text, text, timestamptz, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_uk_paypal_event(text, text, uuid, text, text, text, timestamptz, timestamptz)
  TO service_role;

CREATE OR REPLACE FUNCTION public.cancel_uk_paypal_subscription(p_subscription_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Service role required' USING ERRCODE = '42501';
  END IF;

  UPDATE public.uk_subscriptions
  SET status = 'cancelled',
      cancelled_at = COALESCE(cancelled_at, now()),
      updated_at = now()
  WHERE id = p_subscription_id
    AND status IN ('pending', 'trialing', 'active', 'past_due');

  IF FOUND THEN
    RETURN true;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.uk_subscriptions
    WHERE id = p_subscription_id AND status = 'cancelled'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_uk_paypal_subscription(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_uk_paypal_subscription(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.start_free_trial(p_plan_slug text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  u uuid := auth.uid();
  plan uuid;
  sid uuid;
  expiry timestamptz := now() + interval '30 days';
BEGIN
  IF u IS NULL THEN
    RETURN jsonb_build_object('success', false, 'errorCode', 'NO_USER');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(u::text, 773));
  IF p_plan_slug NOT IN ('plus-individual', 'plus-gravida', 'plus-cronico', 'premium-individual')
     OR p_plan_slug IS NULL THEN
    RETURN jsonb_build_object('success', false, 'errorCode', 'PLAN_NOT_ELIGIBLE');
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = u
      AND (payment_method = 'free_trial' OR admin_notes ILIKE '%FREE_TRIAL%')
  ) OR EXISTS (
    SELECT 1 FROM public.uk_subscriptions
    WHERE user_id = u
      AND (
        trial_started_at IS NOT NULL
        OR (has_trial AND status IN ('pending', 'trialing', 'active', 'past_due'))
      )
  ) THEN
    RETURN jsonb_build_object('success', false, 'errorCode', 'ALREADY_USED_TRIAL');
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = u AND status = 'active' AND (expires_at IS NULL OR expires_at > now())
  ) THEN
    RETURN jsonb_build_object('success', false, 'errorCode', 'ALREADY_ACTIVE');
  END IF;

  SELECT id INTO plan
  FROM public.subscription_plans
  WHERE slug = p_plan_slug AND is_active;
  IF plan IS NULL THEN
    RETURN jsonb_build_object('success', false, 'errorCode', 'PLAN_NO_UUID');
  END IF;

  INSERT INTO public.subscriptions
    (user_id, plan_id, status, payment_method, amount_paid, started_at, expires_at, admin_notes)
  VALUES
    (u, plan, 'active', 'free_trial', 0, now(), expiry, 'FREE_TRIAL · ' || p_plan_slug || ' · 30d')
  RETURNING id INTO sid;

  RETURN jsonb_build_object('success', true, 'subscriptionId', sid, 'expiresAt', expiry);
END;
$$;

REVOKE ALL ON FUNCTION public.start_free_trial(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_free_trial(text) TO authenticated;
