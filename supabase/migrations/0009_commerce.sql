-- 0009 — Comércio: orders reais + edição auditada de planos
-- Orders registra os checkouts (sandbox hoje; Stripe depois via webhook).
-- Edição de planos SOMENTE via admin_update_plan — audita antes/depois.

-- 1) Preço nos planos (centavos BRL; 0 = gratuito)
alter table public.plans
  add column if not exists price_cents integer not null default 0;

-- 2) Orders — pedidos de assinatura
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id text not null references public.plans (id),
  status text not null default 'paid' check (status in ('pending', 'paid', 'canceled', 'refunded')),
  provider text not null check (provider in ('sandbox', 'stripe', 'manual')),
  amount_cents integer not null default 0,
  currency text not null default 'BRL',
  subscription_id uuid references public.subscriptions (id),
  created_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_created_idx on public.orders (created_at desc);

alter table public.orders enable row level security;

-- Usuário lê os próprios pedidos; admin lê tudo (exceto editor/designer/revisor).
create policy "orders own read" on public.orders
  for select using (user_id = auth.uid());

create policy "orders admin read" on public.orders
  for select using (public.has_any_role(array['owner','admin','financeiro','suporte']));

-- 3) sandbox_checkout passa a registrar o pedido com o preço vigente
create or replace function public.sandbox_checkout(p_plan_id text)
returns public.subscriptions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_sub public.subscriptions;
  v_price integer;
begin
  if v_uid is null then
    raise exception 'auth required';
  end if;

  select price_cents into v_price from public.plans where id = p_plan_id;
  if not found then
    raise exception 'invalid plan: %', p_plan_id;
  end if;

  -- encerra assinatura ativa anterior (troca de plano)
  update public.subscriptions
     set status = 'canceled'
   where user_id = v_uid and status = 'active';

  insert into public.subscriptions (user_id, plan_id, status, provider, provider_ref, current_period_end)
  values (v_uid, p_plan_id, 'active', 'manual', 'sandbox', now() + interval '30 days')
  returning * into v_sub;

  insert into public.orders (user_id, plan_id, status, provider, amount_cents, subscription_id)
  values (v_uid, p_plan_id, 'paid', 'sandbox', coalesce(v_price, 0), v_sub.id);

  return v_sub;
end;
$$;

-- 4) Edição auditada de plano — cada mudança grava antes/depois em audit_logs
create or replace function public.admin_update_plan(
  p_plan_id text,
  p_name text,
  p_price_cents integer,
  p_ai_monthly_quota integer,
  p_max_connections integer,
  p_features jsonb default null
)
returns public.plans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old public.plans;
  v_row public.plans;
begin
  if v_actor is null then raise exception 'auth required'; end if;
  if not public.has_any_role(array['owner','admin','financeiro']) then
    raise exception 'forbidden: requires owner, admin or financeiro role';
  end if;
  if p_name is null or length(trim(p_name)) < 2 then
    raise exception 'name required';
  end if;
  if p_price_cents < 0 or p_ai_monthly_quota < 0 or p_max_connections < 1 then
    raise exception 'invalid values';
  end if;

  select * into v_old from public.plans where id = p_plan_id for update;
  if not found then raise exception 'plan not found'; end if;

  update public.plans set
    name = p_name,
    price_cents = p_price_cents,
    ai_monthly_quota = p_ai_monthly_quota,
    max_connections = p_max_connections,
    features = coalesce(p_features, features)
  where id = p_plan_id
  returning * into v_row;

  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_actor, 'admin.update_plan', 'plans', p_plan_id,
          jsonb_build_object('before', to_jsonb(v_old), 'after', to_jsonb(v_row)));

  return v_row;
end;
$$;

grant execute on function public.admin_update_plan(text, text, integer, integer, integer, jsonb) to authenticated;
