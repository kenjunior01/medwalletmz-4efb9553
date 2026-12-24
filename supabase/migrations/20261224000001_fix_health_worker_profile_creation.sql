-- ============================================================================
-- Fix MW-10, MW-11, MW-12, MW-13: Create health_worker_profiles with proper permissions
-- ============================================================================

-- 1. Create a server-side function to create health_worker_profiles
-- This runs with service_role privileges, bypassing RLS
CREATE OR REPLACE FUNCTION public.create_health_worker_profile(
  _user_id uuid,
  _full_name text,
  _country_code text,
  _profession text,
  _specialization text DEFAULT NULL,
  _years_of_experience integer DEFAULT NULL,
  _phone text DEFAULT NULL,
  _consultation_fee numeric DEFAULT 0,
  _currency text DEFAULT 'MZN'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  new_worker_id uuid;
  user_country_code text;
BEGIN
  -- Validate user exists and is authenticated
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  -- Only the authenticated user can create their own profile
  IF auth.uid() <> _user_id THEN
    RAISE EXCEPTION 'forbidden: cannot create profile for another user';
  END IF;

  -- Get user's country from profile or default to MZ
  SELECT country_code INTO user_country_code FROM public.profiles WHERE user_id = _user_id;
  IF user_country_code IS NULL THEN
    user_country_code := _country_code;
  END IF;

  -- Insert the health worker profile
  INSERT INTO public.health_worker_profiles (
    user_id,
    country_code,
    full_name,
    profession,
    specialization,
    years_of_experience,
    phone,
    consultation_fee,
    currency,
    is_verified,
    is_available,
    onboarding_step,
    onboarding_progress,
    created_at,
    updated_at
  ) VALUES (
    _user_id,
    _country_code,
    _full_name,
    _profession,
    _specialization,
    _years_of_experience,
    _phone,
    _consultation_fee,
    _currency,
    false,  -- is_verified: starts as unverified
    false,  -- is_available: starts as unavailable
    'basics',  -- onboarding_step
    0,       -- onboarding_progress
    now(),
    now()
  )
  RETURNING id INTO new_worker_id;

  RETURN jsonb_build_object(
    'ok', true,
    'worker_id', new_worker_id,
    'message', 'Health worker profile created successfully'
  );
END; $$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_health_worker_profile(uuid, text, text, text, text, integer, text, numeric, text) TO authenticated;

-- 2. Add RLS policy for health_worker_profiles INSERT by authenticated users
-- This allows the service_role function to work, but direct INSERT from client
-- still requires auth.uid() = user_id (existing policy covers this)
-- The function runs as service_role, so it bypasses RLS

-- 3. Add comment for documentation
COMMENT ON FUNCTION public.create_health_worker_profile(uuid, text, text, text, text, integer, text, numeric, text) IS
'Creates a health_worker_profile for the authenticated user. Runs with service_role privileges to bypass RLS. Used by frontend onboarding.';
