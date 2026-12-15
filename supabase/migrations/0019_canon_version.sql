-- Marca de versão correta ("canon") nas tabelas editoriais.
-- Substituição editorial: nova linha revision+1 com status='published' e
-- canon_version='v1-canon' (ou a tag do lote). Leituras pegam a maior
-- revisão publicada; a revisão antiga permanece como histórico/rollback.
-- Linhas sem canon_version = conteúdo legado (a substituir ou pendente).

alter table public.house_interpretations   add column if not exists canon_version text;
alter table public.chakra_interpretations  add column if not exists canon_version text;
alter table public.purpose_interpretations add column if not exists canon_version text;
alter table public.arcana_profiles         add column if not exists canon_version text;
alter table public.karmic_program_content  add column if not exists canon_version text;
alter table public.energy_manifestations   add column if not exists canon_version text;
alter table public.cycle_interpretations   add column if not exists canon_version text;
alter table public.practices               add column if not exists canon_version text;
alter table public.arcana_representations  add column if not exists canon_version text;
