-- Permite status 'pending_source' em reading_chapters: capítulo aguardando
-- fonte editorial obrigatória (cobertura insuficiente) — nunca vira narrativa.
alter table public.reading_chapters drop constraint reading_chapters_status_check;
alter table public.reading_chapters add constraint reading_chapters_status_check
  check (status in ('queued', 'generated', 'audited', 'failed', 'pending_source'));
