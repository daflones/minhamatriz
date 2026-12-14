-- 0013 — Interpretações de chakra (chakra × dimensão × energia)

create table if not exists public.chakra_interpretations (
  id uuid primary key default gen_random_uuid(),
  chakra text not null check (chakra in ('coronario', 'frontal', 'laringeo', 'cardiaco', 'plexo', 'sacral', 'raiz')),
  dimension text not null check (dimension in ('psiquico', 'energetico', 'emocional')),
  arcana_id smallint not null check (arcana_id between 1 and 22),
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text,
  body jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (chakra, dimension, arcana_id)
);

alter table public.chakra_interpretations enable row level security;

create policy "chakra interp published read" on public.chakra_interpretations
  for select using (status = 'published');
create policy "chakra interp editor read" on public.chakra_interpretations
  for select using (public.is_editor());
create policy "chakra interp editor write" on public.chakra_interpretations
  for insert with check (public.is_editor());
create policy "chakra interp editor update" on public.chakra_interpretations
  for update using (public.is_editor()) with check (public.is_editor());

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
    'arcana_representations', 'arcana_profiles', 'purpose_interpretations',
    'chakra_interpretations', 'practices', 'energy_manifestations'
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
