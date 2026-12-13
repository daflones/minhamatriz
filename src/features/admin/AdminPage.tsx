import * as React from 'react';
import { Plus } from 'lucide-react';
import { HOUSE_DEFINITIONS, ARCANA, houseByCode, arcanaRoman, type HouseCode } from '@domain/index';
import { useAuth } from '@/features/auth/auth-context';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  useMyRole, useHouseFichas, useSaveFicha, useSetFichaStatus,
  useKarmicContent, useSetKarmicStatus,
  type HouseFicha, type EditorialStatus,
} from './editorial-service';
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

/** CMS editorial — grade de cobertura casa×arcano + editor de fichas. */
export function AdminPage() {
  const { user, loading } = useAuth();
  const role = useMyRole();
  const [tab, setTab] = React.useState<'coverage' | 'karmic'>('coverage');

  if (!isSupabaseConfigured) {
    return <Notice title="Painel editorial" text="Backend não configurado — defina as variáveis do Supabase para usar o CMS." />;
  }
  if (loading || role.isLoading) return <div className="space-y-3">{[0,1,2].map(i=><Skeleton key={i} className="h-16" />)}</div>;
  if (!user) {
    return <Notice title="Painel editorial" text="Entre com uma conta de editor para acessar." />;
  }
  if (role.data !== 'editor' && role.data !== 'admin') {
    return <Notice title="Acesso restrito" text="Sua conta não tem papel editorial. Peça a promoção a um administrador." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="t-eyebrow text-gold">Administração · papel {role.data}</p>
          <h1 className="t-h1 mt-2 text-ivory">Biblioteca editorial</h1>
        </div>
        <div className="flex gap-2" role="tablist" aria-label="Seções do CMS">
          {([['coverage', 'Fichas casa × arcano'], ['karmic', 'Programas kármicos']] as const).map(([k, l]) => (
            <button
              key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`rounded-full border px-4 py-1.5 text-[0.78rem] transition-colors ${tab === k ? 'border-gold bg-gold/15 text-gold' : 'border-line text-lavender hover:border-line-strong'}`}
            >{l}</button>
          ))}
        </div>
      </header>
      {tab === 'coverage' ? <CoveragePanel /> : <KarmicPanel />}
    </div>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-plum-deep/60 p-8 text-center">
      <h1 className="t-h2 text-ivory">{title}</h1>
      <p className="t-body mt-3 text-lavender">{text}</p>
    </div>
  );
}

/* -------- Grade de cobertura 32×22 -------- */

function CoveragePanel() {
  const fichas = useHouseFichas();
  const [editing, setEditing] = React.useState<{ house: HouseCode; arcana: number; ficha?: HouseFicha } | null>(null);

  if (fichas.isLoading) return <Skeleton className="h-64" />;
  if (fichas.isError) return <ErrorState onRetry={() => fichas.refetch()} />;

  const byKey = new Map(fichas.data!.map((f) => [`${f.house_code}|${f.arcana_id}`, f]));
  const published = fichas.data!.filter((f) => f.status === 'published').length;
  const total = HOUSE_DEFINITIONS.length * ARCANA.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-plum-deep/60 p-4">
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
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

/* -------- Editor de ficha -------- */

function FichaEditor({ house, arcana, ficha, onClose }: {
  house: HouseCode; arcana: number; ficha?: HouseFicha; onClose: () => void;
}) {
  const save = useSaveFicha();
  const setStatus = useSetFichaStatus();
  const [title, setTitle] = React.useState(ficha?.title ?? `${houseByCode(house).label} × ${arcanaRoman(arcana)}`);
  const [summary, setSummary] = React.useState(ficha?.summary ?? '');
  const [sections, setSections] = React.useState(
    ficha?.body?.sections ?? [
      { heading: 'Significado central', text: '' },
      { heading: 'Em positivo', text: '' },
      { heading: 'Em negativo', text: '' },
      { heading: 'Aprendizado e transmutação', text: '' },
    ],
  );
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
        {ficha && <Badge variant={STATUS_VARIANT[ficha.status]} className="self-start">{STATUS_LABEL[ficha.status]} · rev {ficha.revision}</Badge>}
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
            <Button onClick={() => submit('published')} disabled={save.isPending}>
              <Plus className="h-4 w-4" /> Publicar
            </Button>
          </div>
          <p className="t-caption text-lavender/70">Publicar torna a ficha visível na leitura de casas para todos.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* -------- Programas kármicos -------- */

function KarmicPanel() {
  const list = useKarmicContent();
  const setStatus = useSetKarmicStatus();

  if (list.isLoading) return <Skeleton className="h-64" />;
  if (list.isError) return <ErrorState onRetry={() => list.refetch()} />;

  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-plum-deep/40">
      {list.data!.map((p) => (
        <li key={p.id} className="flex items-center gap-4 p-4">
          <span className="t-matrix-number w-20 text-gold">{p.code_string}</span>
          <div className="min-w-0 flex-1">
            <p className="t-ui text-ivory">{p.title}</p>
            <p className="t-caption text-lavender">{p.scope === 'joint' ? 'Conjunta' : 'Individual'}</p>
          </div>
          <Badge variant={STATUS_VARIANT[p.status]}>{STATUS_LABEL[p.status]}</Badge>
          {p.status === 'published' ? (
            <Button size="sm" variant="outline" onClick={() => setStatus.mutateAsync({ id: p.id, status: 'draft' }).then(() => toast.success('Despublicado.'))}>
              Despublicar
            </Button>
          ) : (
            <Button size="sm" onClick={() => setStatus.mutateAsync({ id: p.id, status: 'published' }).then(() => toast.success('Publicado.'))}>
              Publicar
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
