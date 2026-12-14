-- 0008 — Delete editorial no storage: substituição de arte remove o arquivo antigo
create policy "editorial media editor delete" on storage.objects
  for delete using (bucket_id = 'editorial' and public.is_editor());
