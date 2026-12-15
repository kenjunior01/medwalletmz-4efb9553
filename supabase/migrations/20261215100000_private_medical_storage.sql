INSERT INTO storage.buckets (id, name, public)
VALUES
  ('medical-records', 'medical-records', false),
  ('med-images', 'med-images', false),
  ('vision-scans', 'vision-scans', false)
ON CONFLICT (id) DO UPDATE
SET public = false;

DROP POLICY IF EXISTS "med_images_public_read" ON storage.objects;
DROP POLICY IF EXISTS "med_images_owner_read" ON storage.objects;

CREATE POLICY "med_images_owner_read"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'med-images'
    AND owner_id = (SELECT auth.uid()::text)
  );
