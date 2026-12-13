-- 0002 — Papéis editoriais e políticas de escrita do CMS
-- profiles.role: 'user' (padrão) | 'editor' | 'admin'
-- Promoção é feita por service role/SQL, nunca pelo próprio usuário.

alter table public.profiles
  add column if not exists role text not null default 'user'
  check (role in ('user', 'editor', 'admin'));

create or replace function public.is_editor()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('editor', 'admin')
  );
$$;

-- Leitura de drafts para CMS: só editores/admins
create policy "house interp editor read drafts" on public.house_interpretations
  for select using (public.is_editor());
create policy "karmic editor read drafts" on public.karmic_program_content
  for select using (public.is_editor());
create policy "cycle interp editor read drafts" on public.cycle_interpretations
  for select using (public.is_editor());
create policy "arcana rep editor read drafts" on public.arcana_representations
  for select using (public.is_editor());
create policy "practices editor read drafts" on public.practices
  for select using (public.is_editor());

-- Escrita editorial: editors podem criar/editar; publicação idem
-- (controle fino de "quem publica" fica na UI/revisão)
create policy "house interp editor write" on public.house_interpretations
  for insert with check (public.is_editor());
create policy "house interp editor update" on public.house_interpretations
  for update using (public.is_editor()) with check (public.is_editor());

create policy "karmic editor write" on public.karmic_program_content
  for insert with check (public.is_editor());
create policy "karmic editor update" on public.karmic_program_content
  for update using (public.is_editor()) with check (public.is_editor());

create policy "cycle interp editor write" on public.cycle_interpretations
  for insert with check (public.is_editor());
create policy "cycle interp editor update" on public.cycle_interpretations
  for update using (public.is_editor()) with check (public.is_editor());

create policy "arcana rep editor write" on public.arcana_representations
  for insert with check (public.is_editor());
create policy "arcana rep update" on public.arcana_representations
  for update using (public.is_editor()) with check (public.is_editor());

create policy "practices editor write" on public.practices
  for insert with check (public.is_editor());
create policy "practices editor update" on public.practices
  for update using (public.is_editor()) with check (public.is_editor());

-- Leitura de perfis: usuários veem o próprio; editores veem todos (CMS)
create policy "profiles editor read all" on public.profiles
  for select using (public.is_editor());

-- ai_jobs: usuário cria job próprio (fila para Edge Function futura)
create policy "ai jobs own insert" on public.ai_jobs
  for insert with check (auth.uid() = user_id);

-- subscriptions: só service role escreve (webhook/checkout server-side)

-- Storage: bucket editorial para mídias (cartas, áudios, ilustrações)
insert into storage.buckets (id, name, public)
values ('editorial', 'editorial', false)
on conflict (id) do nothing;

create policy "editorial media read published users" on storage.objects
  for select using (bucket_id = 'editorial' and auth.uid() is not null);
create policy "editorial media editor write" on storage.objects
  for insert with check (bucket_id = 'editorial' and public.is_editor());
create policy "editorial media editor update" on storage.objects
  for update using (bucket_id = 'editorial' and public.is_editor());
