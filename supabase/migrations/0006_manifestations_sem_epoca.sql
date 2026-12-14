-- 0006 — Manifestações artísticas sem dimensão de época
-- O modelo muda de 4 manifestações (fem/masc × 1750/2026) para 2:
-- uma manifestação feminina e uma masculina por energia (44 assets).
-- diptych_path (díptico 1750×2026) deixa de existir.

alter table public.energy_manifestations
  drop constraint if exists energy_manifestations_manifestation_check;

alter table public.energy_manifestations
  add constraint energy_manifestations_manifestation_check
  check (manifestation in ('feminina', 'masculina'));

alter table public.energy_manifestations
  drop column if exists diptych_path;
