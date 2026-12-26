import * as React from 'react';
import {
  HOUSE_DEFINITIONS, ARCANA, CHAKRA_ROWS,
  INDIVIDUAL_KARMIC_PROGRAMS, JOINT_KARMIC_PROGRAMS,
  arcanaRoman,
} from '@domain/index';
import { useEditorialCoverage, type CoverageRow } from './editorial-service';
import { Skeleton, ErrorState } from '@/components/ui/feedback';

/**
 * Quadro de cobertura editorial — para cada posição esperada de cada coleção:
 *   canon   → substituída (published com canon_version)
 *   legacy  → não refeita (published sem canon_version)
 *   pending → existe, mas não publicada (draft/review)
 *   empty   → vazia (nenhuma linha)
 */

type SlotState = 'canon' | 'legacy' | 'pending' | 'empty';
type Counts = Record<SlotState, number>;

const EMPTY_COUNTS: Counts = { canon: 0, legacy: 0, pending: 0, empty: 0 };

const STATE_LABEL: Record<SlotState, string> = {
  canon: 'substituída',
  legacy: 'não refeita',
  pending: 'em andamento',
  empty: 'vazia',
};

function bump(c: Counts, s: SlotState) { c[s] += 1; }

/** Escolhe a linha que representa a posição: published de maior revision
 *  (ou maior collection_year nas representações); senão, qualquer não-arquivada. */
function bestRow(rows: CoverageRow[]): CoverageRow | null {
  const live = rows.filter((r) => r.status !== 'archived');
  if (!live.length) return null;
  const pub = live.filter((r) => r.status === 'published');
  const pool = pub.length ? pub : live;
  return pool.reduce((a, b) => {
    const av = (a.collection_year ?? 0) * 1000 + (a.revision ?? 0);
    const bv = (b.collection_year ?? 0) * 1000 + (b.revision ?? 0);
    return bv > av ? b : a;
  });
}

function stateOf(best: CoverageRow | null): SlotState {
  if (!best) return 'empty';
  if (best.status !== 'published') return 'pending';
  return best.canon_version ? 'canon' : 'legacy';
}

function cellClass(s: SlotState): string {
  switch (s) {
    case 'canon': return 'bg-gold text-obsidian';
    case 'legacy': return 'bg-plum text-lavender border border-lavender/30';
    case 'pending': return 'bg-plum/50 text-lavender/60 border border-dashed border-lavender/30';
    default: return 'bg-transparent text-lavender/20';
  }
}

function cellGlyph(s: SlotState): string {
  switch (s) {
    case 'canon': return '✓';
    case 'legacy': return '≈';
    case 'pending': return '…';
    default: return '';
  }
}

/* ------------------------- grades ------------------------- */

function ArcanaMatrix({
  rows, getState, caption,
}: {
  rows: { key: string; label: string; hint?: string }[];
  getState: (rowKey: string, arcana: number) => SlotState;
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-obsidian-sunken/60 p-2">
      {caption && <p className="t-caption px-2 pb-2 text-lavender/70">{caption}</p>}
      <table className="w-full border-collapse" aria-label={caption ?? 'grade de cobertura'}>
        <thead>
          <tr>
            <th className="t-caption sticky left-0 bg-obsidian-sunken p-1 text-left text-lavender">Posição</th>
            {ARCANA.map((a) => (
              <th key={a.id} className="t-caption p-0.5 text-center font-normal text-lavender/60" title={a.name}>{a.id}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-line/40">
              <th scope="row" className="t-caption sticky left-0 bg-obsidian-sunken py-0.5 pl-1 pr-2 text-left font-medium text-ivory" title={r.hint}>{r.label}</th>
              {ARCANA.map((a) => {
                const s = getState(r.key, a.id);
                return (
                  <td key={a.id} className="p-0.5">
                    <div
                      title={`${r.label} × ${arcanaRoman(a.id)}: ${STATE_LABEL[s]}`}
                      className={`flex h-6 w-full min-w-6 items-center justify-center rounded text-[0.6rem] font-semibold ${cellClass(s)}`}
                    >{cellGlyph(s)}</div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StateList({
  rows, stateOfKey,
}: {
  rows: { key: string; label: string; hint?: string }[];
  stateOfKey: (key: string) => SlotState;
}) {
  return (
    <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
      {rows.map((r) => {
        const s = stateOfKey(r.key);
        return (
          <li
            key={r.key}
            title={`${r.label}: ${STATE_LABEL[s]}`}
            className={`flex items-center gap-2 rounded-lg border border-line/60 bg-plum-deep/40 px-2.5 py-1.5 ${s === 'empty' ? 'opacity-45' : ''}`}
          >
            <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[0.6rem] font-bold ${cellClass(s)}`}>{cellGlyph(s)}</span>
            <span className="t-caption truncate text-ivory/90">{r.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

function CollectionSection({
  title, counts, children, defaultOpen = false,
}: {
  title: string; counts: Counts; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const total = counts.canon + counts.legacy + counts.pending + counts.empty;
  return (
    <section className="rounded-2xl border border-line bg-plum-deep/40">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="t-ui text-ivory">{title}</span>
        <span className="t-caption text-lavender/60">{total} posições</span>
        <span className="ml-auto flex flex-wrap gap-2 text-[0.68rem]">
          <StateBadge state="canon" n={counts.canon} />
          <StateBadge state="legacy" n={counts.legacy} />
          <StateBadge state="pending" n={counts.pending} />
          <StateBadge state="empty" n={counts.empty} />
        </span>
        <span className="t-caption text-gold">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="border-t border-line/50 p-3">{children}</div>}
    </section>
  );
}

function StateBadge({ state, n }: { state: SlotState; n: number }) {
  if (!n) return null;
  return (
    <span className={`rounded-full px-2 py-0.5 font-medium ${cellClass(state)}`}>
      {n} {STATE_LABEL[state]}
    </span>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-plum-deep/60 px-4 py-2.5">
      <span className="t-caption text-lavender/70">Legenda:</span>
      {(['canon', 'legacy', 'pending', 'empty'] as const).map((s) => (
        <span key={s} className="flex items-center gap-1.5 text-[0.7rem] text-lavender">
          <span className={`flex h-4 w-4 items-center justify-center rounded text-[0.6rem] font-bold ${cellClass(s)}`}>{cellGlyph(s)}</span>
          {STATE_LABEL[s]}
        </span>
      ))}
    </div>
  );
}

/* ------------------------- quadro ------------------------- */

const RELATIONSHIP_POSITIONS = ['A', 'B', 'D', 'E', 'J', 'K', 'M', 'R', 'S', 'W', 'Y', 'AMOR', 'DINHEIRO'] as const;
const PURPOSE_KINDS = [
  { key: 'pessoal', label: 'Pessoal' },
  { key: 'social', label: 'Social' },
  { key: 'universal', label: 'Universal' },
] as const;
const REPRESENTATIONS = [
  { key: 'mitologia', label: 'Mitologia' },
  { key: 'cosmovisao', label: 'Cosmovisão' },
  { key: 'natureza', label: 'Forças da natureza' },
  { key: 'indigena', label: 'Indígena' },
] as const;
const DIMENSIONS = [
  { key: 'psiquico', label: 'Psíquico' },
  { key: 'energetico', label: 'Energético' },
  { key: 'emocional', label: 'Emocional' },
] as const;

export function CoverageBoard() {
  const cov = useEditorialCoverage();

  const data = React.useMemo(() => {
    const d = cov.data ?? {};
    const byTable = (t: string) => d[t] ?? [];

    // índice por chave natural → linhas
    const idx = <K extends string>(rows: CoverageRow[], keyOf: (r: CoverageRow) => K) => {
      const m = new Map<K, CoverageRow[]>();
      for (const r of rows) {
        const k = keyOf(r);
        const arr = m.get(k) ?? [];
        arr.push(r);
        m.set(k, arr);
      }
      return m;
    };

    const houses = idx(byTable('house_interpretations'), (r) => `${r.house_code}|${r.arcana_id}`);
    const profiles = idx(byTable('arcana_profiles'), (r) => `${r.energy_id}`);
    const reps = idx(byTable('arcana_representations'), (r) => `${r.arcana_id}|${r.representation}`);
    const chakras = idx(byTable('chakra_interpretations'), (r) => `${r.chakra}|${r.dimension}|${r.arcana_id}`);
    const purposes = idx(byTable('purpose_interpretations'), (r) => `${r.purpose_kind}|${r.arcana_id}`);
    const cycleEnergies = idx(byTable('cycle_energies'), (r) => `${r.energy_id}`);
    const mesas = idx(byTable('mesa_protocols'), (r) => `${r.chapter_index}`);
    const cycleInterps = idx(byTable('cycle_interpretations'), (r) => `${r.chapter_index}|${r.card_index}|${r.arcana_id}`);
    const karmic = idx(byTable('karmic_program_content'), (r) => `${r.code_string}|${r.scope}`);
    const nucleos = idx(byTable('relationship_cores'), (r) => `${r.position}|${r.arcana_id}`);
    const practices = byTable('practices');

    /* ---- contagens por coleção ---- */
    const count = (slots: number, get: (i: number) => SlotState): Counts => {
      const c = { ...EMPTY_COUNTS };
      for (let i = 0; i < slots; i++) bump(c, get(i));
      return c;
    };

    const houseRows = HOUSE_DEFINITIONS.map((h) => ({ key: h.code, label: h.code, hint: h.label }));
    const houseState = (code: string, arc: number) => stateOf(bestRow(houses.get(`${code}|${arc}`) ?? []));
    const housesCounts = count(houseRows.length * ARCANA.length, (i) => {
      const r = houseRows[Math.floor(i / ARCANA.length)];
      const a = ARCANA[i % ARCANA.length];
      return houseState(r.key, a.id);
    });

    const repRows = REPRESENTATIONS.map((r) => ({ key: r.key, label: r.label }));
    const repState = (rep: string, arc: number) => stateOf(bestRow(reps.get(`${arc}|${rep}`) ?? []));
    const repsCounts = count(repRows.length * ARCANA.length, (i) => {
      const r = repRows[Math.floor(i / ARCANA.length)];
      const a = ARCANA[i % ARCANA.length];
      return repState(r.key, a.id);
    });

    const chakraRows = CHAKRA_ROWS.flatMap((c) =>
      DIMENSIONS.map((dim) => ({ key: `${c.name}|${dim.key}`, label: `${c.label} · ${dim.label}` })),
    );
    const chakraState = (key: string, arc: number) => {
      const [chakra, dim] = key.split('|');
      return stateOf(bestRow(chakras.get(`${chakra}|${dim}|${arc}`) ?? []));
    };
    const chakraCounts = count(chakraRows.length * ARCANA.length, (i) => {
      const r = chakraRows[Math.floor(i / ARCANA.length)];
      const a = ARCANA[i % ARCANA.length];
      return chakraState(r.key, a.id);
    });

    const purposeRows = PURPOSE_KINDS.map((p) => ({ key: p.key, label: p.label }));
    const purposeState = (kind: string, arc: number) => stateOf(bestRow(purposes.get(`${kind}|${arc}`) ?? []));
    const purposeCounts = count(purposeRows.length * ARCANA.length, (i) => {
      const r = purposeRows[Math.floor(i / ARCANA.length)];
      const a = ARCANA[i % ARCANA.length];
      return purposeState(r.key, a.id);
    });

    const nucRows = RELATIONSHIP_POSITIONS.map((p) => ({ key: p, label: p }));
    const nucState = (pos: string, arc: number) => stateOf(bestRow(nucleos.get(`${pos}|${arc}`) ?? []));
    const nucCounts = count(nucRows.length * ARCANA.length, (i) => {
      const r = nucRows[Math.floor(i / ARCANA.length)];
      const a = ARCANA[i % ARCANA.length];
      return nucState(r.key, a.id);
    });

    // listas por energia / capítulo / programa
    const profileStateFn = (key: string) => stateOf(bestRow(profiles.get(key) ?? []));
    const profileRows = ARCANA.map((a) => ({ key: `${a.id}`, label: arcanaRoman(a.id), hint: a.name }));
    const profileCounts = count(profileRows.length, (i) => profileStateFn(`${ARCANA[i].id}`));

    const cycleEnergyStateFn = (id: number) => stateOf(bestRow(cycleEnergies.get(`${id}`) ?? []));
    const cycleEnergyCounts = count(ARCANA.length, (i) => cycleEnergyStateFn(ARCANA[i].id));

    const mesaStateFn = (key: string) => stateOf(bestRow(mesas.get(key) ?? []));
    const mesaRows = Array.from({ length: 16 }, (_, i) => ({ key: `${i + 1}`, label: `Mesa ${i + 1}` }));
    const mesaCounts = count(16, (i) => mesaStateFn(`${i + 1}`));

    // ciclos: agrega 16 mesas × 5 cartas × 22 energias por capítulo
    const cycleChapters = Array.from({ length: 16 }, (_, ch) => {
      const c: Counts = { ...EMPTY_COUNTS };
      for (let card = 1; card <= 5; card++) {
        for (const a of ARCANA) {
          bump(c, stateOf(bestRow(cycleInterps.get(`${ch + 1}|${card}|${a.id}`) ?? [])));
        }
      }
      return { chapter: ch + 1, counts: c };
    });
    const cycleTotals = cycleChapters.reduce<Counts>((acc, ch) => {
      for (const s of Object.keys(acc) as SlotState[]) acc[s] += ch.counts[s];
      return acc;
    }, { ...EMPTY_COUNTS });

    const karmicIndividual = INDIVIDUAL_KARMIC_PROGRAMS.map((p) => ({ key: `${p.codeString}|individual`, label: p.codeString, hint: p.title }));
    const karmicJoint = JOINT_KARMIC_PROGRAMS.filter((p) => p.scope === 'joint').map((p) => ({ key: `${p.codeString}|joint`, label: p.codeString, hint: p.title || 'conjunto' }));
    const karmicStateFn = (key: string) => stateOf(bestRow(karmic.get(key) ?? []));
    const karmicIndCounts = count(karmicIndividual.length, (i) => karmicStateFn(karmicIndividual[i].key));
    const karmicJointCounts = count(karmicJoint.length, (i) => karmicStateFn(karmicJoint[i].key));

    const practiceCounts = practices.reduce<Counts>((acc, r) => {
      bump(acc, r.status === 'published' ? (r.canon_version ? 'canon' : 'legacy') : 'pending');
      return acc;
    }, { ...EMPTY_COUNTS });
    const practiceTotal = practices.length;

    const grand = [housesCounts, repsCounts, chakraCounts, purposeCounts, nucCounts, profileCounts, cycleEnergyCounts, mesaCounts, cycleTotals, karmicIndCounts, karmicJointCounts]
      .reduce<Counts>((acc, c) => {
        for (const s of Object.keys(acc) as SlotState[]) acc[s] += c[s];
        return acc;
      }, { ...EMPTY_COUNTS });

    return {
      houseRows, houseState, housesCounts,
      repRows, repState, repsCounts,
      chakraRows, chakraState, chakraCounts,
      purposeRows, purposeState, purposeCounts,
      nucRows, nucState, nucCounts,
      profileRows, profileStateFn, profileCounts,
      cycleEnergyStateFn, cycleEnergyCounts,
      mesaRows, mesaStateFn, mesaCounts,
      cycleChapters, cycleTotals,
      karmicIndividual, karmicJoint, karmicStateFn, karmicIndCounts, karmicJointCounts,
      practiceCounts, practiceTotal,
      grand,
    };
  }, [cov.data]);

  if (cov.isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>;
  if (cov.isError) return <ErrorState onRetry={() => cov.refetch()} />;
  if (!data) return null;

  const g = data.grand;
  const grandTotal = g.canon + g.legacy + g.pending + g.empty;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-plum-deep/60 px-4 py-3" data-tilt={2}>
        <p className="t-ui text-ivory">Posições editoriais: <strong className="text-gold">{grandTotal}</strong></p>
        <StateBadge state="canon" n={g.canon} />
        <StateBadge state="legacy" n={g.legacy} />
        <StateBadge state="pending" n={g.pending} />
        <StateBadge state="empty" n={g.empty} />
      </div>
      <Legend />

      <CollectionSection title="Fichas casa × energia" counts={data.housesCounts} defaultOpen>
        <ArcanaMatrix rows={data.houseRows} getState={data.houseState} caption="Linhas = casas · colunas = energias I–XXII" />
      </CollectionSection>

      <CollectionSection title="Conexão Arquetípica — perfis das energias" counts={data.profileCounts}>
        <StateList rows={data.profileRows} stateOfKey={data.profileStateFn} />
      </CollectionSection>

      <CollectionSection title="Representações arquetípicas (mitologia, cosmovisão, natureza)" counts={data.repsCounts}>
        <ArcanaMatrix rows={data.repRows} getState={data.repState} />
      </CollectionSection>

      <CollectionSection title="Chakras (7 × 3 dimensões × 22 energias)" counts={data.chakraCounts}>
        <ArcanaMatrix rows={data.chakraRows} getState={data.chakraState} />
      </CollectionSection>

      <CollectionSection title="Propósitos (Oráculo)" counts={data.purposeCounts}>
        <ArcanaMatrix rows={data.purposeRows} getState={data.purposeState} />
      </CollectionSection>

      <CollectionSection title="Nossa Conexão — núcleos relacionais" counts={data.nucCounts}>
        <ArcanaMatrix rows={data.nucRows} getState={data.nucState} caption="Posições da matriz conjunta × energias" />
      </CollectionSection>

      <CollectionSection title="Ciclos — energia por capítulo" counts={data.cycleEnergyCounts}>
        <StateList
          rows={ARCANA.map((a) => ({ key: `${a.id}`, label: arcanaRoman(a.id), hint: a.name }))}
          stateOfKey={(k) => data.cycleEnergyStateFn(Number(k))}
        />
      </CollectionSection>

      <CollectionSection title="Mesas da Roda da Vida" counts={data.mesaCounts}>
        <StateList rows={data.mesaRows} stateOfKey={data.mesaStateFn} />
      </CollectionSection>

      <CollectionSection title={`Ciclos — fichas das mesas (${data.cycleTotals.canon + data.cycleTotals.legacy + data.cycleTotals.pending + data.cycleTotals.empty} posições)`} counts={data.cycleTotals}>
        <div className="flex flex-col gap-1.5">
          {data.cycleChapters.map((ch) => (
            <div key={ch.chapter} className="flex items-center gap-3 rounded-lg border border-line/50 bg-obsidian-sunken/40 px-3 py-1.5">
              <span className="t-caption w-16 text-ivory">Cap. {ch.chapter}</span>
              <span className="flex flex-1 gap-1">
                {(['canon', 'legacy', 'pending', 'empty'] as const).map((s) =>
                  ch.counts[s] ? (
                    <span key={s} className={`rounded px-1.5 py-0.5 text-[0.62rem] font-semibold ${cellClass(s)}`} title={STATE_LABEL[s]}>
                      {ch.counts[s]}
                    </span>
                  ) : null,
                )}
              </span>
            </div>
          ))}
        </div>
      </CollectionSection>

      <CollectionSection title="Programas kármicos individuais" counts={data.karmicIndCounts}>
        <StateList rows={data.karmicIndividual} stateOfKey={data.karmicStateFn} />
      </CollectionSection>

      <CollectionSection title="Programas kármicos conjuntos" counts={data.karmicJointCounts}>
        <StateList rows={data.karmicJoint} stateOfKey={data.karmicStateFn} />
      </CollectionSection>

      <CollectionSection title={`Práticas do Templo Interior (${data.practiceTotal} cadastradas)`} counts={data.practiceCounts}>
        <p className="t-caption text-lavender/70">
          Sem universo fixo de posições — cada linha é um item publicado ou em andamento.
          {data.practiceCounts.empty === 0 && data.practiceTotal === 0 && ' Nenhuma prática cadastrada ainda.'}
        </p>
      </CollectionSection>
    </div>
  );
}
