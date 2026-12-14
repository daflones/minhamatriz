# Painel Administrativo — Plano de implementação

Adendo: `Minha-Matriz-Painel-Administrativo-Devin.md` (13/12/2026).
Este documento é a Fase 0: inventário real, mapa de dependências e plano de rotas.
Nada aqui é suposição — cada item foi verificado no código e nas migrations.

## 1. Inventário real (verificado em 13/12/2026)

### Banco (migrations 0001–0006 aplicadas)

| Domínio | Existe | Observação |
|---|---|---|
| profiles | ✅ | `role` limitado a `user/editor/admin`; sem e-mail (fica em auth.users) |
| consents | ✅ | LGPD básico |
| matrices / connections / journal_entries | ✅ | dados pessoais — admin não lê por padrão (spec §6) |
| house_interpretations | ✅ | 604 fichas posicionais alvo; status draft/review/published/archived |
| karmic_program_content / cycle_interpretations / arcana_representations / practices | ✅ | mesmo ciclo de vida editorial |
| energy_manifestations | ✅ | modelo novo: 22 energias × `feminina`/`masculina` (44 slots), já sem épocas |
| plans / subscriptions | ✅ | plans: free(0), essencia(50), jornada(300) leituras IA/mês; subscriptions provider manual/sandbox |
| ai_jobs / ai_usage_monthly | ✅ | fila + cota do Oráculo |
| **orders / payments / coupons / entitlements** | ❌ | comércio real ainda não existe (só `sandbox_checkout` RPC) |
| **roles granulares** | ❌ | só user/editor/admin |
| **audit_logs** | ❌ | inexistente |
| **support_requests / notifications / feature_flags** | ❌ | inexistente |
| storage bucket `editorial` | ✅ | privado; leitura autenticada, escrita por `is_editor()` |

### Funções/RPCs

- `is_editor()` → profiles.role ∈ {editor, admin}
- `sandbox_checkout(plan_id)` → subscription manual (desenvolvimento)
- `handle_new_user()` → trigger de profile

### Frontend admin atual

- `/admin` único → `AdminPage` (CMS editorial: fichas casa×energia, kármico, energias, manifestações, ciclos, práticas)
- Guard: `useMyRole()` (editor|admin) no frontend + policies `is_editor()` no banco
- Sem layout próprio, sem dashboard, sem gestão de usuários/papéis

## 2. Lacunas → decisões

1. **Papéis**: expandir `profiles.role` para o conjunto do spec (owner, admin, financeiro, editor, revisor, designer, marketing, suporte, operacao). Função `has_any_role(text[])` para policies. Promoção só via RPC auditada — nunca self-service.
2. **Auditoria**: tabela `audit_logs` append-only; RPCs `admin_*` escrevem ator/ação/alvo/motivo/diff sanitizado. Sem update/delete.
3. **Comércio**: não inventar gateway. Orders/payments ficam para quando Stripe existir — o painel administra `subscriptions` (inclusive concessões manuais auditadas) e `plans`.
4. **CMS estruturado**: o CMS atual é genérico e funcional; fase 4 do spec (versionamento, workflow de revisão, importação dry-run) é evolução posterior — registrado como pendência.
5. **Acervo 44 cartas**: `energy_manifestations` já está no modelo novo; a tela de manifestações vira `/admin/assets/cards`.
6. **Dados íntimos**: matrizes, diário e conversas do Oráculo ficam fora do painel (sem política de leitura admin) — conforme §6/§15.

## 3. Mapa de rotas implementado nesta entrega

| Rota | Módulo | Dados |
|---|---|---|
| `/admin` | Dashboard | métricas reais: usuários, assinaturas ativas por plano, jobs IA do mês, cobertura editorial |
| `/admin/users` | Usuários | profiles + plano vigente; ações: atribuir papel, conceder/revogar assinatura (auditadas) |
| `/admin/subscriptions` | Assinaturas | lista real + concessão/revogação auditadas |
| `/admin/oracle` | Oráculo/operação | ai_jobs (status/erro/modelo/tokens) + ai_usage_monthly |
| `/admin/audit` | Auditoria | audit_logs (somente owner/admin) |
| `/admin/content/:section` | CMS editorial | monolito existente remapeado (coverage/karmic/arcana/cycles/practices) |
| `/admin/assets/cards` | Acervo 44 cartas | painel de manifestações (grade energia × fem/masc) |

Rotas do spec ainda sem dados reais (orders, products, coupons, support, temple,
marketing, landing editor, methodology, operations) **não são criadas** — o spec
proíbe telas demonstrativas. Entram quando a fonte de dados existir.

## 4. Papéis (migration 0007)

`profiles.role ∈ {user, owner, admin, financeiro, editor, revisor, designer, marketing, suporte, operacao}`

- `has_any_role(text[])` — verificação server-side em policies
- `is_editor()` preservado (editor, admin, owner) para o CMS existente
- `admin_set_role(user, role)` — owner/admin; protege último owner; audita
- `admin_grant_subscription(user, plan, reason)` — admin/financeiro; provider 'manual'; audita
- `admin_revoke_subscription(sub_id, reason)` — admin/financeiro; audita

Policies admin de leitura: profiles, subscriptions, ai_jobs, ai_usage_monthly, audit_logs.

## 5. Fases seguintes (pendências registradas)

- **F2**: editor de planos/preços versionados; orders quando gateway existir ✅ (0009 — orders, price_cents, admin_update_plan auditada; /admin/orders + /admin/plans)
- **F4**: CMS estruturado (revisões, workflow draft→review→published com papéis separados, importação JSON dry-run, prévia fiel)
- **F5**: acervo completo ✅ parcial — upload drag-drop nos 44 slots feito; variantes/recorte não destrutivo pendente
- **F6+**: Templo/Oráculo configs versionadas, marketing, editor da landing, suporte/LGPD

## 7. Importação da base de conhecimento (14/12/2026)

Fonte: `Minha-Matriz-Importacao-Consolidada-v0.26.sql` (lote editorial consolidado, ~13 MB, 1184 inserts versionados).

Aplicado via Management API em lotes (inserts `on conflict do nothing` — idempotentes):

| Staging `mm_editorial_staging.content_import` | Linhas | Chaves |
|---|---|---|
| arcana_reference | 22 | 22 (referência interna, `internal_reference_only`) |
| house_interpretation | 999 | **604 posições** (casa × energia, multi-versão até 0.23.0) |
| house_protocol | 39 | 32 casas (protocolo interno) |
| karmic_reference | 78 | 26 (referência interna) |
| purpose_interpretation | 46 | 46 (propósitos — sem tabela viva ainda) |

**Promovido:** última versão de cada posição → `public.house_interpretations` como **draft**
(604 fichas; headings "Em positivo/negativo" renomeados para "Expressão luminosa/em sombra";
proveniência `staging_key`/`staging_version` preservada em `body`).

**Pendente:**
- Revisão editorial no CMS → draft → review → published (coverage grid já acende)
- `purpose_interpretation`: criar tabela viva + leitura na MatrixPage (propósitos) quando decidido publicar
- Referências internas (arcana/house/karmic): candidatas a grounding do ai-worker, não são leitura pública

## 6. Riscos e critérios de aceite

- Service role nunca em `VITE_*` — todas as ações via RPC definer com validação de papel
- Último owner não pode ser removido (guard na RPC + teste)
- Concessão de assinatura gera linha em audit_logs com motivo obrigatório
- Visitante/usuário comum em /admin → negado no frontend E no banco (policies)
- Nenhuma rota inventada sem fonte de dados real
