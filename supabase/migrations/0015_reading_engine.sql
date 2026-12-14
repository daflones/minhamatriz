-- 0015 — Motor de leitura premium (Minha Essência / Minha Jornada)
-- Leituras persistentes em etapas: snapshot → análise global → 16 capítulos
-- estruturados → auditoria → publicação. Uma leitura por produto por usuário;
-- retomável, nunca regenerada a cada visita. O Oráculo usa ai_jobs (já lido
-- pelo próprio usuário) como guia de histórico — sem tabela nova.

create table if not exists public.readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('minha_essencia', 'minha_jornada')),
  status text not null default 'queued'
    check (status in ('queued', 'planning', 'generating', 'auditing', 'published', 'failed')),
  -- snapshot imutável dos insumos da geração (auditoria/reprodução)
  matrix_id uuid references public.matrices(id),
  methodology_version text,
  prompt_version text not null default 'essence-v1',
  input jsonb not null default '{}'::jsonb,        -- entrevista (jornada), parâmetros
  context_snapshot jsonb,                          -- posições + fontes usadas
  global_analysis jsonb,                           -- mapa de coerência (etapa 4/5)
  chapters_done int not null default 0,
  chapters_total int not null default 16,
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0,
  model text,
  step_count int not null default 0,               -- guarda contra loop de continuação
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind)
);

create table if not exists public.reading_chapters (
  id uuid primary key default gen_random_uuid(),
  reading_id uuid not null references public.readings(id) on delete cascade,
  chapter_number int not null check (chapter_number between 1 and 16),
  chapter_key text not null,
  title text,
  subtitle text,
  content jsonb not null default '{}'::jsonb,      -- contrato estruturado do capítulo
  status text not null default 'queued'
    check (status in ('queued', 'generated', 'audited', 'failed')),
  audit jsonb,
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reading_id, chapter_number)
);

create index if not exists reading_chapters_reading_idx on public.reading_chapters (reading_id);

alter table public.readings enable row level security;
alter table public.reading_chapters enable row level security;

-- O usuário cria a própria leitura e lê o que é seu; escrita só via service_role (worker)
create policy "readings own insert" on public.readings
  for insert with check (auth.uid() = user_id);
create policy "readings own read" on public.readings
  for select using (auth.uid() = user_id);

create policy "reading chapters own read" on public.reading_chapters
  for select using (
    exists (select 1 from public.readings r where r.id = reading_id and r.user_id = auth.uid())
  );

create or replace function public.touch_reading_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists readings_touch on public.readings;
create trigger readings_touch before update on public.readings
  for each row execute function public.touch_reading_updated_at();
drop trigger if exists reading_chapters_touch on public.reading_chapters;
create trigger reading_chapters_touch before update on public.reading_chapters
  for each row execute function public.touch_reading_updated_at();
