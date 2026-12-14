-- 0011 — Perfis universais das energias + expansão kármica
-- arcana_reference (staging) vira arcana_profiles: uma linha por energia,
-- promovida como draft — publicação via CMS (workflow 0010).

create table if not exists public.arcana_profiles (
  id uuid primary key default gen_random_uuid(),
  energy_id smallint not null unique check (energy_id between 1 and 22),
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text,
  body jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.arcana_profiles enable row level security;

create policy "arcana profiles published read" on public.arcana_profiles
  for select using (status = 'published');
create policy "arcana profiles editor read drafts" on public.arcana_profiles
  for select using (public.is_editor());
create policy "arcana profiles editor write" on public.arcana_profiles
  for insert with check (public.is_editor());
create policy "arcana profiles editor update" on public.arcana_profiles
  for update using (public.is_editor()) with check (public.is_editor());

-- editorial_set_status passa a cobrir arcana_profiles
create or replace function public.editorial_set_status(
  p_table text,
  p_id uuid,
  p_status text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old text;
begin
  if v_actor is null then raise exception 'auth required'; end if;
  if p_table not in (
    'house_interpretations', 'karmic_program_content', 'cycle_interpretations',
    'arcana_representations', 'arcana_profiles', 'practices', 'energy_manifestations'
  ) then
    raise exception 'invalid table: %', p_table;
  end if;
  if p_status not in ('draft', 'review', 'published', 'archived') then
    raise exception 'invalid status: %', p_status;
  end if;

  if p_status in ('published', 'archived') then
    if not public.has_any_role(array['owner', 'admin', 'revisor']) then
      raise exception 'forbidden: publish/archive requires revisor, admin or owner';
    end if;
  else
    if not public.has_any_role(array['owner', 'admin', 'revisor', 'editor']) then
      raise exception 'forbidden: editorial role required';
    end if;
  end if;

  execute format('select status from public.%I where id = $1', p_table)
    into v_old using p_id;
  if v_old is null then raise exception 'row not found'; end if;
  if v_old = p_status then return; end if;

  execute format(
    'update public.%I set status = $1, published_at = case when $1 = ''published'' then now() else published_at end where id = $2',
    p_table
  ) using p_status, p_id;

  insert into public.audit_logs (actor_id, action, target_table, target_id, reason, detail)
  values (v_actor, 'editorial.set_status', p_table, p_id::text, p_reason,
          jsonb_build_object('from', v_old, 'to', p_status));
end;
$$;
