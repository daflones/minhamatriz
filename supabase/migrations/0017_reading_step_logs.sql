-- Log técnico por etapa do motor de leitura (modelo, tokens, custo, tempo,
-- tentativas, fontes usadas, versão de prompt, resultado de validação).
create table if not exists public.reading_step_logs (
  id bigint generated always as identity primary key,
  reading_id uuid not null references public.readings(id) on delete cascade,
  step text not null,
  chapter_number int,
  attempt int,
  model text,
  prompt_version text,
  sources jsonb,
  tokens_in int,
  tokens_out int,
  cost_usd numeric(12,6),
  duration_ms int,
  validation jsonb,
  created_at timestamptz not null default now()
);
create index if not exists reading_step_logs_reading_idx on public.reading_step_logs (reading_id);
alter table public.reading_step_logs enable row level security;
-- Sem policies: somente service_role acessa (log técnico interno).
