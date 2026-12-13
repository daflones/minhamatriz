# Plano de Implementação — Minha Matriz

## Status por etapa

| Etapa | Escopo | Status |
|---|---|---|
| 0 — Diagnóstico | Inventário de docs, git, plano, .env.example, licenças | ✅ Concluída |
| 1 — Fundação | Vite+React+TS strict, tokens/tipografia, shell, router, Query, cliente Supabase, Auth, migrations | ✅ Concluída (migrations prontas; Supabase CLI/Docker ausentes — ver limitações) |
| 2 — Motor matemático | 32 casas, propósitos, chakras, roda, 16 mesas, compatibilidade, códigos kármicos, fixtures | ✅ Concluída — 45 testes de domínio + validador Python de referência |
| 3 — Telas principais | Landing, calculadora, onboarding, Meu Universo, Minha Matriz, leitura de casa, ciclos, Memórias, Conexões | ✅ Concluída |
| 4 — Biblioteca/admin | Modelagem editorial, CMS, importador dry-run, cobertura | ✅ Concluída — CMS em `/admin` (grade 32×22 + editor + ciclo de publicação); importador aplicado |
| 5 — Jornada e práticas | Diário, consentimento, arquétipos, templo | 🟡 Parcial — diário + consentimentos no DB; práticas aguardam catálogo editorial |
| 6 — IA e comercial | Contratos, adapters, Oráculo, cotas, entitlements | 🟡 Parcial — Edge Function `ai-worker` deployada e verificada (consentimento → fontes publicadas → citações); checkout pendente |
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
- Bucket `editorial` criado; Edge Function `ai-worker` (v3) deployada via Management API e verificada end-to-end (consent gate + citações de fichas publicadas + fila ai_jobs).
- Conta editor dev: `editor@minhamatriz.app` (papel admin; credencial em `supabase/.dev-editor.txt`, gitignored).
- Pendente no projeto: provedor Google no Auth (exige credenciais Google Cloud), SMTP/e-mail templates, chaves de checkout sandbox.

## Limitações do ambiente
- **Sem Supabase CLI/Docker**: Edge Functions e Storage não rodam localmente; aplicamos SQL via Management API.
- **Browser preview**: automação de screenshots indisponível; UI verificada por smoke tests com Testing Library.

## Pendências metodológicas (adendo §9)
- `wheelEnergyAtAge` retorna `null` para idade ≥80 (regra civil pendente — M04).
- E01/E02 (inclusividade de bordas), D01/D02 (datas civis da roda), C01/S01 ainda abertos.
