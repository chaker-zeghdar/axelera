-- =====================================================================
-- AXELERA · migration 0005: searching the same photo again
-- The dashboard uploads search photos with upsert (search-uploads/<user>/<sha256>.jpg).
-- Uploading a photo the user already uploaded is an UPDATE of that object, and there
-- was no UPDATE policy, so Storage answered "new row violates row-level security policy"
-- and the UI said "The photo could not be uploaded". Same rule as insert: own folder only.
-- =====================================================================
drop policy if exists "update own search photos" on storage.objects;
create policy "update own search photos" on storage.objects for update to authenticated
  using      (bucket_id = 'search-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'search-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
