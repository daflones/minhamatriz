-- 0023 — Roda da Vida: interpretação temporal por energia + protocolo por mesa
-- cycle_energies: 1 ficha por energia (o que a energia significa como ciclo)
-- mesa_protocols: 1 protocolo editorial por mesa (faixa, slots, textos-base)

create table if not exists public.cycle_energies (
  id uuid primary key default gen_random_uuid(),
  energy_id smallint not null unique check (energy_id between 1 and 22),
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text,
  body jsonb not null default '{}'::jsonb,
  canon_version text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cycle_energies enable row level security;
create policy "cycle energies published read" on public.cycle_energies
  for select using (status = 'published');
create policy "cycle energies editor read" on public.cycle_energies
  for select using (public.is_editor());
create policy "cycle energies editor write" on public.cycle_energies
  for insert with check (public.is_editor());
create policy "cycle energies editor update" on public.cycle_energies
  for update using (public.is_editor()) with check (public.is_editor());

create table if not exists public.mesa_protocols (
  id uuid primary key default gen_random_uuid(),
  chapter_index smallint not null unique check (chapter_index between 1 and 16),
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text,
  body jsonb not null default '{}'::jsonb,
  canon_version text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.mesa_protocols enable row level security;
create policy "mesa protocols published read" on public.mesa_protocols
  for select using (status = 'published');
create policy "mesa protocols editor read" on public.mesa_protocols
  for select using (public.is_editor());
create policy "mesa protocols editor write" on public.mesa_protocols
  for insert with check (public.is_editor());
create policy "mesa protocols editor update" on public.mesa_protocols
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
    'chakra_interpretations', 'practices', 'energy_manifestations',
    'relationship_cores', 'cycle_energies', 'mesa_protocols'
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
