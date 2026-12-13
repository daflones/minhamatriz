-- 0003 — Checkout sandbox (ambiente de desenvolvimento)
-- RPC SECURITY DEFINER que ativa um plano via provider 'manual'.
-- Substituir pelo webhook do Stripe quando as chaves de produção existirem.
-- Para desativar o sandbox em produção: revoke execute on function public.sandbox_checkout(text);

create or replace function public.sandbox_checkout(p_plan_id text)
returns public.subscriptions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_sub public.subscriptions;
begin
  if v_uid is null then
    raise exception 'auth required';
  end if;
  if p_plan_id not in ('free', 'essencia', 'jornada') then
    raise exception 'invalid plan: %', p_plan_id;
  end if;

  -- encerra assinatura ativa anterior (troca de plano)
  update public.subscriptions
     set status = 'canceled'
   where user_id = v_uid and status = 'active';

  insert into public.subscriptions (user_id, plan_id, status, provider, provider_ref, current_period_end)
  values (v_uid, p_plan_id, 'active', 'manual', 'sandbox', now() + interval '30 days')
  returning * into v_sub;

  return v_sub;
end;
$$;

grant execute on function public.sandbox_checkout(text) to authenticated;
