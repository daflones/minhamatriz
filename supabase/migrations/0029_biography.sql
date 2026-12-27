-- 0029 — Contexto biográfico da Minha Jornada
-- Questionário estruturado + relato livre + linha do tempo, com RLS por usuário.
-- Respostas originais nunca são substituídas por resumos; use_in_ai controla
-- a autorização de uso pela IA por resposta. consents(kind='biography_for_ai')
-- registra a autorização geral do contexto.

create table if not exists public.biography_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  question_version text not null default 'v1',
  section_key text,
  question text not null,
  answer text,
  status text not null default 'answered' check (status in ('answered', 'skipped')),
  source text not null default 'bank' check (source in ('bank', 'adaptive', 'free')),
  use_in_ai boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, question_id, question_version)
);

create table if not exists public.biography_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category text,
  approx_when text,
  use_in_ai boolean not null default true,
  confirmed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.biography_meta (
  user_id uuid primary key references auth.users(id) on delete cascade,
  questionnaire_version text not null default 'v1',
  completed_at timestamptz,
  authorized_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.biography_answers enable row level security;
alter table public.biography_events enable row level security;
alter table public.biography_meta enable row level security;

create policy "biography_answers own" on public.biography_answers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "biography_events own" on public.biography_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "biography_meta own" on public.biography_meta
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.biography_answers to authenticated;
grant select, insert, update, delete on public.biography_events to authenticated;
grant select, insert, update, delete on public.biography_meta to authenticated;
grant all on public.biography_answers to service_role;
grant all on public.biography_events to service_role;
grant all on public.biography_meta to service_role;
