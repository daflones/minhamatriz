-- Minha Matriz — migração inicial
-- Requer Supabase (PostgreSQL 15+). Aplicar com `supabase db push` ou SQL editor.
-- Sem Supabase CLI/Docker no ambiente de desenvolvimento atual — migrações
-- preparadas e revisadas, pendentes de aplicação quando a infra estiver disponível.

create extension if not exists "pgcrypto";

-- ============ Perfis ============
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  locale text not null default 'pt-BR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cria perfil automaticamente no cadastro
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ Consentimentos granulares ============
create table if not exists public.consents (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in (
    'analytics', 'ai_reading', 'sensitive_data', 'journal_for_ai', 'marketing'
  )),
  granted boolean not null default false,
  granted_at timestamptz,
  revoked_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

-- ============ Matrizes (snapshots versionados — nunca recalcular silenciosamente) ============
create table if not exists public.matrices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  birth_date date not null,
  methodology_version text not null,
  -- snapshot completo do motor (positions, purposes, chakras, wheel, chapters, karmic_key)
  snapshot jsonb not null,
  is_primary boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists matrices_user_idx on public.matrices (user_id, is_primary);

-- ============ Conexões (compatibilidade) ============
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  other_birth_date date not null,
  relation_type text not null check (relation_type in (
    'romantic', 'friendship', 'parent_child', 'family', 'professional', 'partnership', 'other'
  )),
  joint_snapshot jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists connections_user_idx on public.connections (user_id);

-- ============ Diário (privado por padrão) ============
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  mood smallint check (mood between 1 and 5),
  house_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists journal_user_idx on public.journal_entries (user_id, created_at desc);

-- ============ Biblioteca editorial ============
-- Fichas posicionais: uma linha por (house_code × arcano × locale × revisão).
-- Somente status='published' é servida ao produto; nunca gerar texto genérico.
create table if not exists public.house_interpretations (
  id uuid primary key default gen_random_uuid(),
  house_code text not null,
  arcana_id smallint not null check (arcana_id between 1 and 22),
  locale text not null default 'pt-BR',
  methodology_version text not null default 'mm-1.1',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text not null,
  summary text,
  body jsonb not null default '{}'::jsonb,
  author_id uuid,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (house_code, arcana_id, locale, revision)
);
create index if not exists house_interp_lookup_idx
  on public.house_interpretations (house_code, arcana_id, locale, status);

-- Conteúdo editorial de programas kármicos (26 individuais + 35 conjuntos)
create table if not exists public.karmic_program_content (
  id uuid primary key default gen_random_uuid(),
  code_string text not null, -- 'J-S-D' ordenado
  scope text not null check (scope in ('individual', 'joint')),
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text not null,
  body jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (code_string, scope, locale, revision)
);

-- Interpretações de ciclos (mesa × energia)
create table if not exists public.cycle_interpretations (
  id uuid primary key default gen_random_uuid(),
  chapter_index smallint not null check (chapter_index between 1 and 16),
  card_index smallint not null check (card_index between 1 and 5),
  arcana_id smallint not null check (arcana_id between 1 and 22),
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  revision integer not null default 1,
  title text not null,
  body jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (chapter_index, card_index, arcana_id, locale, revision)
);

-- Representações arquetípicas dos 22 arcanos
create table if not exists public.arcana_representations (
  id uuid primary key default gen_random_uuid(),
  arcana_id smallint not null check (arcana_id between 1 and 22),
  representation text not null check (representation in (
    'mitologia', 'cosmovisao', 'indigena', 'natureza'
  )),
  collection_year smallint not null default 2026,
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  title text not null,
  body jsonb not null default '{}'::jsonb,
  image_path text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (arcana_id, representation, collection_year, locale)
);

-- Práticas do Templo Interior
create table if not exists public.practices (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in (
    'meditacao', 'mantra', 'afirmacao', 'conexao_arquetipica', 'ritual', 'respiracao'
  )),
  arcana_id smallint check (arcana_id between 1 and 22),
  locale text not null default 'pt-BR',
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  title text not null,
  body jsonb not null default '{}'::jsonb,
  media_path text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============ Planos / entitlements / cotas ============
create table if not exists public.plans (
  id text primary key, -- 'free', 'essencia', 'jornada'
  name text not null,
  ai_monthly_quota integer not null default 0,
  max_connections integer not null default 1,
  features jsonb not null default '{}'::jsonb
);

insert into public.plans (id, name, ai_monthly_quota, max_connections) values
  ('free', 'Gratuito', 0, 1),
  ('essencia', 'Minha Essência', 50, 10),
  ('jornada', 'Minha Jornada', 300, 50)
on conflict (id) do nothing;

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null references public.plans (id) default 'free',
  status text not null default 'active' check (status in ('active', 'past_due', 'canceled')),
  provider text check (provider in ('stripe', 'manual')),
  provider_ref text,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists subscriptions_user_idx on public.subscriptions (user_id, status);

-- ============ Jobs e cotas de IA (contratos já definidos em packages/domain/contracts) ============
create table if not exists public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in (
    'minha_essencia', 'minha_jornada', 'nossa_essencia', 'nossa_jornada', 'oraculo'
  )),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  provider text,
  model text,
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  citations jsonb,
  tokens_in integer,
  tokens_out integer,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists ai_jobs_user_idx on public.ai_jobs (user_id, created_at desc);

-- Auditoria simples de cota mensal
create table if not exists public.ai_usage_monthly (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null, -- primeiro dia do mês
  requests integer not null default 0,
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0,
  primary key (user_id, month)
);

-- ============ RLS ============
alter table public.profiles enable row level security;
alter table public.consents enable row level security;
alter table public.matrices enable row level security;
alter table public.connections enable row level security;
alter table public.journal_entries enable row level security;
alter table public.house_interpretations enable row level security;
alter table public.karmic_program_content enable row level security;
alter table public.cycle_interpretations enable row level security;
alter table public.arcana_representations enable row level security;
alter table public.practices enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_jobs enable row level security;
alter table public.ai_usage_monthly enable row level security;

-- Dados pessoais: somente o dono
create policy "profiles own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "consents own" on public.consents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "matrices own" on public.matrices
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "connections own" on public.connections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "journal own" on public.journal_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "subscriptions own read" on public.subscriptions
  for select using (auth.uid() = user_id);

create policy "ai jobs own read" on public.ai_jobs
  for select using (auth.uid() = user_id);

create policy "ai usage own read" on public.ai_usage_monthly
  for select using (auth.uid() = user_id);

-- Conteúdo editorial publicado: leitura pública (também anônima)
create policy "house interp published read" on public.house_interpretations
  for select using (status = 'published');
create policy "karmic content published read" on public.karmic_program_content
  for select using (status = 'published');
create policy "cycle interp published read" on public.cycle_interpretations
  for select using (status = 'published');
create policy "arcana rep published read" on public.arcana_representations
  for select using (status = 'published');
create policy "practices published read" on public.practices
  for select using (status = 'published');
create policy "plans public read" on public.plans
  for select using (true);

-- Escrita editorial/admin: apenas service role (via política padrão de não-permissão
-- para authenticated; operações de CMS usam a chave de serviço em Edge Functions).
