# Plano de Implementação — Minha Matriz

## Status por etapa

| Etapa | Escopo | Status |
|---|---|---|
| 0 — Diagnóstico | Inventário de docs, git, plano, .env.example, licenças | ✅ Concluída |
| 1 — Fundação | Vite+React+TS strict, tokens/tipografia, shell, router, Query, cliente Supabase, Auth, migrations | ✅ Concluída (migrations prontas; Supabase CLI/Docker ausentes — ver limitações) |
| 2 — Motor matemático | 32 casas, propósitos, chakras, roda, 16 mesas, compatibilidade, códigos kármicos, fixtures | ✅ Concluída — 45 testes de domínio + validador Python de referência |
| 3 — Telas principais | Landing, calculadora, onboarding, Meu Universo, Minha Matriz, leitura de casa, ciclos, Memórias, Conexões | ✅ Concluída |
| 4 — Biblioteca/admin | Modelagem editorial (tabelas criadas), CMS, importador dry-run, cobertura | 🟡 Parcial — tabelas + RLS prontas; CMS/importador pendentes |
| 5 — Jornada e práticas | Diário (local), consentimento, arquétipos, templo | 🟡 Parcial — estrutura + diário local; práticas aguardam catálogo editorial |
| 6 — IA e comercial | Contratos, adapters, Oráculo, cotas, entitlements | 🟡 Parcial — contratos Zod + tabelas; jobs/adapters pendentes |
| 7 — Docs/testes | Documentação, testes finais, relatório | 🟡 Em andamento |

## Verificação
- `npx tsc --noEmit -p tsconfig.app.json` — limpo
- `npx vitest run` — 50 testes (45 domínio + 5 smoke de UI)
- `npx vite build` — ok, com code-splitting de vendors
- `python validar_metodologia.py` — 73.414 datas, 602 pares, 604 datas 1–9999, 26+35 caudas

## Backend Supabase (provisionado)
- Projeto `rpljvhrzuvlmynuyjsyj` — migration `0001_init.sql` aplicada via Management API (sem CLI/Docker no ambiente).
- 14 tabelas criadas, RLS ativo em todas; verificado: `plans` leitura pública OK, `matrices` escrita anônima bloqueada (401).
- 3 planos seed (`free`/`essencia`/`jornada`); 26 programas kármicos importados como `draft` via `supabase/import-editorial.mjs --apply` (idempotente por chave natural).
- Credenciais em `.env` (frontend) e `supabase/.env.local` (service, nunca no bundle) — ambas gitignored.
- Pendente no projeto: habilitar provedor Google no Auth (console), configurar SMTP/e-mail templates e Storage buckets para mídia editorial.

## Limitações do ambiente
- **Sem Supabase CLI/Docker**: Edge Functions e Storage não rodam localmente; aplicamos SQL via Management API.
- **Browser preview**: automação de screenshots indisponível; UI verificada por smoke tests com Testing Library.

## Pendências metodológicas (adendo §9)
- `wheelEnergyAtAge` retorna `null` para idade ≥80 (regra civil pendente — M04).
- E01/E02 (inclusividade de bordas), D01/D02 (datas civis da roda), C01/S01 ainda abertos.
