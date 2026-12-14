-- 0007 — Fundação do painel administrativo
-- Papéis granulares, has_any_role, audit_logs append-only,
-- policies de leitura administrativa e RPCs auditadas.
-- Promoção de papel e concessão de acesso SOMENTE via estas RPCs
-- (service-side validation + trilha de auditoria). Nunca self-service.

-- 1) Papéis granulares (amplia o conjunto user/editor/admin do 0002)
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in (
    'user', 'owner', 'admin', 'financeiro', 'editor',
    'revisor', 'designer', 'marketing', 'suporte', 'operacao'
  ));

-- is_editor() do 0002 passa a incluir owner (mantém compatibilidade do CMS)
create or replace function public.is_editor()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('editor', 'admin', 'owner')
  );
$$;

-- Verificação de papel em policies/RPCs
create or replace function public.has_any_role(p_roles text[])
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = any(p_roles)
  );
$$;

-- 2) Auditoria append-only
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  action text not null,
  target_table text,
  target_id text,
  reason text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs (actor_id);

alter table public.audit_logs enable row level security;

-- Leitura: owner/admin apenas. Insert: ninguém direto (só via RPC definer).
create policy "audit logs admin read" on public.audit_logs
  for select using (public.has_any_role(array['owner','admin']));

revoke insert, update, delete on public.audit_logs from authenticated, anon;
grant select on public.audit_logs to authenticated;

-- 3) Leitura administrativa de dados operacionais (não íntimos)
create policy "profiles admin read" on public.profiles
  for select using (public.has_any_role(array['owner','admin','financeiro','suporte','operacao']));

create policy "subscriptions admin read" on public.subscriptions
  for select using (public.has_any_role(array['owner','admin','financeiro','suporte','operacao']));

create policy "ai jobs admin read" on public.ai_jobs
  for select using (public.has_any_role(array['owner','admin','operacao']));

create policy "ai usage admin read" on public.ai_usage_monthly
  for select using (public.has_any_role(array['owner','admin','operacao','financeiro']));

-- 4) RPCs administrativas auditadas

-- Atribuir papel: owner/admin; nunca remove o último owner.
create or replace function public.admin_set_role(p_user_id uuid, p_role text)
returns public.profiles
language plpgsql
security definer set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old text;
  v_row public.profiles;
begin
  if v_actor is null then raise exception 'auth required'; end if;
  if not public.has_any_role(array['owner','admin']) then
    raise exception 'forbidden: requires owner or admin role';
  end if;
  if p_role not in ('user','owner','admin','financeiro','editor','revisor','designer','marketing','suporte','operacao') then
    raise exception 'invalid role: %', p_role;
  end if;

  select role into v_old from public.profiles where id = p_user_id for update;
  if not found then raise exception 'user not found'; end if;

  -- guarda do último owner
  if v_old = 'owner' and p_role <> 'owner' then
    if (select count(*) from public.profiles where role = 'owner') <= 1 then
      raise exception 'cannot remove the last owner';
    end if;
  end if;

  update public.profiles set role = p_role where id = p_user_id returning * into v_row;

  insert into public.audit_logs (actor_id, action, target_table, target_id, detail)
  values (v_actor, 'admin.set_role', 'profiles', p_user_id::text,
          jsonb_build_object('from', v_old, 'to', p_role));

  return v_row;
end;
$$;

-- Conceder assinatura manual (cortesia/atendimento): admin/financeiro + motivo.
create or replace function public.admin_grant_subscription(p_user_id uuid, p_plan_id text, p_reason text)
returns public.subscriptions
language plpgsql
security definer set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_sub public.subscriptions;
begin
  if v_actor is null then raise exception 'auth required'; end if;
  if not public.has_any_role(array['owner','admin','financeiro','suporte']) then
    raise exception 'forbidden: requires owner, admin, financeiro or suporte role';
  end if;
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'reason required';
  end if;
  if not exists (select 1 from public.plans where id = p_plan_id) then
    raise exception 'invalid plan: %', p_plan_id;
  end if;

  update public.subscriptions set status = 'canceled'
   where user_id = p_user_id and status = 'active';

  insert into public.subscriptions (user_id, plan_id, status, provider, provider_ref, current_period_end)
  values (p_user_id, p_plan_id, 'active', 'manual', 'admin_grant', now() + interval '30 days')
  returning * into v_sub;

  insert into public.audit_logs (actor_id, action, target_table, target_id, reason, detail)
  values (v_actor, 'admin.grant_subscription', 'subscriptions', v_sub.id::text,
          p_reason, jsonb_build_object('user_id', p_user_id, 'plan_id', p_plan_id));

  return v_sub;
end;
$$;

-- Revogar assinatura manual: admin/financeiro + motivo.
create or replace function public.admin_revoke_subscription(p_subscription_id uuid, p_reason text)
returns public.subscriptions
language plpgsql
security definer set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_sub public.subscriptions;
begin
  if v_actor is null then raise exception 'auth required'; end if;
  if not public.has_any_role(array['owner','admin','financeiro','suporte']) then
    raise exception 'forbidden: requires owner, admin, financeiro or suporte role';
  end if;
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'reason required';
  end if;

  update public.subscriptions set status = 'canceled'
   where id = p_subscription_id and status = 'active'
  returning * into v_sub;
  if not found then raise exception 'subscription not found or not active'; end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, reason, detail)
  values (v_actor, 'admin.revoke_subscription', 'subscriptions', p_subscription_id::text,
          p_reason, jsonb_build_object('user_id', v_sub.user_id, 'plan_id', v_sub.plan_id));

  return v_sub;
end;
$$;

grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_grant_subscription(uuid, text, text) to authenticated;
grant execute on function public.admin_revoke_subscription(uuid, text) to authenticated;
