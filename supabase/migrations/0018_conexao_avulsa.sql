-- ============================================================
-- Conexão de Almas avulsa (adendo comercial):
-- produto passa a ter duas condições de preço para o MESMO direito
-- (compatibility:{scope}:soul_connection), sem duplicar produto.
--
-- grants.standalone = {
--   "active": bool,
--   "price_cents": n,                       -- preço avulso (sem leitura individual)
--   "special": {
--     "requires_any_of": ["matrix.full","essence.report","journey.report"],
--     "price_cents": n                      -- preço especial p/ quem já tem leitura individual
--   }
-- }
-- Com standalone.active=false, o comportamento anterior volta a valer
-- (grants.requires bloqueia quem não tem a leitura individual).
-- ============================================================

-- 1) Pedido registra a condição comercial aplicada (imutável — nunca UPDATE de preço)
alter table public.orders add column if not exists condition text;
comment on column public.orders.condition is
  'Condição comercial do quote no momento da compra: standard|standalone|special.';

-- 2) Quote: resolve avulso/especial no servidor — frontend nunca decide preço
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
  v_standalone jsonb;
  v_standalone_active boolean := false;
  v_special_ok boolean := false;
  v_price integer;
  v_condition text := 'standard';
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

  -- compra avulsa: ignora grants.requires e resolve a condição de preço
  v_standalone := v_prod.grants -> 'standalone';
  v_standalone_active := coalesce((v_standalone ->> 'active')::boolean, false);
  v_price := v_prod.price_cents;
  if v_standalone_active then
    v_price := coalesce((v_standalone ->> 'price_cents')::integer, v_prod.price_cents);
    v_condition := 'standalone';
    for v_req in select jsonb_array_elements_text(v_standalone -> 'special' -> 'requires_any_of') loop
      if public.has_entitlement(v_uid, v_req) then v_special_ok := true; end if;
    end loop;
    if v_special_ok and (v_standalone -> 'special' ->> 'price_cents') is not null then
      v_price := (v_standalone -> 'special' ->> 'price_cents')::integer;
      v_condition := 'special';
    end if;
  end if;

  -- produtos principais: bloqueia recompra e calcula abatimento de upgrade
  if v_prod.rank > 0 then
    if v_prod.rank <= v_owned_rank then
      return jsonb_build_object('eligible', false, 'reason', 'você já possui este nível',
                                'owned_rank', v_owned_rank, 'price_cents', v_price);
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
      v_deduction := least(v_deduction, v_price);
    end if;
  end if;

  -- assinatura: exige leitura individual e barra segunda assinatura ativa
  if v_prod.kind = 'subscription' then
    if v_owned_rank = 0 then
      return jsonb_build_object('eligible', false, 'reason',
        'a assinatura exige uma leitura individual (Minha Matriz Completa ou superior)',
        'owned_rank', 0, 'price_cents', v_price);
    end if;
    if exists (select 1 from public.subscriptions
               where user_id = v_uid and plan_id = 'meu_universo' and status = 'active'
                 and current_period_end > now()) then
      return jsonb_build_object('eligible', false, 'reason', 'assinatura já ativa',
                                'price_cents', v_price);
    end if;
  end if;

  -- requisitos declarados no produto (ignorados quando a compra avulsa está ativa)
  if not v_standalone_active then
    for v_req in select jsonb_array_elements_text(v_prod.grants -> 'requires') loop
      if not public.has_entitlement(v_uid, v_req) then
        v_missing := v_missing || v_req;
      end if;
    end loop;
    if array_length(v_missing, 1) is not null then
      return jsonb_build_object('eligible', false, 'reason',
        'requisitos não atendidos', 'missing', v_missing, 'price_cents', v_price);
    end if;
  end if;

  -- produto com escopo: precisa de scope e não pode recomprar o mesmo alvo
  if coalesce(jsonb_array_length(v_prod.grants -> 'scope_entitlements'), 0) > 0 then
    if p_scope is null then
      return jsonb_build_object('eligible', false, 'reason', 'seleção necessária',
                                'needs_scope', true, 'price_cents', v_price,
                                'condition', v_condition);
    end if;
    if exists (
      select 1 from public.user_entitlements e
      join lateral (select jsonb_array_elements_text(v_prod.grants -> 'scope_entitlements') k) keys on true
      where e.user_id = v_uid and e.status = 'active'
        and e.key = replace(keys.k, '{scope}', p_scope)
    ) then
      return jsonb_build_object('eligible', false, 'reason', 'já adquirido para este item',
                                'price_cents', v_price, 'condition', v_condition);
    end if;
  end if;

  -- avulso sem escopo que concede entitlement único já possuído (ex.: Memórias)
  -- (só vale para kind addon/credit_pack — produtos principais têm regra própria de nível)
  if v_prod.rank = 0 then
    for v_req in select jsonb_array_elements_text(v_prod.grants -> 'entitlements') loop
      if public.has_entitlement(v_uid, v_req) then
        return jsonb_build_object('eligible', false, 'reason', 'você já possui este acesso',
                                    'price_cents', v_price, 'condition', v_condition);
      end if;
    end loop;
  end if;

  return jsonb_build_object(
    'eligible', true,
    'price_cents', v_price,
    'deduction_cents', v_deduction,
    'final_cents', greatest(v_price - v_deduction, 0),
    'is_upgrade', v_owned_rank > 0 and v_prod.rank > 0,
    'owned_rank', v_owned_rank,
    'condition', v_condition
  );
end;
$$;

grant execute on function public.quote_product(text, text) to authenticated;

-- 3) Compra: pedido herda preço e condição resolvidos pelo quote (sandbox —
-- provider real troca só a confirmação)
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

  insert into public.orders (user_id, plan_id, product_id, scope, status, provider, amount_cents, condition)
  values (v_uid, null, p_product_id, p_scope, 'paid', 'sandbox',
          (v_quote ->> 'final_cents')::integer, v_quote ->> 'condition')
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
                             'amount_cents', v_order.amount_cents,
                             'condition', v_order.condition, 'quote', v_quote));

  return v_order;
end;
$$;

grant execute on function public.purchase_product(text, text) to authenticated;

-- 4) Conexão de Almas: compra avulsa ativa (R$19,90) + condição especial
-- (R$9,90) para quem já tem qualquer leitura individual. grants.requires é
-- mantido como fallback — se standalone.active virar false, a exigência
-- anterior de leitura individual volta a valer automaticamente.
update public.commerce_products
set grants = grants || jsonb_build_object(
      'standalone', jsonb_build_object(
        'active', true,
        'price_cents', 1990,
        'special', jsonb_build_object(
          'requires_any_of', jsonb_build_array('matrix.full', 'essence.report', 'journey.report'),
          'price_cents', 990
        )
      )
    )
where id = 'conexao_almas';
