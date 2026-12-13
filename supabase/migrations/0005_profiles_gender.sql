-- 0005 — Gênero declarado no perfil
-- Coletado na calculadora junto de nome e data — não altera cálculos,
-- não limita acesso a conteúdo (spec: manifestações artísticas são
-- exploráveis por todas as pessoas).

alter table public.profiles
  add column if not exists gender text
    check (gender in ('feminino', 'masculino', 'outro', 'prefiro_nao_informar'));
