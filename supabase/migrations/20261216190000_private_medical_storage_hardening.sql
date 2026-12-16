-- Enforce private medical buckets and owner-scoped object operations.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('medical-records', 'medical-records', false, 20971520,
   ARRAY['application/pdf','image/jpeg','image/png','image/heic','image/heif']),
  ('med-images', 'med-images', false, 20971520,
   ARRAY['image/jpeg','image/png','image/heic','image/heif']),
  ('vision-scans', 'vision-scans', false, 20971520,
   ARRAY['image/jpeg','image/png','image/heic','image/heif']),
  ('voice-journals', 'voice-journals', false, 20971520,
   ARRAY['audio/webm','audio/ogg','audio/mpeg','audio/mp4','audio/wav'])
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 20971520,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "med_images_public_read" ON storage.objects;
DROP POLICY IF EXISTS "medical_records_owner_read" ON storage.objects;
DROP POLICY IF EXISTS "medical_records_owner_insert" ON storage.objects;
DROP POLICY IF EXISTS "medical_records_owner_update" ON storage.objects;
DROP POLICY IF EXISTS "medical_records_owner_delete" ON storage.objects;
DROP POLICY IF EXISTS "vision_scans_owner_all" ON storage.objects;
DROP POLICY IF EXISTS "voice_journals_owner_all" ON storage.objects;

CREATE POLICY "medical_records_owner_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'medical-records' AND owner_id = (SELECT auth.uid()::text));

CREATE POLICY "medical_records_owner_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'medical-records' AND owner_id = (SELECT auth.uid()::text));

CREATE POLICY "medical_records_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'medical-records' AND owner_id = (SELECT auth.uid()::text))
  WITH CHECK (bucket_id = 'medical-records' AND owner_id = (SELECT auth.uid()::text));

CREATE POLICY "medical_records_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'medical-records' AND owner_id = (SELECT auth.uid()::text));

CREATE POLICY "vision_scans_owner_all"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'vision-scans' AND owner_id = (SELECT auth.uid()::text))
  WITH CHECK (bucket_id = 'vision-scans' AND owner_id = (SELECT auth.uid()::text));

CREATE POLICY "voice_journals_owner_all"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'voice-journals' AND owner_id = (SELECT auth.uid()::text))
  WITH CHECK (bucket_id = 'voice-journals' AND owner_id = (SELECT auth.uid()::text));
