-- Bucket editorial contém apenas a arte pública das cartas (energias/*).
-- A landing e as páginas públicas de arcano precisam servir essas imagens
-- para visitantes anônimos; bucket privado exigia auth.uid() e quebrava
-- createSignedUrls/getPublicUrl para quem não está logado.
update storage.buckets set public = true where id = 'editorial';

-- Mantém leitura para qualquer role (inclui anon) explicitamente,
-- útil para signed URLs caso o bucket volte a ser privado no futuro.
drop policy if exists "editorial media read published users" on storage.objects;
create policy "editorial media read" on storage.objects
  for select using (bucket_id = 'editorial');
