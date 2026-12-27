-- 0030 — libera kind 'biography_for_ai' no consentimento de contexto biográfico
alter table public.consents drop constraint consents_kind_check;
alter table public.consents add constraint consents_kind_check
  check (kind = any (array['analytics','ai_reading','sensitive_data','journal_for_ai','marketing','biography_for_ai']));
