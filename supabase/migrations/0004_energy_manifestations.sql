-- 0004 — Manifestações artísticas das 22 energias
-- Cada energia tem 4 manifestações visuais oficiais:
--   feminina_classica (1750), feminina_contemporanea (2026),
--   masculina_classica (1750), masculina_contemporanea (2026)
-- 44 dípticos (comparação de épocas) → 88 assets individuais.
-- Não é conteúdo interpretativo: vínculo energia↔imagem apenas.

create table if not exists public.energy_manifestations (
  id uuid primary key default gen_random_uuid(),
  energy_id smallint not null check (energy_id between 1 and 22),
  manifestation text not null check (manifestation in (
    'feminina_classica', 'feminina_contemporanea',
    'masculina_classica', 'masculina_contemporanea'
  )),
  title text,
  caption text,
  image_path text,   -- asset individual (manifestação)
  diptych_path text, -- díptico 1750×2026 do par gênero
  locale text not null default 'pt-BR',
  body jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (energy_id, manifestation)
);

alter table public.energy_manifestations enable row level security;

create policy "energy manifestations published read" on public.energy_manifestations
  for select using (status = 'published');

create policy "energy manifestations editor read drafts" on public.energy_manifestations
  for select using (public.is_editor());

create policy "energy manifestations editor write" on public.energy_manifestations
  for insert with check (public.is_editor());

create policy "energy manifestations editor update" on public.energy_manifestations
  for update using (public.is_editor()) with check (public.is_editor());
