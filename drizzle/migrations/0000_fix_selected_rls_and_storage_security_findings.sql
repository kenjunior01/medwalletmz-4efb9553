-- 1. blood_requests: remove overly permissive INSERT policy (Requester inserts own request already enforces auth.uid() = created_by)
DROP POLICY IF EXISTS "Authenticated can create requests" ON public.blood_requests;

-- 2. automated_notifications: enable RLS and add owner/admin policies
ALTER TABLE public.automated_notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_automated_notifications_user_id
  ON public.automated_notifications (user_id);

DROP POLICY IF EXISTS "Users read own automated notifications" ON public.automated_notifications;
DROP POLICY IF EXISTS "Users update own automated notifications" ON public.automated_notifications;
DROP POLICY IF EXISTS "Admins insert automated notifications" ON public.automated_notifications;
DROP POLICY IF EXISTS "Admins delete automated notifications" ON public.automated_notifications;

CREATE POLICY "Users read own automated notifications"
  ON public.automated_notifications
  FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE POLICY "Users update own automated notifications"
  ON public.automated_notifications
  FOR UPDATE
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  )
  WITH CHECK (
    (select auth.uid()) = user_id
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE POLICY "Admins insert automated notifications"
  ON public.automated_notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE POLICY "Admins delete automated notifications"
  ON public.automated_notifications
  FOR DELETE
  TO authenticated
  USING (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

-- 3. service_commissions: remove broad authenticated read (Admins manage commissions already covers admins)
DROP POLICY IF EXISTS "Authenticated read commissions" ON public.service_commissions;

-- 4. user_notification_preferences: remove misconfigured authenticated USING (true) policy
DROP POLICY IF EXISTS "Service role can read all preferences" ON public.user_notification_preferences;

-- 5. profiles: remove broad USING (true) SELECT policies
DROP POLICY IF EXISTS "Authenticated read public profile fields" ON public.profiles;
DROP POLICY IF EXISTS "Public read basic profile identity" ON public.profiles;

-- 6. storage.objects (avatars): replace unbound SELECT policies with owner-bound policy
DROP POLICY IF EXISTS "Anyone reads avatars" ON storage.objects;
DROP POLICY IF EXISTS "avatars_read_authenticated" ON storage.objects;
DROP POLICY IF EXISTS "Users read own avatar" ON storage.objects;

CREATE POLICY "Users read own avatar"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      owner_id = (select auth.uid()::text)
      OR (storage.foldername(name))[1] = (select auth.uid()::text)
    )
  );

-- 7. province_content: scope SELECT to admins and regional/provincial/country managers
DROP POLICY IF EXISTS "Managers read province content" ON public.province_content;

CREATE POLICY "Managers read province content"
  ON public.province_content
  FOR SELECT
  TO authenticated
  USING (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (select public.has_role((select auth.uid()), 'provincial_manager'::public.app_role))
    OR (select public.has_role((select auth.uid()), 'country_manager'::public.app_role))
  );

-- 8. product_embeddings: restrict SELECT to admins (edge functions use service_role)
DROP POLICY IF EXISTS "product_embeddings_read_all" ON public.product_embeddings;

CREATE POLICY "product_embeddings_admin_read"
  ON public.product_embeddings
  FOR SELECT
  TO authenticated
  USING (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

-- 9. ai_med_embeddings: scope SELECT to owner or admin
DROP POLICY IF EXISTS "ai_embeddings_read_all" ON public.ai_med_embeddings;

CREATE POLICY "ai_embeddings_owner_or_admin_read"
  ON public.ai_med_embeddings
  FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );