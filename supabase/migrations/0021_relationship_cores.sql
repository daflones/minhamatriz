-- 0021 — Núcleos relacionais (Nossa Conexão: posição conjunta × energia)
-- Conteúdo-base legado (v0.36); fichas corrigidas chegam como canon_version
-- via o mesmo fluxo das demais coleções editoriais.

create table if not exists public.relationship_cores (
  id uuid primary key default gen_random_uuid(),
  position text not null, -- posição da matriz conjunta (A, B, D, E, J, K, M, R, S, W, Y, AMOR, DINHEIRO)
  arcana_id smallint not null check (arcana_id between 1 and 22),
  locale text not null default 'pt-BR',
  methodology_version text not null default 'joint-nine-recalculate-v1',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text not null,
  summary text,
  body jsonb not null default '{}'::jsonb,
  canon_version text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (position, arcana_id, locale)
);
create index if not exists relationship_cores_lookup_idx
  on public.relationship_cores (position, arcana_id, locale, status);

alter table public.relationship_cores enable row level security;

create policy "relationship cores published read" on public.relationship_cores
  for select using (status = 'published');
create policy "relationship cores editor read" on public.relationship_cores
  for select using (public.is_editor());
create policy "relationship cores editor write" on public.relationship_cores
  for insert with check (public.is_editor());
create policy "relationship cores editor update" on public.relationship_cores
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
    'relationship_cores'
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
