-- 0014 — Nova estrutura comercial
-- 3 produtos de compra única cumulativos + 1 assinatura (Meu Universo) +
-- avulsos contextuais + upgrades + carteira de créditos do Oráculo +
-- benefícios resgatáveis de Conexão de Almas + entitlements centralizados.
--
-- Entitlements canônicos (spec):
--   matrix.full, essence.report, journey.report, karma.full,
--   cycle.chapter:{n}, archetypes.standard, archetypes.premium,
--   temple.standard, temple.premium, oracle.messages,
--   compatibility:{connection_id}:traditional|essence|journey|soul_connection

-- ============================================================
-- 1) Catálogo de produtos
-- ============================================================
create table if not exists public.commerce_products (
  id text primary key,
  name text not null,
  pillar text,
  kind text not null check (kind in ('one_time','subscription','addon','credit_pack')),
  rank integer not null default 0,          -- hierarquia dos produtos principais (1,2,3) p/ upgrade
  price_cents integer not null default 0 check (price_cents >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  copy text,
  grants jsonb not null default '{}'::jsonb,
  -- grants: { entitlements:[key...], scope_entitlements:['...{scope}...'],
  --           credits:n, courtesy_credits:n (total cumulativo do nível),
  --           soul_benefits:n, requires:[key...], requires_any_main:bool,
  --           credit_validity_days:n }
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.commerce_products enable row level security;

create policy "products public read active" on public.commerce_products
  for select using (active or public.has_any_role(array['owner','admin','financeiro']));

-- 2) Orders aceita produtos (plan_id continua p/ assinaturas)
alter table public.orders alter column plan_id drop not null;
alter table public.orders add column if not exists product_id text references public.commerce_products (id);
alter table public.orders add column if not exists scope text;

-- ============================================================
-- 3) Entitlements — direitos de acesso centralizados
-- ============================================================
create table if not exists public.user_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  source_type text not null check (source_type in ('product','subscription','admin','migration')),
  source_id text,
  status text not null default 'active' check (status in ('active','revoked')),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists entitlements_user_idx on public.user_entitlements (user_id, key) where status = 'active';
create unique index if not exists entitlements_dedup_idx
  on public.user_entitlements (user_id, key, coalesce(source_id, ''));

alter table public.user_entitlements enable row level security;

create policy "entitlements own read" on public.user_entitlements
  for select using (user_id = auth.uid());
create policy "entitlements admin read" on public.user_entitlements
  for select using (public.has_any_role(array['owner','admin','financeiro','suporte']));

-- Verificação central: admin/owner têm acesso total (bypass editorial/administrativo).
create or replace function public.has_entitlement(
  p_user uuid, p_key text, p_scope text default null
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = p_user and role in ('owner','admin'))
     or exists (
         select 1 from public.user_entitlements e
         where e.user_id = p_user
           and e.key = p_key
           and e.status = 'active'
           and (e.valid_to is null or e.valid_to > now())
       );
$$;

-- ============================================================
-- 4) Carteira de créditos do Oráculo — grants + movimentações
-- ============================================================
create table if not exists public.credit_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in (
    'purchase','product_courtesy','subscription_cycle','admin','promo','restore','compensation')),
  product_id text references public.commerce_products (id),
  order_id uuid references public.orders (id),
  subscription_id uuid references public.subscriptions (id),
  qty_total integer not null check (qty_total > 0),
  qty_available integer not null check (qty_available >= 0),
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'active' check (status in ('active','exhausted','expired','revoked')),
  idempotency_key text unique
);
create index if not exists credit_grants_user_idx
  on public.credit_grants (user_id, expires_at nulls last, granted_at)
  where status = 'active' and qty_available > 0;

create table if not exists public.credit_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  grant_id uuid references public.credit_grants (id),
  operation text not null check (operation in ('grant','consume','restore','expire','revoke')),
  qty integer not null,
  balance_before integer not null,
  balance_after integer not null,
  reference text,
  reason text,
  actor uuid,
  created_at timestamptz not null default now()
);
create index if not exists credit_movements_user_idx on public.credit_movements (user_id, created_at desc);
create index if not exists credit_movements_ref_idx on public.credit_movements (reference);

alter table public.credit_grants enable row level security;
alter table public.credit_movements enable row level security;

create policy "credit_grants own read" on public.credit_grants
  for select using (user_id = auth.uid());
create policy "credit_grants admin read" on public.credit_grants
  for select using (public.has_any_role(array['owner','admin','financeiro','suporte']));
create policy "credit_movements own read" on public.credit_movements
  for select using (user_id = auth.uid());
create policy "credit_movements admin read" on public.credit_movements
  for select using (public.has_any_role(array['owner','admin','financeiro','suporte']));

-- ============================================================
-- 5) Benefícios resgatáveis de Conexão de Almas
-- ============================================================
create table if not exists public.connection_benefits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  origin text not null check (origin in ('journey_courtesy','subscription_cycle','admin')),
  order_id uuid references public.orders (id),
  subscription_id uuid references public.subscriptions (id),
  available_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'available' check (status in ('available','reserved','used','expired')),
  connection_id uuid references public.connections (id),
  used_at timestamptz,
  idempotency_key text unique
);
create index if not exists connection_benefits_user_idx
  on public.connection_benefits (user_id) where status = 'available';

alter table public.connection_benefits enable row level security;

create policy "connection_benefits own read" on public.connection_benefits
  for select using (user_id = auth.uid());
create policy "connection_benefits admin read" on public.connection_benefits
  for select using (public.has_any_role(array['owner','admin','financeiro','suporte']));

-- ============================================================
-- 6) Configurações comerciais (custos, políticas)
-- ============================================================
create table if not exists public.commerce_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.commerce_settings enable row level security;
-- custos e políticas são públicos para usuários autenticados (o custo é informado antes da consulta)
create policy "settings authenticated read" on public.commerce_settings
  for select using (auth.uid() is not null);

insert into public.commerce_settings (key, value) values
  ('oracle_costs', '{"standard":1,"followup":1,"deep":3}'),
  ('credits_rollover', 'false'),
  ('upgrade_base', '"regular_price"'),
  ('subscription_credits', '30'),
  ('subscription_soul_benefits', '1')
on conflict (key) do nothing;

-- Plano da assinatura (reutiliza subscriptions/plans existentes)
insert into public.plans (id, name, ai_monthly_quota, max_connections, features, price_cents)
values ('meu_universo', 'Meu Universo', 0, 50, '{"subscription":true}', 2990)
on conflict (id) do nothing;

-- ============================================================
-- 7) Helpers internos
-- ============================================================

-- Concede créditos com movimento auditado; respeita idempotency_key.
create or replace function public._grant_credits(
  p_user uuid, p_qty integer, p_source text,
  p_product_id text default null, p_order_id uuid default null,
  p_subscription_id uuid default null, p_expires_at timestamptz default null,
  p_idempotency_key text default null, p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grant uuid;
  v_balance integer;
begin
  if p_idempotency_key is not null then
    select id into v_grant from public.credit_grants where idempotency_key = p_idempotency_key;
    if found then return v_grant; end if;
  end if;

  select coalesce(sum(qty_available), 0) into v_balance
    from public.credit_grants
   where user_id = p_user and status = 'active'
     and (expires_at is null or expires_at > now());

  insert into public.credit_grants
    (user_id, source, product_id, order_id, subscription_id,
     qty_total, qty_available, expires_at, idempotency_key)
  values
    (p_user, p_source, p_product_id, p_order_id, p_subscription_id,
     p_qty, p_qty, p_expires_at, p_idempotency_key)
  returning id into v_grant;

  insert into public.credit_movements
    (user_id, grant_id, operation, qty, balance_before, balance_after, reference, reason)
  values
    (p_user, v_grant, 'grant', p_qty, v_balance, v_balance + p_qty, p_idempotency_key, p_reason);

  return v_grant;
end;
$$;

-- Concede um entitlement (idempotente por user+key+source).
create or replace function public._grant_entitlement(
  p_user uuid, p_key text, p_source_type text, p_source_id text, p_valid_to timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.user_entitlements
    where user_id = p_user and key = p_key
      and coalesce(source_id, '') = coalesce(p_source_id, '')
  ) then
    insert into public.user_entitlements (user_id, key, source_type, source_id, valid_to)
    values (p_user, p_key, p_source_type, p_source_id, p_valid_to);
  end if;
end;
$$;

-- Saldo de créditos válidos.
create or replace function public.credit_balance(p_user uuid)
returns integer
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(sum(qty_available), 0)::integer
    from public.credit_grants
   where user_id = p_user and status = 'active'
     and (expires_at is null or expires_at > now());
$$;

-- ============================================================
-- 8) Cotação de compra/upgrade (servidor decide o preço)
-- ============================================================
create or replace function public.quote_product(p_product_id text, p_scope text default null)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prod public.commerce_products;
  v_owned_rank integer := 0;
  v_deduction integer := 0;
  v_upgrade_base text;
  v_req text;
  v_missing text[] := '{}';
  v_main_rank integer;
begin
  select * into v_prod from public.commerce_products where id = p_product_id;
  if not found then return jsonb_build_object('eligible', false, 'reason', 'produto não encontrado'); end if;
  if not v_prod.active then return jsonb_build_object('eligible', false, 'reason', 'produto indisponível'); end if;

  -- nível principal já adquirido (produtos cumulativos)
  v_owned_rank :=
    case
      when public.has_entitlement(v_uid, 'journey.report') then 3
      when public.has_entitlement(v_uid, 'essence.report') then 2
      when public.has_entitlement(v_uid, 'matrix.full') then 1
      else 0
    end;

  -- produtos principais: bloqueia recompra e calcula abatimento de upgrade
  if v_prod.rank > 0 then
    if v_prod.rank <= v_owned_rank then
      return jsonb_build_object('eligible', false, 'reason', 'você já possui este nível',
                                'owned_rank', v_owned_rank, 'price_cents', v_prod.price_cents);
    end if;
    if v_owned_rank > 0 then
      select value #>> '{}' into v_upgrade_base from public.commerce_settings where key = 'upgrade_base';
      if v_upgrade_base = 'amount_paid' then
        select coalesce(sum(o.amount_cents), 0) into v_deduction
          from public.orders o join public.commerce_products p on p.id = o.product_id
         where o.user_id = v_uid and o.status = 'paid' and p.rank > 0;
      else
        select coalesce(sum(price_cents), 0) into v_deduction
          from public.commerce_products
         where rank > 0 and rank <= v_owned_rank;
      end if;
      -- nunca deduzir mais que o preço do alvo (impede valor negativo)
      v_deduction := least(v_deduction, v_prod.price_cents);
    end if;
  end if;

  -- assinatura: exige leitura individual e barra segunda assinatura ativa
  if v_prod.kind = 'subscription' then
    if v_owned_rank = 0 then
      return jsonb_build_object('eligible', false, 'reason',
        'a assinatura exige uma leitura individual (Minha Matriz Completa ou superior)',
        'owned_rank', 0, 'price_cents', v_prod.price_cents);
    end if;
    if exists (select 1 from public.subscriptions
               where user_id = v_uid and plan_id = 'meu_universo' and status = 'active'
                 and current_period_end > now()) then
      return jsonb_build_object('eligible', false, 'reason', 'assinatura já ativa',
                                'price_cents', v_prod.price_cents);
    end if;
  end if;

  -- requisitos declarados no produto (entitlements exigidos)
  for v_req in select jsonb_array_elements_text(v_prod.grants -> 'requires') loop
    if not public.has_entitlement(v_uid, v_req) then
      v_missing := v_missing || v_req;
    end if;
  end loop;
  if array_length(v_missing, 1) is not null then
    return jsonb_build_object('eligible', false, 'reason',
      'requisitos não atendidos', 'missing', v_missing, 'price_cents', v_prod.price_cents);
  end if;

  -- produto com escopo: precisa de scope e não pode recomprar o mesmo alvo
  if coalesce(jsonb_array_length(v_prod.grants -> 'scope_entitlements'), 0) > 0 then
    if p_scope is null then
      return jsonb_build_object('eligible', false, 'reason', 'seleção necessária',
                                'needs_scope', true, 'price_cents', v_prod.price_cents);
    end if;
    if exists (
      select 1 from public.user_entitlements e
      join lateral (select jsonb_array_elements_text(v_prod.grants -> 'scope_entitlements') k) keys on true
      where e.user_id = v_uid and e.status = 'active'
        and e.key = replace(keys.k, '{scope}', p_scope)
    ) then
      return jsonb_build_object('eligible', false, 'reason', 'já adquirido para este item',
                                'price_cents', v_prod.price_cents);
    end if;
  end if;

  -- avulso sem escopo que concede entitlement único já possuído (ex.: Memórias)
  -- (só vale para kind addon/credit_pack — produtos principais têm regra própria de nível)
  if v_prod.rank = 0 then
    for v_req in select jsonb_array_elements_text(v_prod.grants -> 'entitlements') loop
      if public.has_entitlement(v_uid, v_req) then
        return jsonb_build_object('eligible', false, 'reason', 'você já possui este acesso',
                                    'price_cents', v_prod.price_cents);
      end if;
    end loop;
  end if;

  return jsonb_build_object(
    'eligible', true,
    'price_cents', v_prod.price_cents,
    'deduction_cents', v_deduction,
    'final_cents', greatest(v_prod.price_cents - v_deduction, 0),
    'is_upgrade', v_owned_rank > 0 and v_prod.rank > 0,
    'owned_rank', v_owned_rank
  );
end;
$$;

grant execute on function public.quote_product(text, text) to authenticated;

-- ============================================================
-- 9) Compra (sandbox — provider real troca só a confirmação)
-- ============================================================
create or replace function public.purchase_product(p_product_id text, p_scope text default null)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prod public.commerce_products;
  v_quote jsonb;
  v_order public.orders;
  v_key text;
  v_prior_courtesy integer;
  v_courtesy_total integer;
  v_sub public.subscriptions;
  v_period_end timestamptz;
  v_credits_per_cycle integer;
  v_benefits_per_cycle integer;
begin
  if v_uid is null then raise exception 'auth required'; end if;

  select * into v_prod from public.commerce_products where id = p_product_id for update;
  if not found or not v_prod.active then raise exception 'product unavailable'; end if;

  v_quote := public.quote_product(p_product_id, p_scope);
  if not (v_quote ->> 'eligible')::boolean then
    raise exception '%', v_quote ->> 'reason';
  end if;

  insert into public.orders (user_id, plan_id, product_id, scope, status, provider, amount_cents)
  values (v_uid, null, p_product_id, p_scope, 'paid', 'sandbox',
          (v_quote ->> 'final_cents')::integer)
  returning * into v_order;

  -- entitlements fixos
  for v_key in select jsonb_array_elements_text(v_prod.grants -> 'entitlements') loop
    perform public._grant_entitlement(v_uid, v_key, 'product', v_order.id::text);
  end loop;

  -- entitlements com escopo ({scope} = conexão, capítulo…)
  for v_key in select jsonb_array_elements_text(v_prod.grants -> 'scope_entitlements') loop
    perform public._grant_entitlement(
      v_uid, replace(v_key, '{scope}', coalesce(p_scope, '')), 'product', v_order.id::text);
  end loop;

  -- créditos de cortesia cumulativos (10 da Essência, 30 totais da Jornada → upgrade concede o delta)
  v_courtesy_total := coalesce((v_prod.grants ->> 'courtesy_credits')::integer, 0);
  if v_courtesy_total > 0 then
    select coalesce(sum(qty_total), 0) into v_prior_courtesy
      from public.credit_grants
     where user_id = v_uid and source = 'product_courtesy';
    if v_courtesy_total > v_prior_courtesy then
      perform public._grant_credits(
        v_uid, v_courtesy_total - v_prior_courtesy, 'product_courtesy',
        p_product_id, v_order.id, null, null,
        'courtesy:' || v_uid || ':' || p_product_id, 'cortesia ' || v_prod.name);
    end if;
  end if;

  -- créditos simples do pacote (avulsos)
  if coalesce((v_prod.grants ->> 'credits')::integer, 0) > 0 then
    perform public._grant_credits(
      v_uid, (v_prod.grants ->> 'credits')::integer, 'purchase',
      p_product_id, v_order.id, null,
      case when (v_prod.grants ->> 'credit_validity_days') is not null
           then now() + ((v_prod.grants ->> 'credit_validity_days')::integer || ' days')::interval
           else null end,
      'pack:' || v_order.id, 'pacote ' || v_prod.name);
  end if;

  -- benefícios de Conexão de Almas
  for i in 1 .. coalesce((v_prod.grants ->> 'soul_benefits')::integer, 0) loop
    insert into public.connection_benefits (user_id, origin, order_id, idempotency_key)
    values (v_uid, 'journey_courtesy', v_order.id, 'benefit:' || v_order.id || ':' || i)
    on conflict (idempotency_key) do nothing;
  end loop;

  -- assinatura Meu Universo: subscription + primeiro ciclo de benefícios
  if v_prod.kind = 'subscription' then
    v_period_end := now() + interval '30 days';
    update public.subscriptions set status = 'canceled'
     where user_id = v_uid and plan_id = 'meu_universo' and status = 'active';
    insert into public.subscriptions (user_id, plan_id, status, provider, provider_ref, current_period_end)
    values (v_uid, 'meu_universo', 'active', 'manual', 'sandbox', v_period_end)
    returning * into v_sub;
    update public.orders set subscription_id = v_sub.id where id = v_order.id;

    -- entitlements temporários do ciclo
    perform public._grant_entitlement(v_uid, 'temple.premium', 'subscription', v_sub.id::text, v_period_end);
    perform public._grant_entitlement(v_uid, 'archetypes.premium', 'subscription', v_sub.id::text, v_period_end);

    select (value #>> '{}')::integer into v_credits_per_cycle from public.commerce_settings where key = 'subscription_credits';
    select (value #>> '{}')::integer into v_benefits_per_cycle from public.commerce_settings where key = 'subscription_soul_benefits';

    perform public._grant_credits(
      v_uid, coalesce(v_credits_per_cycle, 30), 'subscription_cycle',
      null, v_order.id, v_sub.id,
      case when (select (value #>> '{}')::boolean from public.commerce_settings where key = 'credits_rollover')
           then null else v_period_end end,
      'cycle:' || v_sub.id || ':' || to_char(now(), 'YYYY-MM'), 'ciclo Meu Universo');

    for i in 1 .. coalesce(v_benefits_per_cycle, 1) loop
      insert into public.connection_benefits (user_id, origin, subscription_id, expires_at, idempotency_key)
      values (v_uid, 'subscription_cycle', v_sub.id, v_period_end,
              'cyclebenefit:' || v_sub.id || ':' || to_char(now(), 'YYYY-MM') || ':' || i)
      on conflict (idempotency_key) do nothing;
    end loop;
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_uid, 'commerce.purchase', 'orders', v_order.id::text,
          jsonb_build_object('product', p_product_id, 'scope', p_scope,
                             'amount_cents', v_order.amount_cents, 'quote', v_quote));

  return v_order;
end;
$$;

grant execute on function public.purchase_product(text, text) to authenticated;

-- ============================================================
-- 10) Consumo de créditos do Oráculo — atômico, FIFO por validade
-- ============================================================
create or replace function public.consume_oracle_credits(
  p_user uuid, p_qty integer, p_reference text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grant record;
  v_remaining integer := p_qty;
  v_take integer;
  v_balance integer;
  v_balance_after integer;
begin
  -- worker (service_role → uid null) ou o próprio usuário; nunca terceiros
  if auth.uid() is not null and auth.uid() <> p_user then
    raise exception 'forbidden';
  end if;
  if p_qty <= 0 then raise exception 'invalid qty'; end if;

  -- idempotência: mesma referência não consome duas vezes
  if exists (select 1 from public.credit_movements
             where user_id = p_user and reference = p_reference and operation = 'consume') then
    select balance_after into v_balance_after from public.credit_movements
     where user_id = p_user and reference = p_reference and operation = 'consume'
     order by created_at desc limit 1;
    return v_balance_after;
  end if;

  select coalesce(sum(qty_available), 0) into v_balance
    from public.credit_grants
   where user_id = p_user and status = 'active'
     and (expires_at is null or expires_at > now());

  if v_balance < p_qty then
    raise exception 'insufficient_credits';
  end if;

  v_balance_after := v_balance;
  for v_grant in
    select id, qty_available from public.credit_grants
     where user_id = p_user and status = 'active' and qty_available > 0
       and (expires_at is null or expires_at > now())
     order by expires_at asc nulls last, granted_at asc
     for update
  loop
    exit when v_remaining <= 0;
    v_take := least(v_grant.qty_available, v_remaining);
    update public.credit_grants
       set qty_available = qty_available - v_take,
           status = case when qty_available - v_take = 0 then 'exhausted' else status end
     where id = v_grant.id;
    v_balance_after := v_balance_after - v_take;
    insert into public.credit_movements
      (user_id, grant_id, operation, qty, balance_before, balance_after, reference, reason)
    values
      (p_user, v_grant.id, 'consume', v_take, v_balance_after + v_take, v_balance_after,
       p_reference, 'consulta oráculo');
    v_remaining := v_remaining - v_take;
  end loop;

  return v_balance_after;
end;
$$;

grant execute on function public.consume_oracle_credits(uuid, integer, text) to authenticated;

-- Estorna um consumo pela referência (geração falhou → reserva liberada)
create or replace function public.release_oracle_credits(p_user uuid, p_reference text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mov record;
  v_balance integer;
begin
  if auth.uid() is not null and auth.uid() <> p_user then
    raise exception 'forbidden';
  end if;
  for v_mov in
    select m.* from public.credit_movements m
     where m.user_id = p_user and m.reference = p_reference and m.operation = 'consume'
       and not exists (select 1 from public.credit_movements r
                       where r.user_id = p_user and r.reference = p_reference
                         and r.operation = 'restore' and r.grant_id = m.grant_id)
  loop
    select coalesce(sum(qty_available), 0) into v_balance
      from public.credit_grants
     where user_id = p_user and status = 'active'
       and (expires_at is null or expires_at > now());
    update public.credit_grants
       set qty_available = least(qty_available + v_mov.qty, qty_total),
           status = 'active'
     where id = v_mov.grant_id;
    insert into public.credit_movements
      (user_id, grant_id, operation, qty, balance_before, balance_after, reference, reason)
    values
      (p_user, v_mov.grant_id, 'restore', v_mov.qty, v_balance, v_balance + v_mov.qty,
       p_reference, 'estorno — geração falhou');
  end loop;
end;
$$;

grant execute on function public.release_oracle_credits(uuid, text) to authenticated;

-- ============================================================
-- 11) Benefícios de Conexão de Almas — resgatar / restaurar
-- ============================================================
create or replace function public.use_connection_benefit(p_benefit_id uuid, p_connection_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'auth required'; end if;
  update public.connection_benefits
     set status = 'used', connection_id = p_connection_id, used_at = now()
   where id = p_benefit_id and user_id = v_uid and status = 'available'
     and (expires_at is null or expires_at > now())
     and (available_at <= now());
  if not found then raise exception 'benefit unavailable'; end if;
  -- o benefício resgatado concede a leitura permanente daquela conexão
  perform public._grant_entitlement(
    v_uid, 'compatibility:' || p_connection_id || ':soul_connection',
    'product', 'benefit:' || p_benefit_id);
end;
$$;

create or replace function public.restore_connection_benefit(p_benefit_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    update public.connection_benefits
       set status = 'available', connection_id = null, used_at = null
     where id = p_benefit_id and user_id = auth.uid() and status = 'used';
  else
    -- service_role (worker) restaura pelo id
    update public.connection_benefits
       set status = 'available', connection_id = null, used_at = null
     where id = p_benefit_id and status = 'used';
  end if;
end;
$$;

grant execute on function public.use_connection_benefit(uuid, uuid) to authenticated;
grant execute on function public.restore_connection_benefit(uuid) to authenticated;

-- ============================================================
-- 12) Renovação / cancelamento da assinatura
-- ============================================================

-- Simula a confirmação de um ciclo pago (webhook real substituirá depois).
create or replace function public.renew_subscription_cycle(p_subscription_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_sub public.subscriptions;
  v_new_end timestamptz;
  v_credits integer;
  v_benefits integer;
  v_cycle_key text;
begin
  if v_uid is null then raise exception 'auth required'; end if;
  select * into v_sub from public.subscriptions
   where id = p_subscription_id and user_id = v_uid and plan_id = 'meu_universo'
   for update;
  if not found then raise exception 'subscription not found'; end if;
  if v_sub.status <> 'active' then raise exception 'subscription not active'; end if;

  v_new_end := greatest(v_sub.current_period_end, now()) + interval '30 days';
  update public.subscriptions set current_period_end = v_new_end where id = v_sub.id;
  v_cycle_key := 'cycle:' || v_sub.id || ':' || to_char(v_new_end, 'YYYY-MM');

  select (value #>> '{}')::integer into v_credits from public.commerce_settings where key = 'subscription_credits';
  select (value #>> '{}')::integer into v_benefits from public.commerce_settings where key = 'subscription_soul_benefits';

  perform public._grant_credits(
    v_uid, coalesce(v_credits, 30), 'subscription_cycle', null, null, v_sub.id,
    case when (select (value #>> '{}')::boolean from public.commerce_settings where key = 'credits_rollover')
         then null else v_new_end end,
    v_cycle_key, 'renovação Meu Universo');

  for i in 1 .. coalesce(v_benefits, 1) loop
    insert into public.connection_benefits (user_id, origin, subscription_id, expires_at, idempotency_key)
    values (v_uid, 'subscription_cycle', v_sub.id, v_new_end, v_cycle_key || ':b' || i)
    on conflict (idempotency_key) do nothing;
  end loop;

  -- estende os entitlements temporários do ciclo
  update public.user_entitlements set valid_to = v_new_end
   where source_type = 'subscription' and source_id = v_sub.id::text and status = 'active';

  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_uid, 'commerce.subscription_renew', 'subscriptions', v_sub.id::text,
          jsonb_build_object('new_period_end', v_new_end));
end;
$$;

-- Cancelamento: preserva benefícios até o fim do período pago; nunca apaga dados.
create or replace function public.cancel_subscription(p_subscription_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'auth required'; end if;
  update public.subscriptions set status = 'canceled'
   where id = p_subscription_id and user_id = v_uid and plan_id = 'meu_universo'
     and status = 'active';
  if not found then raise exception 'subscription not found'; end if;
  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_uid, 'commerce.subscription_cancel', 'subscriptions', p_subscription_id::text, '{}');
end;
$$;

grant execute on function public.renew_subscription_cycle(uuid) to authenticated;
grant execute on function public.cancel_subscription(uuid) to authenticated;

-- ============================================================
-- 13) RPCs administrativos (auditados)
-- ============================================================
create or replace function public.admin_grant_credits(
  p_user_id uuid, p_qty integer, p_reason text, p_expires_days integer default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_grant uuid;
begin
  if not public.has_any_role(array['owner','admin','financeiro','suporte']) then
    raise exception 'forbidden';
  end if;
  if p_qty <= 0 then raise exception 'invalid qty'; end if;
  v_grant := public._grant_credits(
    p_user_id, p_qty, 'admin', null, null, null,
    case when p_expires_days is not null then now() + (p_expires_days || ' days')::interval end,
    null, p_reason);
  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_actor, 'commerce.admin_grant_credits', 'credit_grants', v_grant::text,
          jsonb_build_object('user', p_user_id, 'qty', p_qty, 'reason', p_reason));
  return v_grant;
end;
$$;

create or replace function public.admin_grant_benefit(p_user_id uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_id uuid;
begin
  if not public.has_any_role(array['owner','admin','financeiro','suporte']) then
    raise exception 'forbidden';
  end if;
  insert into public.connection_benefits (user_id, origin)
  values (p_user_id, 'admin') returning id into v_id;
  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_actor, 'commerce.admin_grant_benefit', 'connection_benefits', v_id::text,
          jsonb_build_object('user', p_user_id, 'reason', p_reason));
  return v_id;
end;
$$;

create or replace function public.admin_update_product(
  p_product_id text, p_name text, p_price_cents integer,
  p_active boolean, p_grants jsonb default null, p_copy text default null
)
returns public.commerce_products
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old public.commerce_products;
  v_row public.commerce_products;
begin
  if not public.has_any_role(array['owner','admin','financeiro']) then
    raise exception 'forbidden';
  end if;
  select * into v_old from public.commerce_products where id = p_product_id for update;
  if not found then raise exception 'product not found'; end if;
  update public.commerce_products set
    name = p_name, price_cents = p_price_cents, active = p_active,
    grants = coalesce(p_grants, grants), copy = coalesce(p_copy, copy),
    updated_at = now()
  where id = p_product_id
  returning * into v_row;
  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_actor, 'commerce.update_product', 'commerce_products', p_product_id,
          jsonb_build_object('before', to_jsonb(v_old), 'after', to_jsonb(v_row)));
  return v_row;
end;
$$;

create or replace function public.admin_update_setting(p_key text, p_value jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old jsonb;
begin
  if not public.has_any_role(array['owner','admin','financeiro']) then
    raise exception 'forbidden';
  end if;
  select value into v_old from public.commerce_settings where key = p_key;
  insert into public.commerce_settings (key, value, updated_at)
  values (p_key, p_value, now())
  on conflict (key) do update set value = p_value, updated_at = now();
  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_actor, 'commerce.update_setting', 'commerce_settings', p_key,
          jsonb_build_object('before', v_old, 'after', p_value));
end;
$$;

grant execute on function public.admin_grant_credits(uuid, integer, text, integer) to authenticated;
grant execute on function public.admin_grant_benefit(uuid, text) to authenticated;
grant execute on function public.admin_update_product(text, text, integer, boolean, jsonb, text) to authenticated;
grant execute on function public.admin_update_setting(text, jsonb) to authenticated;

-- ============================================================
-- 14) Seed do catálogo
-- ============================================================
insert into public.commerce_products (id, name, pillar, kind, rank, price_cents, sort_order, copy, grants) values
('matriz', 'Minha Matriz Completa', 'Descobrir', 'one_time', 1, 3990, 1,
 'Conheça o universo que existe em você. Descubra suas energias, seus talentos, seus propósitos e os padrões que fazem parte da sua essência.',
 '{"entitlements":["matrix.full","archetypes.standard","temple.standard"],"courtesy_credits":0,"soul_benefits":0}'),
('essencia', 'Minha Essência', 'Compreender', 'one_time', 2, 7990, 2,
 'Descubra como todas as partes de você se conectam. Compreenda as relações entre suas energias e os padrões que atravessam sua forma de sentir, agir e se relacionar.',
 '{"entitlements":["essence.report","karma.full"],"courtesy_credits":10,"soul_benefits":0}'),
('jornada', 'Minha Jornada', 'Integrar', 'one_time', 3, 14990, 3,
 'Sua Matriz encontra a história que você viveu. Uma experiência que conecta suas energias, seus ciclos e os acontecimentos da sua trajetória.',
 '{"entitlements":["journey.report","cycle.chapter:1","cycle.chapter:2","cycle.chapter:3","cycle.chapter:4","cycle.chapter:5","cycle.chapter:6","cycle.chapter:7","cycle.chapter:8","cycle.chapter:9","cycle.chapter:10","cycle.chapter:11","cycle.chapter:12","cycle.chapter:13","cycle.chapter:14","cycle.chapter:15","cycle.chapter:16"],"courtesy_credits":30,"soul_benefits":1}'),
('meu_universo', 'Meu Universo', 'Continuar', 'subscription', 0, 2990, 4,
 'Uma jornada que se renova com você. Consulte seu Oráculo, explore novas conexões e integre aprendizados à vida.',
 '{"entitlements":[],"soul_benefits":0,"requires_any_main":true}'),
('conexao_almas', 'Conexão de Almas', 'Relacionar', 'addon', 0, 990, 10,
 'A leitura essencial do vínculo entre duas pessoas.',
 '{"scope_entitlements":["compatibility:{scope}:soul_connection"],"requires":["matrix.full"]}'),
('nossa_conexao', 'Nossa Conexão', 'Relacionar', 'addon', 0, 3990, 11,
 'Como duas matrizes se encontram e o que criam juntas.',
 '{"scope_entitlements":["compatibility:{scope}:traditional"],"requires":["matrix.full"]}'),
('nossa_essencia', 'Nossa Essência', 'Relacionar', 'addon', 0, 6990, 12,
 'A essência compartilhada do vínculo, em profundidade.',
 '{"scope_entitlements":["compatibility:{scope}:essence"],"requires":["matrix.full"]}'),
('nossa_jornada', 'Nossa Jornada', 'Relacionar', 'addon', 0, 11990, 13,
 'A história do vínculo cruzada com os ciclos de cada um.',
 '{"scope_entitlements":["compatibility:{scope}:journey"],"requires":["matrix.full"]}'),
('memorias_alma', 'Memórias da Alma', 'Compreender', 'addon', 0, 2990, 20,
 'A experiência completa dos programas kármicos da sua matriz.',
 '{"entitlements":["karma.full"],"requires":["matrix.full"]}'),
('mesa_vida', 'Mesa da Vida', 'Integrar', 'addon', 0, 1990, 21,
 'Um capítulo completo da sua Roda da Vida, com as cinco energias do período.',
 '{"scope_entitlements":["cycle.chapter:{scope}"],"requires":["matrix.full"]}'),
('creditos_5', '5 créditos do Oráculo', null, 'credit_pack', 0, 690, 30, null, '{"credits":5}'),
('creditos_15', '15 créditos do Oráculo', null, 'credit_pack', 0, 1490, 31, null, '{"credits":15}'),
('creditos_30', '30 créditos do Oráculo', null, 'credit_pack', 0, 2490, 32, null, '{"credits":30}')
on conflict (id) do nothing;

-- ============================================================
-- 15) Migração de assinaturas antigas → entitlements equivalentes
-- ============================================================
insert into public.user_entitlements (user_id, key, source_type, source_id)
select s.user_id, e.key, 'migration', s.id::text
from public.subscriptions s
join lateral (select unnest(
  case s.plan_id
    when 'jornada' then array[
      'matrix.full','archetypes.standard','temple.standard','essence.report','karma.full','journey.report',
      'cycle.chapter:1','cycle.chapter:2','cycle.chapter:3','cycle.chapter:4','cycle.chapter:5','cycle.chapter:6',
      'cycle.chapter:7','cycle.chapter:8','cycle.chapter:9','cycle.chapter:10','cycle.chapter:11','cycle.chapter:12',
      'cycle.chapter:13','cycle.chapter:14','cycle.chapter:15','cycle.chapter:16']
    when 'essencia' then array[
      'matrix.full','archetypes.standard','temple.standard','essence.report','karma.full']
    else array['matrix.full']::text[]
  end) as key) e on true
where s.status = 'active' and s.plan_id in ('essencia','jornada')
  and not exists (
    select 1 from public.user_entitlements ue
    where ue.user_id = s.user_id and ue.key = e.key
      and coalesce(ue.source_id, '') = s.id::text
  );

-- helpers internos não são chamáveis pelo cliente
revoke execute on function public._grant_credits(uuid, integer, text, text, uuid, uuid, timestamptz, text, text) from authenticated, anon;
revoke execute on function public._grant_entitlement(uuid, text, text, text, timestamptz) from authenticated, anon;
grant execute on function public.credit_balance(uuid) to authenticated;
