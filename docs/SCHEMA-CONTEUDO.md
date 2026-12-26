# Esquema das tabelas de conteúdo — Supabase `minhamatriz` (rpljvhrzuvlmynuyjsyj)

Levantamento feito em 26/12/2026 direto do banco de produção (PostgREST OpenAPI +
contagens reais) cruzado com `supabase/migrations/`. **Somente leitura — nada foi
alterado.**

> Fonte de verdade do DDL: `supabase/migrations/0001`–`0026`.
> Convenção editorial (migração 0019): substituição = **nova linha com
> `revision+1`, `status='published'` e `canon_version='v1-canon'`**. A leitura
> sempre pega a maior revisão publicada; a antiga fica como histórico/rollback.

---

## 1. Correção dos nomes (tabela citada → nome real no banco)

| Nome citado | Nome real | Observação |
|---|---|---|
| `chakra_interpretation` (singular) | **`chakra_interpretations`** | O plural é o correto. Não existe `chakra_interpretation` nem `chakra_aggregate`. |
| `cycle_energy` | **`cycle_energies`** | 1 linha por energia (22). |
| `five_year_table` | — | **Não existe como tabela.** Os dados de faixas/mesas vivem em `mesa_protocols.body` (JSONB: `interval_labels`, `ordered_slots`, `decade_anchor_houses`) e a roda em `cycle_energies`. |
| `archetype_universal` | **`arcana_profiles`** | 1 linha por energia (22). |
| `relationship_core` | **`relationship_cores`** | |
| `joint_karmic_program` | **`karmic_program_content`** | Programas conjuntos são linhas com `scope='joint'` na mesma tabela dos individuais (`scope='individual'`). |
| `purpose_interpretation` | **`purpose_interpretations`** | |
| `meditation`, `mantras`, `affirmations`, `crystals`, `integration_exercises` | **`practices`** + seções de **`arcana_profiles`** | Não existem tabelas separadas. `practices.kind ∈ (meditacao, mantra, afirmacao, conexao_arquetipica, ritual, respiracao)` — **não há kinds `cristal`/`exercicio`**. Cristais e exercícios de integração hoje entram como **seções do `body.sections[]` do `arcana_profiles`** (ver §4). |

Tabelas de conteúdo reais no schema `public` (33 no total; as editoriais são):

`house_interpretations`, `chakra_interpretations`, `cycle_interpretations`,
`cycle_energies`, `mesa_protocols`, `arcana_profiles`, `arcana_representations`,
`relationship_cores`, `karmic_program_content`, `purpose_interpretations`,
`practices`, `energy_manifestations`, `editorial_references`.

---

## 2. Esquema por tabela

Legenda: **NN** = NOT NULL · **PK** = primary key · **UQ** = unique ·
**DF** = default · **CK** = check.

### 2.1 `house_interpretations` — fichas das casas (870 linhas, todas published)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| house_code | text | NN | — |
| arcana_id | smallint | NN | CK `between 1 and 22` |
| locale | text | NN | `'pt-BR'` |
| methodology_version | text | NN | `'mm-1.1'` |
| status | text | NN | `'draft'` CK `('draft','review','published','archived')` |
| revision | integer | NN | `1` |
| title | text | NN | — |
| summary | text | | |
| body | jsonb | NN | `'{}'` |
| author_id | uuid | | — (sem FK) |
| published_at | timestamptz | | |
| created_at | timestamptz | NN | `now()` |
| updated_at | timestamptz | NN | `now()` |
| canon_version | text | | (0019) |

- **UQ:** `(house_code, arcana_id, locale, revision)`
- **Índice:** `house_interp_lookup_idx (house_code, arcana_id, locale, status)`
- **Servido:** maior `revision` com `status='published'`.
- **Exemplo real:** `house_code='A'`, `arcana_id=1`, `revision=2`,
  `methodology_version='mm-1.1-adendo-aprovado'`, `canon_version='v1-canon'`,
  `title='A presença que inaugura possibilidades'`.
- `body`: `{ sections: [{heading, text}], body_markdown, word_count,
  source_references, content_origin, canon_batch, review_required }`.

### 2.2 `chakra_interpretations` — **nome correto é o plural** (267 linhas)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| chakra | text | NN | CK `('coronario','frontal','laringeo','cardiaco','plexo','sacral','raiz')` |
| dimension | text | NN | CK `('psiquico','energetico','emocional')` |
| arcana_id | smallint | NN | CK `between 1 and 22` |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão editorial |
| revision | integer | NN | `1` |
| title | text | | |
| body | jsonb | NN | `'{}'` |
| published_at | timestamptz | | |
| created_at | timestamptz | NN | `now()` |
| updated_at | timestamptz | NN | `now()` |
| canon_version | text | | (0019) |

- **UQ:** `(chakra, dimension, arcana_id)` — **não inclui revision nem locale**
  → só existe 1 linha por combinação; substituição é **UPDATE in-place**
  (incrementar `revision`), não insert de revisão nova.
- **Cobertura máx:** 7 chakras × 3 dimensões × 22 arcanos = 462 combos;
  hoje 267 (32 com `canon_version='v1-canon'`, 235 legado).
- `body`: `{ sections: [{heading, text}], body_markdown, staging_key,
  staging_version }`.

### 2.3 `cycle_interpretations` — fichas das mesas (0 linhas — vazia)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| chapter_index | smallint | NN | CK `between 1 and 16` |
| card_index | smallint | NN | CK `between 1 and 5` |
| arcana_id | smallint | NN | CK `between 1 and 22` |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão |
| revision | integer | NN | `1` |
| title | text | NN | — |
| body | jsonb | NN | `'{}'` |
| published_at | timestamptz | | |
| created_at | timestamptz | NN | `now()` |
| canon_version | text | | (0019) |

- **UQ:** `(chapter_index, card_index, arcana_id, locale, revision)`
- **Servido:** todas as linhas published cujo `arcana_id` está na matriz.
- `body`: esperado `{ text }` (o front lê `body.text` como `bodyText`).

### 2.4 `cycle_energies` — 1 ficha por energia na Roda da Vida (22 linhas)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| energy_id | smallint | NN | **UQ** · CK `between 1 and 22` |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão |
| revision | integer | NN | `1` |
| title | text | | |
| body | jsonb | NN | `'{}'` |
| canon_version | text | | |
| published_at | timestamptz | | |
| created_at / updated_at | timestamptz | NN | `now()` |

- **UQ:** `energy_id` (global) → UPDATE in-place; `revision` só versiona.
- `body`: `{ sections, body_markdown, arcana_name, word_count, ... }`.

### 2.5 `mesa_protocols` — protocolo editorial por mesa (16 linhas)

Mesma estrutura de `cycle_energies`, trocando `energy_id` por:

- **`chapter_index` smallint NN UQ CK `between 1 and 16`**

`body` é rico: `{ chapter, age_start, age_end, decade_start, ordered_slots,
interval_labels[{slot,label,shared,anchor_house,temporal_status}],
decade_anchor_houses, sections[{heading,text}], body_markdown, ... }`.

### 2.6 `arcana_profiles` — Conexão Arquetípica (22 linhas, rev 2, canon)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| energy_id | smallint | NN | **UQ** · CK `between 1 and 22` |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão |
| revision | integer | NN | `1` |
| title | text | | |
| body | jsonb | NN | `'{}'` |
| published_at | timestamptz | | |
| created_at / updated_at | timestamptz | NN | `now()` |
| canon_version | text | | |

- **UQ:** `energy_id` → 1 linha por energia; UPDATE in-place (`revision` só
  marca versão — hoje todas estão em `revision=2`).
- `body`: `{ arcana_id, arcana_name, title, subtitle, keywords[], sections
  [{heading,text}], body_markdown, word_count, ... }`.
- **Servido:** `useArcanaProfile` → maior `revision` published (só existe 1).
- As abas da página (Fundamentos, Simbolismo, etc.) são derivadas dos
  **`heading` das seções** por palavra-chave — títulos novos devem seguir o
  vocabulário existente para caírem na aba certa.

### 2.7 `arcana_representations` — **casa dos 66 textos** (0 linhas — vazia)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| arcana_id | smallint | NN | CK `between 1 and 22` |
| representation | text | NN | CK `('mitologia','cosmovisao','indigena','natureza')` |
| collection_year | smallint | NN | `2026` |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão |
| title | text | NN | — |
| body | jsonb | NN | `'{}'` |
| image_path | text | | |
| published_at | timestamptz | | |
| created_at | timestamptz | NN | `now()` |
| canon_version | text | | (0019) |

- **UQ:** `(arcana_id, representation, collection_year, locale)`
- **Sem coluna `revision`** — versionamento é por `collection_year` (o front
  serve o maior ano publicado).
- **Servido:** `useArcanaRepresentation(arcanaId, representation)` →
  `collection_year` desc, `status='published'`.
- `body`: `{ text }` **ou** `{ sections: [{heading, text}] }` — o front aceita
  os dois (`body.text ?? sections.map(→ '**heading**\ntext')`).

### 2.8 `relationship_cores` — Nossa Conexão (249 linhas)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| position | text | NN | posições da matriz conjunta: `A,B,D,E,J,K,M,R,S,W,Y,AMOR,DINHEIRO` |
| arcana_id | smallint | NN | CK `between 1 and 22` |
| locale | text | NN | `'pt-BR'` |
| methodology_version | text | NN | `'joint-nine-recalculate-v1'` |
| status | text | NN | `'draft'` CK padrão |
| revision | integer | NN | `1` |
| title | text | NN | — |
| summary | text | | |
| body | jsonb | NN | `'{}'` |
| canon_version | text | | |
| published_at | timestamptz | | |
| created_at / updated_at | timestamptz | NN | `now()` |

- **UQ:** `(position, arcana_id, locale)` → UPDATE in-place.
- **Índice:** `relationship_cores_lookup_idx (position, arcana_id, locale, status)`
- `body`: `{ zone, contexts{amizade,amorosa,familiar,pais_filhos,profissional,
  sociedade_empresarial,outras}, sections[{heading,text}], position_name,
  context_architecture, ... }`.

### 2.9 `karmic_program_content` — kármicos individuais + conjuntos (87 linhas)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| code_string | text | NN | ex. `'3-7-22'` (ordenado) |
| scope | text | NN | CK `('individual','joint')` |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão |
| revision | integer | NN | `1` |
| title | text | NN | — |
| body | jsonb | NN | `'{}'` |
| published_at | timestamptz | | |
| created_at | timestamptz | NN | `now()` |
| canon_version | text | | |

- **UQ:** `(code_string, scope, locale, revision)` → insert de revisão nova OK.
- `body` (joint, exemplo real): `{ code, scope, contexts{…7 contextos},
  sections{light,shadow,transmutation,present_echoes,three_energies,
  matrix_crossings,spiritual_meaning,past_life_narratives,
  reflection_questions,relationship_contexts}, affirmation, ordered_positions,
  past_life_narratives, reflection_questions, ... }`.

### 2.10 `purpose_interpretations` — Oráculo/propósitos (46 linhas)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| purpose_kind | text | NN | CK `('pessoal','social','universal')` |
| arcana_id | smallint | NN | CK `between 1 and 22` |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão |
| revision | integer | NN | `1` |
| title | text | | |
| body | jsonb | NN | `'{}'` |
| published_at | timestamptz | | |
| created_at / updated_at | timestamptz | NN | `now()` |
| canon_version | text | | |

- **UQ:** `(purpose_kind, arcana_id)` → UPDATE in-place.
- `body`: `{ sections[{heading,text}], body_markdown|markdown, staging_key,
  staging_version }` — front lê `body.sections`.

### 2.11 `practices` — Templo Interior (0 linhas — vazia)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| kind | text | NN | CK `('meditacao','mantra','afirmacao','conexao_arquetipica','ritual','respiracao')` |
| arcana_id | smallint | | CK `between 1 and 22` (nullable = prática geral) |
| locale | text | NN | `'pt-BR'` |
| status | text | NN | `'draft'` CK padrão |
| title | text | NN | — |
| body | jsonb | NN | `'{}'` |
| media_path | text | | |
| published_at | timestamptz | | |
| created_at | timestamptz | NN | `now()` |
| canon_version | text | | |

- **Sem unique** — várias linhas por kind/arcano permitidas.
- **Servido:** TODAS as published de `locale='pt-BR'`, ordenadas por
  `created_at` (`usePublishedPractices`). O front filtra por `arcanaId` na
  página do arcano e lista tudo no Templo Interior.
- `body`: front lê `body.text` ou `body.steps[]`.

### 2.12 `energy_manifestations` — arte das 22 energias (44 linhas)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| energy_id | smallint | NN | CK implícito 1–22 |
| manifestation | text | NN | CK `('feminina','masculina')` |
| title | text | | |
| caption | text | | |
| image_path | text | | ex. `'energias/02/masculina.png'` |
| status / locale / body / canon_version / published_at / created_at / updated_at | | | |

- **UQ:** `(energy_id, manifestation)`

### 2.13 `editorial_references` — fundamentação interna do Oráculo (staging)

| Coluna | Tipo | Nulo | Default |
|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` **PK** |
| ref_kind | text | NN | CK `('arcana','house_protocol','karmic')` |
| ref_key | text | NN | |
| payload | jsonb | NN | |
| created_at | timestamptz | NN | `now()` |

- **UQ:** `(ref_kind, ref_key)` · **sem policy de leitura pública** (só
  service_role) — não usar para conteúdo servido.

---

## 3. Respostas diretas

### Onde entram os 66 textos (Mitologia, Cosmovisão, Forças da Natureza)?

**`arcana_representations`** — a tabela já existe exatamente para isso e está
**vazia** (0 linhas). O check permite 4 valores; a página do arcano usa 3:

| Texto | `representation` | Rótulo na UI |
|---|---|---|
| Mitologia | `'mitologia'` | Mitologia |
| Cosmovisão | `'cosmovisao'` | Cosmovisão |
| Forças da natureza | `'natureza'` | Forças da natureza |

(`'indigena'` existe no enum mas **não é exibido** hoje — evite usá-lo.)

Template de insert (22 × 3 = 66 linhas):

```sql
insert into public.arcana_representations
  (arcana_id, representation, collection_year, locale, status, title, body, published_at)
values
  (1, 'mitologia', 2026, 'pt-BR', 'published', '<título>',
   '{"text": "..."}'::jsonb, now())
on conflict (arcana_id, representation, collection_year, locale)
do update set title = excluded.title, body = excluded.body,
              status = 'published', published_at = now();
```

### Markdown ou HTML?

**Markdown (dialeto próprio), nunca HTML.** O front renderiza via
`SectionBody` (`src/features/reading/HouseReadingPage.tsx`), que interpreta:

- `**Termo:**` no início → linha de definição com termo dourado
- `“…”` → itálico ivory
- `### título` → eyebrow dourado
- listas `-`/`*` → marcadores ✦ dourados
- listas numeradas → algarismos romanos
- `> citação` → epígrafe com filete
- `**negrito**` inline

`body.body_markdown` (string) existe como espelho markdown cru nas linhas canon,
mas o que a UI consome são `body.sections[].text` / `body.text`. HTML seria
exibido como texto literal — não usar tags.

### Limite de tamanho?

**Sem limite de aplicação.** `text`/`jsonb` no Postgres vão até ~1 GB; não há
CHECK de tamanho nem truncamento no front. Referência real: bodies canon têm
~30–60 KB (`word_count` ~3–5k palavras por ficha). Recomendo manter cada
`body` abaixo de ~500 KB e `sections[].text` abaixo de ~50 KB por seção para
não pesar a resposta da API.

---

## 4. Onde vivem hoje: cristais, mantras, exercícios (Templo Interior)

- **`practices`** existe para meditações/mantras/afirmações/rituais/respiração,
  mas está **vazia** e **não tem kinds para cristais nem exercícios de
  integração**.
- Na prática, o conteúdo do arcano ("Cristais", "Mantras e afirmações",
  "Exercícios") já está **dentro de `arcana_profiles.body.sections[]`** como
  headings — a aba "Meditações e Práticas" da Conexão Arquetípica lê essas
  seções. O `EnergyPractices` da página também lista `practices` publicadas
  por `arcana_id`, se/quando forem cadastradas.
- **Recomendação:** se os novos textos de cristais/exercícios são por energia,
  o caminho de menor atrito é **acrescentar/atualizar seções no
  `arcana_profiles`** (UPDATE in-place do body JSONB). Se forem itens
  independentes reutilizáveis, `practices` precisaria de CHECK ampliado
  (`'cristal'`, `'exercicio'`) via migração — decisão editorial sua.

---

## 5. Estratégia de importação por tabela

| Tabela | Estratégia segura |
|---|---|
| `house_interpretations` | INSERT nova linha `revision = max+1`, `status='published'`, `canon_version='v1-canon'` — UQ inclui revision. **Pular `house_code='E'`** (todas as 22 energias). |
| `chakra_interpretations` | **UPDATE in-place** por `(chakra, dimension, arcana_id)` — UQ não tem revision. Incrementar `revision`, setar `canon_version`. |
| `cycle_interpretations` | INSERT por `(chapter_index, card_index, arcana_id, locale, revision)` — hoje vazia. |
| `cycle_energies` / `mesa_protocols` / `arcana_profiles` | **UPDATE in-place** (UQ na chave natural). Incrementar `revision`, `canon_version='v1-canon'`. |
| `arcana_representations` | INSERT dos 66 (ou UPSERT por `collection_year`). |
| `relationship_cores` | UPDATE in-place por `(position, arcana_id, locale)` se for substituir; ou nova `methodology_version` se quiser conviver. |
| `karmic_program_content` | INSERT `revision+1` por `(code_string, scope, locale)`. |
| `purpose_interpretations` | UPDATE in-place por `(purpose_kind, arcana_id)`. |
| `practices` | INSERT livre (sem UQ). |

⚠️ Detalhe crítico: nas tabelas com UQ **sem** `revision`
(`chakra_interpretations`, `purpose_interpretations`, `cycle_energies`,
`mesa_protocols`, `arcana_profiles`, `relationship_cores`), um INSERT cego
dá erro de conflito — tem que ser UPDATE do `body`/`title`/`status`/
`published_at`/`revision`/`canon_version` da linha existente.
