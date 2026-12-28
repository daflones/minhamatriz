import * as React from 'react';
import { Plus } from 'lucide-react';
import { HOUSE_DEFINITIONS, ARCANA, INDIVIDUAL_KARMIC_PROGRAMS, houseByCode, arcanaRoman, type HouseCode } from '@domain/index';
import { useAuth } from '@/features/auth/auth-context';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  useMyRole, useHouseFichas, useSaveFicha, useSetFichaStatus,
  useKarmicContent, useSetKarmicStatus,
  useEditorialRows, useSetRowStatus, useSaveRow,
  type HouseFicha, type EditorialStatus, type GenericTable, type GenericRow,
} from './editorial-service';
import { ADMIN_ROLES, ROLE_LABELS } from './admin-service';
import { CoverageBoard } from './CoverageBoard';
import { Button } from '@/components/ui/button';
import { Badge, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/primitives';
import { toast } from 'sonner';

const STATUS_LABEL: Record<EditorialStatus, string> = {
  draft: 'rascunho', review: 'em revisão', published: 'publicada', archived: 'arquivada',
};
const STATUS_VARIANT: Record<EditorialStatus, 'muted' | 'gold'> = {
  draft: 'muted', review: 'muted', published: 'gold', archived: 'muted',
};

/** CMS editorial — grade de cobertura casa×energia + editor de fichas. */
export function AdminPage() {
  const { user, loading } = useAuth();
  const role = useMyRole();
  const [tab, setTab] = React.useState<'board' | 'coverage' | 'karmic' | 'arcana' | 'profiles' | 'purposes' | 'chakras' | 'cycles' | 'practices' | 'manifestations' | 'cycle-energies' | 'mesas' | 'nucleos'>('board');

  if (!isSupabaseConfigured) {
    return <Notice title="Painel editorial" text="Backend não configurado — defina as variáveis do Supabase para usar o CMS." />;
  }
  if (loading || role.isLoading) return <div className="space-y-3">{[0,1,2].map(i=><Skeleton key={i} className="h-16" />)}</div>;
  if (!user) {
    return <Notice title="Painel editorial" text="Entre com uma conta de editor para acessar." />;
  }
  if (!role.data || !ADMIN_ROLES.includes(role.data)) {
    return <Notice title="Acesso restrito" text="Sua conta não tem papel editorial. Peça a promoção a um administrador." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="t-eyebrow text-gold">Administração · papel {ROLE_LABELS[role.data]}</p>
          <h1 className="t-h1 mt-2 text-ivory">Biblioteca editorial</h1>
        </div>
        <div className="flex gap-2" role="tablist" aria-label="Seções do CMS">
          {([['board', 'Status editorial'], ['coverage', 'Fichas casa × energia'], ['karmic', 'Programas kármicos'], ['arcana', 'Energias'], ['profiles', 'Perfis das energias'], ['purposes', 'Propósitos'], ['chakras', 'Chakras'], ['manifestations', 'Manifestações'], ['cycles', 'Ciclos'], ['cycle-energies', 'Ciclos × energia'], ['mesas', 'Mesas da Roda'], ['nucleos', 'Núcleos rel.'], ['practices', 'Práticas']] as const).map(([k, l]) => (
            <button
              key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`rounded-full border px-4 py-1.5 text-[0.78rem] transition-colors ${tab === k ? 'border-gold bg-gold/15 text-gold' : 'border-line text-lavender hover:border-line-strong'}`}
            >{l}</button>
          ))}
        </div>
      </header>
      {tab === 'board' && <CoverageBoard />}
      {tab === 'coverage' && <CoveragePanel canPublish={['owner', 'admin', 'revisor'].includes(role.data)} />}
      {tab === 'karmic' && <KarmicPanel canPublish={['owner', 'admin', 'revisor'].includes(role.data)} />}
      {tab === 'arcana' && <GenericPanel table="arcana_representations" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `${arcanaRoman(r.arcana_id as number)} · ${r.representation} · ${r.collection_year}`} />}
      {tab === 'profiles' && <GenericPanel table="arcana_profiles" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `energia ${arcanaRoman(r.energy_id as number)}`} />}
      {tab === 'purposes' && <GenericPanel table="purpose_interpretations" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `${r.purpose_kind} · ${arcanaRoman(r.arcana_id as number)}`} />}
      {tab === 'chakras' && <GenericPanel table="chakra_interpretations" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `${r.chakra} · ${r.dimension} · ${arcanaRoman(r.arcana_id as number)}`} />}
      {tab === 'manifestations' && <GenericPanel table="energy_manifestations" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `energia ${r.energy_id} · ${String(r.manifestation).replace(/_/g, ' ')}`} />}
      {tab === 'cycles' && <GenericPanel table="cycle_interpretations" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `cap. ${r.chapter_index} · pos. ${r.card_index} · ${arcanaRoman(r.arcana_id as number)}`} />}
      {tab === 'cycle-energies' && <GenericPanel table="cycle_energies" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `energia ${arcanaRoman(r.energy_id as number)}`} />}
      {tab === 'mesas' && <GenericPanel table="mesa_protocols" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `mesa ${r.chapter_index}`} />}
      {tab === 'nucleos' && <GenericPanel table="relationship_cores" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `${r.position} · ${arcanaRoman(r.arcana_id as number)}`} />}
      {tab === 'practices' && <GenericPanel table="practices" canPublish={['owner', 'admin', 'revisor'].includes(role.data)} subtitle={(r) => `${r.kind}${r.arcana_id ? ` · ${arcanaRoman(r.arcana_id as number)}` : ''}`} />}
    </div>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-plum-deep/60 p-8 text-center" data-tilt={2}>
      <h1 className="t-h2 text-ivory">{title}</h1>
      <p className="t-body mt-3 text-lavender">{text}</p>
    </div>
  );
}

/* -------- Grade de cobertura 32×22 -------- */

function CoveragePanel({ canPublish }: { canPublish: boolean }) {
  const fichas = useHouseFichas();
  const [editing, setEditing] = React.useState<{ house: HouseCode; arcana: number; ficha?: HouseFicha } | null>(null);

  if (fichas.isLoading) return <Skeleton className="h-64" />;
  if (fichas.isError) return <ErrorState onRetry={() => fichas.refetch()} />;

  // dados vêm ordenados por revision desc — o Map fica com a última ocorrência,
  // então guardamos explicitamente a maior revisão por casa×energia
  const byKey = new Map<string, HouseFicha>();
  for (const f of fichas.data!) {
    const k = `${f.house_code}|${f.arcana_id}`;
    const prev = byKey.get(k);
    if (!prev || f.revision > prev.revision) byKey.set(k, f);
  }
  const cells = [...byKey.values()];
  const published = cells.filter((f) => f.status === 'published').length;
  const total = HOUSE_DEFINITIONS.length * ARCANA.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-plum-deep/60 p-4" data-tilt={2}>
        <p className="t-ui text-ivory">Cobertura: <strong className="text-gold">{published}</strong> publicadas / {total} posições</p>
        <p className="t-caption text-lavender">{fichas.data!.length} ficha(s) em qualquer status — clique numa célula para editar</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-obsidian-sunken/60 p-3">
        <table className="w-full min-w-[52rem] border-collapse" aria-label="Matriz de cobertura editorial">
          <thead>
            <tr>
              <th className="t-caption sticky left-0 bg-obsidian-sunken p-1 text-left text-lavender">Casa</th>
              {ARCANA.map((a) => (
                <th key={a.id} className="t-caption p-1 text-center font-normal text-lavender" title={a.name}>{a.id}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOUSE_DEFINITIONS.map((h) => (
              <tr key={h.code} className="border-t border-line/50">
                <th scope="row" className="t-caption sticky left-0 bg-obsidian-sunken p-1 pr-2 text-left font-medium text-ivory" title={h.label}>{h.code}</th>
                {ARCANA.map((a) => {
                  const f = byKey.get(`${h.code}|${a.id}`);
                  const st = f?.status;
                  const cls = st === 'published' ? 'bg-gold text-obsidian'
                    : st === 'review' ? 'bg-plum text-ivory border border-gold/40'
                    : st === 'draft' ? 'bg-plum/60 text-lavender'
                    : 'bg-transparent text-lavender/30 hover:bg-plum/40';
                  return (
                    <td key={a.id} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => setEditing({ house: h.code, arcana: a.id, ficha: f })}
                        aria-label={`${h.code} × ${a.name}: ${f ? STATUS_LABEL[f.status] : 'sem ficha'}`}
                        title={`${h.code} × ${a.name}: ${f ? STATUS_LABEL[f.status] : 'sem ficha'}`}
                        className={`h-6 w-full min-w-6 rounded text-[0.6rem] font-semibold transition-colors ${cls}`}
                      >
                        {f ? (st === 'published' ? '✓' : st === 'review' ? '…' : '·') : ''}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <FichaEditor
          house={editing.house}
          arcana={editing.arcana}
          ficha={editing.ficha}
          canPublish={canPublish}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

/* -------- Editor de ficha -------- */

function FichaEditor({ house, arcana, ficha, canPublish, onClose }: {
  house: HouseCode; arcana: number; ficha?: HouseFicha; canPublish: boolean; onClose: () => void;
}) {
  const save = useSaveFicha();
  const setStatus = useSetFichaStatus();
  const [title, setTitle] = React.useState(ficha?.title ?? `${houseByCode(house).label} × ${arcanaRoman(arcana)}`);
  const [summary, setSummary] = React.useState(ficha?.summary ?? '');
  const [sections, setSections] = React.useState(
    ficha?.body?.sections ?? [
      { heading: 'Significado central', text: '' },
      { heading: 'Expressão luminosa', text: '' },
      { heading: 'Expressão em sombra', text: '' },
      { heading: 'Aprendizado e transmutação', text: '' },
    ],
  );
  const [preview, setPreview] = React.useState(false);
  const def = houseByCode(house);

  const submit = async (status: EditorialStatus) => {
    try {
      const id = await save.mutateAsync({
        id: ficha?.id,
        house_code: house, arcana_id: arcana, title, summary,
        status,
        body: { sections: sections.filter((s) => s.text.trim()) },
      });
      if (status === 'published' || status !== ficha?.status) {
        await setStatus.mutateAsync({ id, status });
      }
      toast.success(`Ficha ${STATUS_LABEL[status]} salva.`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{def.code} — {def.label} × {arcanaRoman(arcana)}</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-3">
          {ficha && <Badge variant={STATUS_VARIANT[ficha.status]} className="self-start">{STATUS_LABEL[ficha.status]} · rev {ficha.revision}</Badge>}
          <button type="button" onClick={() => setPreview((v) => !v)} className="t-caption ml-auto text-gold hover:underline">
            {preview ? '← Voltar à edição' : 'Prévia como na leitura'}
          </button>
        </div>
        {preview ? (
          <div className="prose-reading mt-3 max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-obsidian-sunken/60 p-6 text-ivory">
            <h2 className="t-h2">{title || 'Sem título'}</h2>
            {summary && <p className="t-lead text-lavender">{summary}</p>}
            {sections.filter((s) => s.text.trim()).map((s) => (
              <section key={s.heading}>
                <h3 className="t-card">{s.heading}</h3>
                <p>{s.text}</p>
              </section>
            ))}
            {!sections.some((s) => s.text.trim()) && <p className="t-caption text-lavender/60">Seções vazias — nada a pré-visualizar.</p>}
          </div>
        ) : (
        <div className="mt-3 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Título</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Resumo</span>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
          </label>
          {sections.map((s, i) => (
            <label key={i} className="flex flex-col gap-1.5">
              <input value={s.heading}
                onChange={(e) => setSections(sections.map((x, j) => j === i ? { ...x, heading: e.target.value } : x))}
                className="t-caption rounded border-0 bg-transparent px-0 py-0.5 text-gold focus-visible:outline-1 focus-visible:outline-gold" />
              <textarea value={s.text} rows={4}
                onChange={(e) => setSections(sections.map((x, j) => j === i ? { ...x, text: e.target.value } : x))}
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
            </label>
          ))}
          <button type="button" onClick={() => setSections([...sections, { heading: 'Nova seção', text: '' }])}
            className="t-caption self-start text-gold hover:underline">
            + adicionar seção
          </button>
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => submit('draft')} disabled={save.isPending} variant="secondary">Salvar rascunho</Button>
            <Button onClick={() => submit('review')} disabled={save.isPending} variant="outline">Enviar p/ revisão</Button>
            {canPublish && (
              <Button onClick={() => submit('published')} disabled={save.isPending}>
                <Plus className="h-4 w-4" /> Publicar
              </Button>
            )}
          </div>
          <p className="t-caption text-lavender/70">
            {canPublish
              ? 'Publicar torna a ficha visível na leitura de casas para todos.'
              : 'Publicação requer papel de revisor, admin ou owner — envie para revisão.'}
          </p>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* -------- Programas kármicos -------- */

const KARMIC_COVERAGE: CoverageSpec = {
  corner: 'Programa',
  rows: [{ key: 'individual', label: 'Individual' }],
  cols: INDIVIDUAL_KARMIC_PROGRAMS.map((p) => ({ key: p.codeString, label: p.codeString, title: p.title })),
  rowKey: (r) => String(r.scope ?? ''),
  colKey: (r) => String(r.code_string ?? ''),
  defaults: (_rd, cd) => ({ code_string: cd.key, scope: 'individual', revision: 1 }),
  cellText: (rows) => (rows.length ? `r${String(bestRow(rows).revision ?? '?')}` : ''),
};

function KarmicPanel({ canPublish }: { canPublish: boolean }) {
  const list = useKarmicContent();
  const setStatus = useSetKarmicStatus();
  const [editing, setEditing] = React.useState<GenericRow | null>(null);

  if (list.isLoading) return <Skeleton className="h-64" />;
  if (list.isError) return <ErrorState onRetry={() => list.refetch()} />;

  return (
    <>
    <CoverageGrid
      spec={KARMIC_COVERAGE} data={list.data!}
      onCell={(_rd, cd, existing) => {
        if (existing.length) {
          setEditing(existing.slice().sort((a, b) => Number(b.revision) - Number(a.revision))[0]);
        } else {
          setEditing({
            id: '', status: 'draft', title: '', body: {}, published_at: null, created_at: '',
            code_string: cd.key, scope: 'individual', revision: 1,
          } as GenericRow);
        }
      }}
    />
    <p className="t-eyebrow mt-2 text-lavender">Fichas cadastradas</p>
    <ul className="divide-y divide-line rounded-2xl border border-line bg-plum-deep/40">
      {list.data!.map((p) => (
        <li key={p.id} className="flex items-center gap-4 p-4">
          <span className="t-matrix-number w-20 text-gold">{String(p.code_string)}</span>
          <div className="min-w-0 flex-1">
            <p className="t-ui text-ivory">{p.title}</p>
            <p className="t-caption text-lavender">{p.scope === 'joint' ? 'Conjunta' : 'Individual'} · rev. {String(p.revision)}</p>
          </div>
          <Badge variant={STATUS_VARIANT[p.status]}>{STATUS_LABEL[p.status]}</Badge>
          <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>Editar</Button>
          {p.status === 'draft' && (
            <Button size="sm" variant="ghost" onClick={() => setStatus.mutateAsync({ id: p.id, status: 'review' }).then(() => toast.success('Enviado p/ revisão.')).catch((e) => toast.error(e.message))}>
              Revisão
            </Button>
          )}
          {p.status === 'published' ? (
            canPublish && (
              <Button size="sm" variant="outline" onClick={() => setStatus.mutateAsync({ id: p.id, status: 'draft' }).then(() => toast.success('Despublicado.')).catch((e) => toast.error(e.message))}>
                Despublicar
              </Button>
            )
          ) : (
            canPublish && (
              <Button size="sm" onClick={() => setStatus.mutateAsync({ id: p.id, status: 'published' }).then(() => toast.success('Publicado.')).catch((e) => toast.error(e.message))}>
                Publicar
              </Button>
            )
          )}
        </li>
      ))}
    </ul>
    {editing && <KarmicEditor row={editing} canPublish={canPublish} onClose={() => setEditing(null)} />}
    </>
  );
}

const KARMIC_FIELDS: { key: string; label: string; rows: number }[] = [
  { key: 'past_life_narrative', label: 'Memória simbólica', rows: 4 },
  { key: 'childhood', label: 'Na infância', rows: 3 },
  { key: 'relationships_and_career', label: 'Amor e trabalho', rows: 3 },
  { key: 'negative', label: 'Em sombra, pode…', rows: 2 },
  { key: 'positive', label: 'Em luz, tende a…', rows: 2 },
  { key: 'transmutation', label: 'Transmutação', rows: 3 },
];

function KarmicEditor({ row, canPublish, onClose }: { row: GenericRow; canPublish: boolean; onClose: () => void }) {
  const save = useSaveRow('karmic_program_content');
  const setStatus = useSetKarmicStatus();
  const body = (row.body ?? {}) as Record<string, unknown>;
  const [title, setTitle] = React.useState(row.title ?? '');
  const [fields, setFields] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(KARMIC_FIELDS.map((f) => [f.key, String(body[f.key] ?? '')])),
  );
  const [sections, setSections] = React.useState<{ heading: string; text: string }[]>(
    Array.isArray(body.sections) ? (body.sections as { heading: string; text: string }[]) : [],
  );
  const [preview, setPreview] = React.useState(false);

  const submit = async (status: EditorialStatus) => {
    try {
      const rest = Object.fromEntries(Object.entries(body).filter(([k]) => !KARMIC_FIELDS.some((f) => f.key === k) && k !== 'sections'));
      const id = await save.mutateAsync({
        id: row.id,
        code_string: row.code_string,
        scope: row.scope,
        revision: row.revision,
        locale: 'pt-BR',
        title,
        body: { ...rest, ...fields, sections: sections.filter((s) => s.text.trim()) },
      });
      if (status !== row.status) await setStatus.mutateAsync({ id, status });
      toast.success(`Programa ${STATUS_LABEL[status]} salvo.`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  const editorial = Object.fromEntries(KARMIC_FIELDS.map((f) => [f.key, fields[f.key] ?? '']));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Programa {String(row.code_string)} · rev. {String(row.revision)}</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-3">
          <Badge variant={STATUS_VARIANT[row.status]} className="self-start">{STATUS_LABEL[row.status]}</Badge>
          <button type="button" onClick={() => setPreview((v) => !v)} className="t-caption ml-auto text-gold hover:underline">
            {preview ? '← Voltar à edição' : 'Prévia como nas Memórias'}
          </button>
        </div>
        {preview ? (
          <div className="prose-reading mt-3 max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-obsidian-sunken/60 p-6 text-ivory">
            <h2 className="t-h2">{title || 'Sem título'}</h2>
            <h3 className="t-card mt-4">Memória simbólica</h3><p>{editorial.past_life_narrative}</p>
            <h3 className="t-card mt-4">Na infância</h3><p>{editorial.childhood}</p>
            <h3 className="t-card mt-4">Amor e trabalho</h3><p>{editorial.relationships_and_career}</p>
            <h3 className="t-card mt-4">Em sombra, pode…</h3><p>{editorial.negative}</p>
            <h3 className="t-card mt-4">Em luz, tende a…</h3><p>{editorial.positive}</p>
            <h3 className="t-card mt-4">Transmutação</h3><p>{editorial.transmutation}</p>
            {sections.filter((s) => s.text.trim()).map((s) => (
              <section key={s.heading}><h3 className="t-card mt-4">{s.heading}</h3><p>{s.text}</p></section>
            ))}
          </div>
        ) : (
        <div className="mt-3 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Título</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
          </label>
          {KARMIC_FIELDS.map((f) => (
            <label key={f.key} className="flex flex-col gap-1.5">
              <span className="t-caption text-lavender">{f.label}</span>
              <textarea value={fields[f.key]} rows={f.rows}
                onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
            </label>
          ))}
          <Separator />
          <p className="t-eyebrow text-gold">Expansão editorial</p>
          {sections.map((s, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <input value={s.heading}
                  onChange={(e) => setSections(sections.map((x, j) => j === i ? { ...x, heading: e.target.value } : x))}
                  className="t-caption flex-1 rounded border-0 bg-transparent px-0 py-0.5 text-gold focus-visible:outline-1 focus-visible:outline-gold" />
                <button type="button" onClick={() => setSections(sections.filter((_, j) => j !== i))}
                  className="t-caption text-lavender/60 hover:text-lavender">remover</button>
              </div>
              <textarea value={s.text} rows={4}
                onChange={(e) => setSections(sections.map((x, j) => j === i ? { ...x, text: e.target.value } : x))}
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
            </div>
          ))}
          <button type="button" onClick={() => setSections([...sections, { heading: 'Nova seção', text: '' }])}
            className="t-caption self-start text-gold hover:underline">
            + adicionar seção
          </button>
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => submit('draft')} disabled={save.isPending} variant="secondary">Salvar rascunho</Button>
            <Button onClick={() => submit('review')} disabled={save.isPending} variant="outline">Enviar p/ revisão</Button>
            {canPublish && (
              <Button onClick={() => submit('published')} disabled={save.isPending}>
                <Plus className="h-4 w-4" /> Publicar
              </Button>
            )}
          </div>
          <p className="t-caption text-lavender/70">
            {canPublish
              ? 'Publicar torna esta revisão a versão servida nas Memórias da Alma.'
              : 'Publicação requer papel de revisor, admin ou owner — envie para revisão.'}
          </p>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* -------- Grade de cobertura genérica -------- */

interface CovAxis { key: string; label: string; title?: string }

interface CoverageSpec {
  corner: string;
  filters?: { key: string; label: string }[];
  filterKey?: (r: GenericRow) => string;
  rows: CovAxis[];
  cols: CovAxis[];
  rowKey: (r: GenericRow) => string;
  colKey: (r: GenericRow) => string;
  defaults: (row: CovAxis, col: CovAxis, filter?: string) => Record<string, unknown>;
  cellText?: (rows: GenericRow[]) => string;
}

const STATUS_PRIORITY: EditorialStatus[] = ['published', 'review', 'draft', 'archived'];

function bestRow(rows: GenericRow[]): GenericRow {
  return rows.slice().sort((a, b) => STATUS_PRIORITY.indexOf(a.status) - STATUS_PRIORITY.indexOf(b.status))[0];
}

function CoverageGrid({ spec, data, filter, onFilter, onCell }: {
  spec: CoverageSpec; data: GenericRow[];
  filter?: string; onFilter?: (k: string) => void;
  onCell: (row: CovAxis, col: CovAxis, existing: GenericRow[]) => void;
}) {
  const visible = spec.filterKey ? data.filter((r) => spec.filterKey!(r) === filter) : data;
  const index = new Map<string, GenericRow[]>();
  for (const r of visible) {
    const k = `${spec.rowKey(r)}|${spec.colKey(r)}`;
    const arr = index.get(k);
    if (arr) arr.push(r); else index.set(k, [r]);
  }
  const total = spec.rows.length * spec.cols.length;
  let published = 0, inProgress = 0;
  for (const rd of spec.rows) for (const cd of spec.cols) {
    const l = index.get(`${rd.key}|${cd.key}`) ?? [];
    if (l.some((x) => x.status === 'published')) published++;
    else if (l.length) inProgress++;
  }

  return (
    <div className="flex flex-col gap-3">
      {spec.filters && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar cobertura">
          {spec.filters.map((f) => (
            <button
              key={f.key} role="tab" aria-selected={filter === f.key} onClick={() => onFilter?.(f.key)}
              className={`rounded-full border px-3 py-1 text-[0.72rem] transition-colors ${filter === f.key ? 'border-gold bg-gold/15 text-gold' : 'border-line text-lavender hover:border-line-strong'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-plum-deep/60 p-4" data-tilt={2}>
        <p className="t-ui text-ivory">Cobertura: <strong className="text-gold">{published}</strong> publicadas / {total} posições</p>
        <p className="t-caption text-lavender">{inProgress} em andamento (rascunho ou revisão) — clique numa célula para editar ou criar</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-obsidian-sunken/60 p-3">
        <table className="w-full min-w-[52rem] border-collapse" aria-label="Matriz de cobertura editorial">
          <thead>
            <tr>
              <th className="t-caption sticky left-0 bg-obsidian-sunken p-1 text-left text-lavender">{spec.corner}</th>
              {spec.cols.map((c) => (
                <th key={c.key} className="t-caption p-1 text-center font-normal text-lavender" title={c.title}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((rd) => (
              <tr key={rd.key} className="border-t border-line/50">
                <th scope="row" className="t-caption sticky left-0 bg-obsidian-sunken p-1 pr-2 text-left font-medium text-ivory" title={rd.title}>{rd.label}</th>
                {spec.cols.map((cd) => {
                  const list = index.get(`${rd.key}|${cd.key}`) ?? [];
                  const top = list.length ? bestRow(list) : undefined;
                  const st = top?.status;
                  const cls = st === 'published' ? 'bg-gold text-obsidian'
                    : st === 'review' ? 'bg-plum text-ivory border border-gold/40'
                    : st ? 'bg-plum/60 text-lavender'
                    : 'bg-transparent text-lavender/30 hover:bg-plum/40';
                  const text = spec.cellText?.(list)
                    ?? (list.length > 1 ? String(list.length) : st === 'published' ? '✓' : st === 'review' ? '…' : st ? '·' : '');
                  const label = `${rd.label} × ${cd.label}: ${top ? STATUS_LABEL[top.status] : 'pendente'}${list.length > 1 ? ` (${list.length} fichas)` : ''}`;
                  return (
                    <td key={cd.key} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => onCell(rd, cd, list)}
                        aria-label={label} title={label}
                        className={`h-6 w-full min-w-6 rounded text-[0.6rem] font-semibold transition-colors ${cls}`}
                      >
                        {text}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const ENERGY_COLS: CovAxis[] = ARCANA.map((a) => ({ key: String(a.id), label: String(a.id), title: a.name }));

const CHAKRA_LABELS: Record<string, string> = {
  coronario: 'Coronário', frontal: 'Frontal', laringeo: 'Laríngeo', cardiaco: 'Cardíaco',
  plexo: 'Plexo solar', sacral: 'Sacral', raiz: 'Raiz',
};
const CHAKRA_DIMS: [string, string][] = [['psiquico', 'psíquico'], ['energetico', 'energético'], ['emocional', 'emocional']];

const COVERAGE: Partial<Record<GenericTable, CoverageSpec>> = {
  purpose_interpretations: {
    corner: 'Propósito',
    rows: [
      { key: 'pessoal', label: 'Pessoal' }, { key: 'social', label: 'Social' }, { key: 'universal', label: 'Universal' },
    ],
    cols: ENERGY_COLS,
    rowKey: (r) => String(r.purpose_kind ?? ''),
    colKey: (r) => String(r.arcana_id ?? ''),
    defaults: (rd, cd) => ({ purpose_kind: rd.key, arcana_id: Number(cd.key) }),
  },
  chakra_interpretations: {
    corner: 'Chakra · dimensão',
    rows: Object.keys(CHAKRA_LABELS).flatMap((c) =>
      CHAKRA_DIMS.map(([dk, dl]) => ({ key: `${c}|${dk}`, label: `${CHAKRA_LABELS[c]} · ${dl}` }))),
    cols: ENERGY_COLS,
    rowKey: (r) => `${r.chakra}|${r.dimension}`,
    colKey: (r) => String(r.arcana_id ?? ''),
    defaults: (rd, cd) => {
      const [chakra, dimension] = rd.key.split('|');
      return { chakra, dimension, arcana_id: Number(cd.key) };
    },
  },
  arcana_profiles: {
    corner: 'Perfil',
    rows: [{ key: 'perfil', label: 'Perfil da energia' }],
    cols: ENERGY_COLS,
    rowKey: () => 'perfil',
    colKey: (r) => String(r.energy_id ?? ''),
    defaults: (_rd, cd) => ({ energy_id: Number(cd.key) }),
  },
  energy_manifestations: {
    corner: 'Manifestação',
    rows: [{ key: 'feminina', label: 'Feminina' }, { key: 'masculina', label: 'Masculina' }],
    cols: ENERGY_COLS,
    rowKey: (r) => String(r.manifestation ?? ''),
    colKey: (r) => String(r.energy_id ?? ''),
    defaults: (rd, cd) => ({ manifestation: rd.key, energy_id: Number(cd.key) }),
  },
  arcana_representations: {
    corner: 'Representação',
    rows: [
      { key: 'mitologia', label: 'Mitologia' }, { key: 'cosmovisao', label: 'Cosmovisão' },
      { key: 'indigena', label: 'Indígena' }, { key: 'natureza', label: 'Natureza' },
    ],
    cols: ENERGY_COLS,
    rowKey: (r) => String(r.representation ?? ''),
    colKey: (r) => String(r.arcana_id ?? ''),
    defaults: (rd, cd) => ({ representation: rd.key, arcana_id: Number(cd.key), collection_year: new Date().getFullYear() }),
  },
  cycle_interpretations: {
    corner: 'Posição',
    filters: Array.from({ length: 16 }, (_, i) => ({ key: String(i + 1), label: `${i + 1}ª` })),
    filterKey: (r) => String(r.chapter_index ?? ''),
    rows: [1, 2, 3, 4, 5].map((n) => ({ key: String(n), label: `pos. ${n}` })),
    cols: ENERGY_COLS,
    rowKey: (r) => String(r.card_index ?? ''),
    colKey: (r) => String(r.arcana_id ?? ''),
    defaults: (rd, cd, filter) => ({ chapter_index: Number(filter), card_index: Number(rd.key), arcana_id: Number(cd.key) }),
  },
  practices: {
    corner: 'Prática',
    rows: [
      { key: 'meditacao', label: 'Meditação' }, { key: 'mantra', label: 'Mantra' },
      { key: 'afirmacao', label: 'Afirmação' }, { key: 'conexao_arquetipica', label: 'Conexão arquetípica' },
      { key: 'ritual', label: 'Ritual' }, { key: 'respiracao', label: 'Respiração' },
    ],
    cols: [...ENERGY_COLS, { key: 'geral', label: '—', title: 'Sem energia vinculada' }],
    rowKey: (r) => String(r.kind ?? ''),
    colKey: (r) => (r.arcana_id ? String(r.arcana_id) : 'geral'),
    defaults: (rd, cd) => ({ kind: rd.key, ...(cd.key === 'geral' ? {} : { arcana_id: Number(cd.key) }) }),
  },
};

/* -------- Tabelas genéricas: energias, ciclos, práticas -------- */

const FIELD_DEFS: Record<GenericTable, { key: string; label: string; kind: 'number' | 'select' | 'text'; options?: string[]; required?: boolean }[]> = {
  arcana_representations: [
    { key: 'arcana_id', label: 'Energia (1–22)', kind: 'number', required: true },
    { key: 'representation', label: 'Representação', kind: 'select', options: ['mitologia', 'cosmovisao', 'indigena', 'natureza'], required: true },
    { key: 'collection_year', label: 'Ano da coleção', kind: 'number', required: true },
  ],
  arcana_profiles: [
    { key: 'energy_id', label: 'Energia (1–22)', kind: 'number', required: true },
  ],
  purpose_interpretations: [
    { key: 'purpose_kind', label: 'Tipo', kind: 'select', options: ['pessoal', 'social', 'universal'], required: true },
    { key: 'arcana_id', label: 'Energia (1–22)', kind: 'number', required: true },
  ],
  karmic_program_content: [
    { key: 'code_string', label: 'Chave J–S–D', kind: 'text', required: true },
    { key: 'scope', label: 'Escopo', kind: 'select', options: ['individual', 'joint'], required: true },
    { key: 'revision', label: 'Revisão', kind: 'number', required: true },
  ],
  chakra_interpretations: [
    { key: 'chakra', label: 'Chakra', kind: 'select', options: ['coronario', 'frontal', 'laringeo', 'cardiaco', 'plexo', 'sacral', 'raiz'], required: true },
    { key: 'dimension', label: 'Dimensão', kind: 'select', options: ['psiquico', 'energetico', 'emocional'], required: true },
    { key: 'arcana_id', label: 'Energia (1–22)', kind: 'number', required: true },
  ],
  cycle_interpretations: [
    { key: 'chapter_index', label: 'Capítulo (1–16)', kind: 'number', required: true },
    { key: 'card_index', label: 'Posição (1–5)', kind: 'number', required: true },
    { key: 'arcana_id', label: 'Energia (1–22)', kind: 'number', required: true },
  ],
  practices: [
    { key: 'kind', label: 'Tipo', kind: 'select', options: ['meditacao', 'mantra', 'afirmacao', 'conexao_arquetipica', 'ritual', 'respiracao'], required: true },
    { key: 'arcana_id', label: 'Energia (opcional)', kind: 'number' },
  ],
  energy_manifestations: [
    { key: 'energy_id', label: 'Energia (1–22)', kind: 'number', required: true },
    { key: 'manifestation', label: 'Manifestação', kind: 'select', options: ['feminina', 'masculina'], required: true },
    { key: 'caption', label: 'Legenda', kind: 'text' },
    { key: 'image_path', label: 'Caminho da imagem', kind: 'text' },
  ],
  cycle_energies: [
    { key: 'energy_id', label: 'Energia (1–22)', kind: 'number', required: true },
  ],
  mesa_protocols: [
    { key: 'chapter_index', label: 'Mesa (1–16)', kind: 'number', required: true },
  ],
  relationship_cores: [
    { key: 'position', label: 'Posição conjunta', kind: 'text', required: true },
    { key: 'arcana_id', label: 'Energia (1–22)', kind: 'number', required: true },
  ],
};

function GenericPanel({ table, canPublish, subtitle }: { table: GenericTable; canPublish: boolean; subtitle: (r: GenericRow) => string }) {
  const list = useEditorialRows(table);
  const setStatus = useSetRowStatus(table);
  const [editing, setEditing] = React.useState<GenericRow | 'new' | null>(null);
  const spec = COVERAGE[table];
  const [covFilter, setCovFilter] = React.useState<string | undefined>(undefined);
  const activeFilter = spec?.filters ? (covFilter ?? spec.filters[0].key) : undefined;

  if (list.isLoading) return <Skeleton className="h-64" />;
  if (list.isError) return <ErrorState onRetry={() => list.refetch()} />;

  const openCell = (rd: CovAxis, cd: CovAxis, existing: GenericRow[]) => {
    if (existing.length) { setEditing(bestRow(existing)); return; }
    setEditing({
      id: '', status: 'draft', title: '', body: {}, published_at: null, created_at: '',
      ...spec!.defaults(rd, cd, activeFilter),
    } as GenericRow);
  };

  return (
    <div className="flex flex-col gap-3">
      {spec && (
        <CoverageGrid spec={spec} data={list.data!} filter={activeFilter} onFilter={setCovFilter} onCell={openCell} />
      )}
      <Button className="self-start" variant="outline" size="sm" onClick={() => setEditing('new')}>
        <Plus className="h-4 w-4" /> Nova ficha
      </Button>
      {list.data!.length === 0 && (
        <p className="t-caption text-lavender">Nenhuma ficha nesta coleção — o conteúdo chegará pelo importador editorial.</p>
      )}
      {list.data!.length > 0 && (
        <p className="t-eyebrow mt-2 text-lavender">
          Fichas cadastradas
          <span className="ml-3 text-gold">
            versão correta: {list.data!.filter((r) => !!r.canon_version).length}/{list.data!.length}
          </span>
        </p>
      )}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-plum-deep/40">
        {list.data!.map((r) => (
          <li key={r.id} className="flex items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="t-ui text-ivory">{r.title || 'Sem título'}</p>
              <p className="t-caption text-lavender">{subtitle(r)}</p>
            </div>
            {typeof r.canon_version === 'string' && r.canon_version
              ? <Badge variant="gold">{r.canon_version}</Badge>
              : <Badge variant="muted">legado</Badge>}
            <Badge variant={STATUS_VARIANT[r.status]}>{STATUS_LABEL[r.status]}</Badge>
            <Button size="sm" variant="ghost" onClick={() => setEditing(r)}>Editar</Button>
            {r.status === 'draft' && (
              <Button size="sm" variant="ghost" onClick={() => setStatus.mutateAsync({ id: r.id, status: 'review' }).then(() => toast.success('Enviado p/ revisão.')).catch((e) => toast.error(e.message))}>
                Revisão
              </Button>
            )}
            {r.status === 'published' ? (
              canPublish && (
                <Button size="sm" variant="outline" onClick={() => setStatus.mutateAsync({ id: r.id, status: 'draft' }).then(() => toast.success('Despublicado.')).catch((e) => toast.error(e.message))}>
                  Despublicar
                </Button>
              )
            ) : (
              canPublish && (
                <Button size="sm" onClick={() => setStatus.mutateAsync({ id: r.id, status: 'published' }).then(() => toast.success('Publicado.')).catch((e) => toast.error(e.message))}>
                  Publicar
                </Button>
              )
            )}
          </li>
        ))}
      </ul>
      {editing && (SECTIONS_BODY_TABLES.includes(table)
        ? <SectionsEditor table={table} row={editing === 'new' ? null : editing} canPublish={canPublish} onClose={() => setEditing(null)} />
        : <GenericEditor table={table} row={editing === 'new' ? null : editing} canPublish={canPublish} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

const SECTIONS_BODY_TABLES: GenericTable[] = ['arcana_profiles', 'purpose_interpretations', 'chakra_interpretations', 'cycle_energies', 'mesa_protocols', 'relationship_cores'];

function SectionsEditor({ table, row, canPublish, onClose }: { table: GenericTable; row: GenericRow | null; canPublish: boolean; onClose: () => void }) {
  const save = useSaveRow(table);
  const setStatus = useSetRowStatus(table);
  const body = (row?.body ?? {}) as Record<string, unknown>;
  const [title, setTitle] = React.useState(row?.title ?? '');
  const [fields, setFields] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(FIELD_DEFS[table].map((f) => [f.key, String(row?.[f.key] ?? '')])),
  );
  const [sections, setSections] = React.useState<{ heading: string; text: string }[]>(
    Array.isArray(body.sections) ? (body.sections as { heading: string; text: string }[]) : [],
  );
  const [preview, setPreview] = React.useState(false);

  const submit = async (status: EditorialStatus) => {
    const rest = Object.fromEntries(Object.entries(body).filter(([k]) => k !== 'sections'));
    const payload: Record<string, unknown> = { title, locale: 'pt-BR', body: { ...rest, sections: sections.filter((s) => s.text.trim()) } };
    for (const f of FIELD_DEFS[table]) {
      const v = fields[f.key]?.trim();
      if (!v) {
        if (f.required) { toast.error(`Campo obrigatório: ${f.label}`); return; }
        continue;
      }
      payload[f.key] = f.kind === 'number' ? Number(v) : v;
    }
    try {
      const id = await save.mutateAsync({ id: row?.id, ...payload });
      if (status !== (row?.status ?? 'draft')) await setStatus.mutateAsync({ id, status });
      toast.success(`Ficha ${STATUS_LABEL[status]} salva.`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{row?.id ? 'Editar ficha' : 'Nova ficha'}</DialogTitle></DialogHeader>
        <div className="flex items-center gap-3">
          {row?.id && <Badge variant={STATUS_VARIANT[row.status]} className="self-start">{STATUS_LABEL[row.status]}</Badge>}
          <button type="button" onClick={() => setPreview((v) => !v)} className="t-caption ml-auto text-gold hover:underline">
            {preview ? '← Voltar à edição' : 'Prévia como na leitura'}
          </button>
        </div>
        {preview ? (
          <div className="prose-reading mt-3 max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-obsidian-sunken/60 p-6 text-ivory">
            <h2 className="t-h2">{title || 'Sem título'}</h2>
            {sections.filter((s) => s.text.trim()).map((s) => (
              <section key={s.heading}><h3 className="t-card mt-4">{s.heading}</h3><p>{s.text}</p></section>
            ))}
            {!sections.some((s) => s.text.trim()) && <p className="t-caption text-lavender/60">Seções vazias — nada a pré-visualizar.</p>}
          </div>
        ) : (
        <div className="mt-3 flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {FIELD_DEFS[table].map((f) => (
              <label key={f.key} className="flex flex-col gap-1.5">
                <span className="t-caption text-lavender">{f.label}</span>
                {f.kind === 'select' ? (
                  <select value={fields[f.key]} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold">
                    <option value="">—</option>
                    {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : f.kind === 'text' ? (
                  <input value={fields[f.key]} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
                ) : (
                  <input type="number" value={fields[f.key]} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
                )}
              </label>
            ))}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Título</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
          </label>
          {sections.map((s, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <input value={s.heading}
                  onChange={(e) => setSections(sections.map((x, j) => j === i ? { ...x, heading: e.target.value } : x))}
                  className="t-caption flex-1 rounded border-0 bg-transparent px-0 py-0.5 text-gold focus-visible:outline-1 focus-visible:outline-gold" />
                <button type="button" onClick={() => setSections(sections.filter((_, j) => j !== i))}
                  className="t-caption text-lavender/60 hover:text-lavender">remover</button>
              </div>
              <textarea value={s.text} rows={4}
                onChange={(e) => setSections(sections.map((x, j) => j === i ? { ...x, text: e.target.value } : x))}
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
            </div>
          ))}
          <button type="button" onClick={() => setSections([...sections, { heading: 'Nova seção', text: '' }])}
            className="t-caption self-start text-gold hover:underline">
            + adicionar seção
          </button>
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => submit('draft')} disabled={save.isPending} variant="secondary">Salvar rascunho</Button>
            <Button onClick={() => submit('review')} disabled={save.isPending} variant="outline">Enviar p/ revisão</Button>
            {canPublish && (
              <Button onClick={() => submit('published')} disabled={save.isPending}>
                <Plus className="h-4 w-4" /> Publicar
              </Button>
            )}
          </div>
          <p className="t-caption text-lavender/70">
            {canPublish
              ? 'Publicar torna a ficha visível na leitura para todos.'
              : 'Publicação requer papel de revisor, admin ou owner — envie para revisão.'}
          </p>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function GenericEditor({ table, row, canPublish, onClose }: { table: GenericTable; row: GenericRow | null; canPublish: boolean; onClose: () => void }) {
  const save = useSaveRow(table);
  const setStatus = useSetRowStatus(table);
  const [title, setTitle] = React.useState(row?.title ?? '');
  const [bodyText, setBodyText] = React.useState(() => JSON.stringify(row?.body ?? { text: '' }, null, 2));
  const [fields, setFields] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(FIELD_DEFS[table].map((f) => [f.key, String(row?.[f.key] ?? '')])),
  );

  const submit = async (status: EditorialStatus) => {
    let body: Record<string, unknown>;
    try { body = JSON.parse(bodyText); } catch { toast.error('JSON do corpo inválido.'); return; }
    const payload: Record<string, unknown> = { title, body, locale: 'pt-BR' };
    for (const f of FIELD_DEFS[table]) {
      const v = fields[f.key]?.trim();
      if (!v) {
        if (f.required) { toast.error(`Campo obrigatório: ${f.label}`); return; }
        continue;
      }
      payload[f.key] = f.kind === 'number' ? Number(v) : v;
    }
    try {
      const id = await save.mutateAsync({ id: row?.id, ...payload });
      if (status !== (row?.status ?? 'draft')) await setStatus.mutateAsync({ id, status });
      toast.success(`Ficha ${STATUS_LABEL[status]} salva.`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{row?.id ? 'Editar ficha' : 'Nova ficha'}</DialogTitle></DialogHeader>
        {row?.id && <Badge variant={STATUS_VARIANT[row.status]} className="self-start">{STATUS_LABEL[row.status]}</Badge>}
        <div className="mt-3 flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {FIELD_DEFS[table].map((f) => (
              <label key={f.key} className="flex flex-col gap-1.5">
                <span className="t-caption text-lavender">{f.label}</span>
                {f.kind === 'select' ? (
                  <select value={fields[f.key]} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold">
                    <option value="">—</option>
                    {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : f.kind === 'text' ? (
                  <input value={fields[f.key]} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
                ) : (
                  <input type="number" value={fields[f.key]} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
                )}
              </label>
            ))}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Título</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Corpo (JSON — ex.: {"{\"text\": \"…\"}"} ou {"{\"sections\": [...]}"})</span>
            <textarea value={bodyText} onChange={(e) => setBodyText(e.target.value)} rows={8}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 font-mono text-[0.8rem] text-ivory focus-visible:outline-2 focus-visible:outline-gold" />
          </label>
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => submit('draft')} disabled={save.isPending} variant="secondary">Salvar rascunho</Button>
            <Button onClick={() => submit('review')} disabled={save.isPending} variant="outline">Enviar p/ revisão</Button>
            {canPublish && (
              <Button onClick={() => submit('published')} disabled={save.isPending}>
                <Plus className="h-4 w-4" /> Publicar
              </Button>
            )}
          </div>
          {!canPublish && <p className="t-caption text-lavender/70">Publicação requer papel de revisor, admin ou owner.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
