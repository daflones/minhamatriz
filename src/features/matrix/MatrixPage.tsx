import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  houseByCode,
  arcanaById,
  arcanaRoman,
  CHAKRA_ROWS,
  PURPOSE_PHASES,
  CHANNELS,
  type HouseCode,
  type KarmicKey,
} from '@domain/index';
import { useMatrix } from './matrix-context';
import {
  useChakraInterpretation, usePurposeInterpretation,
  type ChakraDimension, type ChakraKey, type PurposeKind,
} from '@/features/reading/content-service';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MatrixDiagram, MatrixHouseList } from '@/components/domain/MatrixDiagram';
import { HouseDetailPanel } from './HouseDetailPanel';
import { SectionBody } from './HouseReadingPage';
import { Gate } from '@/features/commerce/Gate';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { CentelhaLoading } from '@/components/ui/feedback';
import { EmptyState, Badge } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import { Grid3x3, ArrowRight } from 'lucide-react';
import { formatDateBR } from '@/lib/utils';

/**
 * Minha Matriz — leitura tradicional (sem IA): mapa SVG, painel de detalhe,
 * canais, propósitos, chakras e ciclos.
 */
export function MatrixPage() {
  const { result, birthDateIso, hydrating } = useMatrix();
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = React.useState<HouseCode | null>('E');
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const navigate = useNavigate();

  if (!result) {
    if (hydrating) return <CentelhaLoading />;
    return (
      <EmptyState
        icon={<Grid3x3 className="h-8 w-8" />}
        title="Sua matriz ainda não foi calculada"
        description="Informe sua data de nascimento para revelar as 32 posições, propósitos, chakras e a roda da vida."
        action={<Button asChild><Link to="/calcular">Calcular agora</Link></Button>}
      />
    );
  }

  const view = params.get('view') ?? 'overview';
  const setView = (v: string) => setParams(v === 'overview' ? {} : { view: v }, { replace: true });

  const onSelectHouse = (code: HouseCode) => {
    setSelected(code);
    if (window.innerWidth < 1024) setSheetOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="mm-editorial-header flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="t-eyebrow text-gold">Sua leitura · 22 energias</p>
          <h1 className="t-h1 mt-2 text-ivory">Sua Matriz do Destino</h1>
          {birthDateIso && (
            <p className="t-caption mt-2 text-lavender">Nascimento: {formatDateBR(birthDateIso)}</p>
          )}
        </div>
        <Button variant="outline" onClick={() => navigate('/calcular')}>Recalcular</Button>
      </header>

      <Tabs value={view} onValueChange={setView}>
        <TabsList className="mm-editorial-tabs w-full justify-start overflow-x-auto">
          <TabsTrigger value="overview">Visão geral</TabsTrigger>
          <TabsTrigger value="numbers">Números</TabsTrigger>
          <TabsTrigger value="purposes">Propósitos</TabsTrigger>
          <TabsTrigger value="chakras">Chakras</TabsTrigger>
          <TabsTrigger value="cycles">Ciclos</TabsTrigger>
        </TabsList>

        {/* Visão geral: diagrama + detalhe */}
        <TabsContent value="overview">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
            <div className="mm-map-panel rounded-2xl border p-4 sm:p-6">
              <MatrixDiagram
                positions={result.positions}
                wheelIntervals={result.wheelIntervals}
                selectedHouse={selected}
                onSelectHouse={onSelectHouse}
                reveal
              />
            </div>
            <div className="hidden flex-col gap-5 lg:flex">
              <div className="mm-editorial-panel rounded-2xl border p-5">
                {selected ? (
                  <HouseDetailPanel code={selected} positions={result.positions} />
                ) : (
                  <p className="t-body text-lavender">Selecione uma casa no mapa.</p>
                )}
              </div>
              <ChannelsCard positions={result.positions} onSelect={setSelected} />
              <KarmicCard karmicKey={result.karmicKey} />
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-5 lg:hidden">
            <ChannelsCard positions={result.positions} onSelect={onSelectHouse} />
            <KarmicCard karmicKey={result.karmicKey} />
          </div>
        </TabsContent>

        {/* Números: lista completa acessível */}
        <TabsContent value="numbers">
          <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
            <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-3">
              <MatrixHouseList positions={result.positions} selectedHouse={selected} onSelectHouse={onSelectHouse} />
            </div>
            <div className="mm-editorial-panel rounded-2xl border p-5">
              {selected ? (
                <HouseDetailPanel code={selected} positions={result.positions} preview />
              ) : (
                <p className="t-body text-lavender">Escolha uma posição na lista.</p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Propósitos */}
        <TabsContent value="purposes">
          <Gate
            feature="matrix.full"
            productId="matriz"
            title="As interpretações dos seus propósitos"
            description="Os três propósitos da sua matriz já estão calculados — a leitura editorial de cada um faz parte da Minha Matriz Completa."
          >
            <PurposesPanel result={result} />
          </Gate>
        </TabsContent>

        {/* Chakras */}
        <TabsContent value="chakras">
          <Gate
            feature="matrix.full"
            productId="matriz"
            title="A leitura simbólica dos seus chakras"
            description="Cada célula do mapa de chakras abre a interpretação da energia naquela dimensão — parte da Minha Matriz Completa."
          >
            <ChakrasPanel result={result} />
          </Gate>
        </TabsContent>

        {/* Ciclos → link da roda */}
        <TabsContent value="cycles">
          <CyclesPreview result={result} />
        </TabsContent>
      </Tabs>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="p-5">
          <SheetHeader>
            <SheetTitle>Posição selecionada</SheetTitle>
          </SheetHeader>
          {selected && (
            <div className="mt-4">
              <HouseDetailPanel code={selected} positions={result.positions} onOpenReading={() => { setSheetOpen(false); navigate(`/app/matriz/casa/${selected}`); }} compact />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* Canais amor/dinheiro e linhagens */
function ChannelsCard({ positions, onSelect }: { positions: import('@domain/index').MatrixPositions; onSelect: (c: HouseCode) => void }) {
  const groups = [
    { label: 'Canal amoroso', codes: CHANNELS.love },
    { label: 'Canal financeiro', codes: CHANNELS.money },
    { label: 'Linhagem masculina · espiritual', codes: CHANNELS.maleLineSpiritual },
    { label: 'Linhagem masculina · material', codes: CHANNELS.maleLineMaterial },
    { label: 'Linhagem feminina · espiritual', codes: CHANNELS.femaleLineSpiritual },
    { label: 'Linhagem feminina · material', codes: CHANNELS.femaleLineMaterial },
  ];
  return (
    <div className="mm-editorial-panel rounded-2xl border p-5">
      <p className="t-eyebrow mb-4 text-gold">Canais e linhagens</p>
      <div className="flex flex-col gap-3">
        {groups.map((g) => (
          <div key={g.label} className="flex items-center justify-between gap-2">
            <span className="t-caption text-lavender">{g.label}</span>
            <span className="flex items-center gap-1">
              {g.codes.map((code, i) => (
                <React.Fragment key={code}>
                  {i > 0 && <span className="text-lavender/50" aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => onSelect(code)}
                    className="t-matrix-number flex h-7 w-7 items-center justify-center rounded-full border border-line-strong text-[0.8rem] text-ivory transition-colors hover:border-gold hover:text-gold"
                    aria-label={`${houseByCode(code).label}: ${positions[code]}`}
                  >
                    {positions[code]}
                  </button>
                </React.Fragment>
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Destaque da bagagem kármica → Memórias da Alma */
function KarmicCard({ karmicKey }: { karmicKey: KarmicKey }) {
  const [j, s, d] = karmicKey;
  const cells: { code: string; value: number }[] = [
    { code: 'J', value: j },
    { code: 'S', value: s },
    { code: 'D', value: d },
  ];
  return (
    <Link
      to="/app/memorias"
      className="mm-editorial-panel group rounded-2xl border p-5 transition-colors hover:border-gold/50"
    >
      <p className="t-eyebrow text-gold">Bagagem kármica</p>
      <p className="mt-3 flex items-center gap-2">
        {cells.map((c, i) => (
          <React.Fragment key={c.code}>
            {i > 0 && <span className="text-lavender/50" aria-hidden="true">·</span>}
            <span className="flex items-center gap-1.5">
              <span className="t-matrix-number flex h-8 w-8 items-center justify-center rounded-full border border-line-strong text-[0.8rem] text-ivory transition-colors group-hover:border-gold/60">
                {c.value}
              </span>
              <span className="t-caption text-lavender">{arcanaRoman(c.value)}</span>
            </span>
          </React.Fragment>
        ))}
      </p>
      <p className="t-caption mt-3 text-lavender">
        O programa que sua alma carrega — memórias, luz e sombra e caminho de integração.
      </p>
      <span className="t-caption mt-3 inline-flex items-center gap-1 text-gold">
        Abrir Memórias da Alma
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function PurposesPanel({ result }: { result: import('@domain/index').NatalMatrixResult }) {
  const p = result.purposes;
  const items: { title: string; kind: PurposeKind; value: number; detail: string; phase: string; note: string }[] = [
    {
      title: 'Propósito pessoal',
      kind: 'pessoal',
      value: p.personal,
      detail: `Céu ${p.sky} + Terra ${p.earth}`,
      phase: `Formação ${PURPOSE_PHASES.personal.formation} · foco ${PURPOSE_PHASES.personal.focus}`,
      note: 'Propósitos não expiram ao completar a idade e não impõem cronograma de vida.',
    },
    {
      title: 'Propósito social',
      kind: 'social',
      value: p.social,
      detail: `Linhagem masculina ${p.maleLine} + feminina ${p.femaleLine}`,
      phase: `Foco ${PURPOSE_PHASES.social.focus}`,
      note: 'Contribuição simbólica ao coletivo; não é obrigação de carreira ou família.',
    },
    {
      title: 'Propósito universal',
      kind: 'universal',
      value: p.universal,
      detail: `Pessoal ${p.personal} + Social ${p.social}`,
      phase: PURPOSE_PHASES.universal.focus,
      note: 'Vitalício — acompanha toda a existência.',
    },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map((item) => {
        const arcana = arcanaById(item.value);
        return (
          <div key={item.title} className="flex flex-col gap-3 mm-editorial-panel rounded-2xl border p-5">
            <p className="t-eyebrow text-lavender">{item.title}</p>
            <div className="flex items-center gap-3">
              <span className="t-matrix-number flex h-12 w-12 items-center justify-center rounded-full border-2 border-gold bg-plum text-xl text-ivory">
                {item.value}
              </span>
              <p className="t-card text-ivory">{arcanaRoman(item.value)} — {arcana.name}</p>
            </div>
            <p className="t-caption text-lavender">{item.detail}</p>
            <Badge variant="muted" className="self-start">{item.phase}</Badge>
            <p className="t-caption text-lavender/80">{item.note}</p>
            <Separator />
            <PurposeText kind={item.kind} arcanaId={item.value} />
          </div>
        );
      })}
    </div>
  );
}

function PurposeText({ kind, arcanaId }: { kind: PurposeKind; arcanaId: number }) {
  const reading = usePurposeInterpretation(kind, arcanaId);
  if (!reading.data) {
    return (
      <p className="t-caption text-lavender/70">
        Texto editorial do propósito em preparação pela equipe.
      </p>
    );
  }
  return (
    <div className="prose-reading mt-3 flex flex-col gap-4">
      <p className="t-card font-medium text-gold">{reading.data.title}</p>
      {reading.data.sections.map((s) => (
        <section key={s.heading}>
          <p className="t-caption font-medium text-ivory">{s.heading}</p>
          <div className="t-body mt-1 text-lavender/90">
            <SectionBody text={s.text} />
          </div>
        </section>
      ))}
    </div>
  );
}

const CHAKRA_DIMS: { key: ChakraDimension; label: string }[] = [
  { key: 'psiquico', label: 'Psíquico' },
  { key: 'energetico', label: 'Energético' },
  { key: 'emocional', label: 'Emocional' },
];

function ChakrasPanel({ result }: { result: import('@domain/index').NatalMatrixResult }) {
  const { chakras } = result;
  const [cell, setCell] = React.useState<{ chakra: ChakraKey; label: string; dimension: ChakraDimension; dimLabel: string; arcana: number } | null>(null);
  return (
    <>
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="overflow-x-auto mm-editorial-panel rounded-2xl border p-5">
        <p className="t-eyebrow mb-4 text-gold">Mapa de chakras</p>
        <table className="w-full min-w-[26rem] text-left">
          <caption className="sr-only">
            Tabela de chakras com dimensões psíquica, energética e emocional
          </caption>
          <thead>
            <tr className="t-caption text-lavender">
              <th scope="col" className="pb-3 pr-4 font-medium">Chakra</th>
              <th scope="col" className="pb-3 pr-4 font-medium">Psíquico</th>
              <th scope="col" className="pb-3 pr-4 font-medium">Energético</th>
              <th scope="col" className="pb-3 font-medium">Emocional</th>
            </tr>
          </thead>
          <tbody>
            {chakras.rows.map((row) => (
              <tr key={row.name} className="border-t border-line">
                <th scope="row" className="t-ui py-3 pr-4 font-medium text-ivory">{row.label}</th>
                {([row.psychic, row.energetic, row.emotional] as const).map((v, i) => (
                  <td key={i} className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => setCell({ chakra: row.name, label: row.label, dimension: CHAKRA_DIMS[i]!.key, dimLabel: CHAKRA_DIMS[i]!.label, arcana: v })}
                      aria-label={`${row.label} ${CHAKRA_DIMS[i]!.label}: energia ${v} — ${arcanaById(v).name}. Ler interpretação.`}
                      className="t-matrix-number inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-strong text-ivory transition-colors hover:border-gold hover:text-gold"
                    >
                      {v}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t-2 border-gold/30">
              <th scope="row" className="t-ui py-3 pr-4 font-medium text-gold">Total reduzido</th>
              {[chakras.totals.psychic, chakras.totals.energetic, chakras.totals.emotional].map((v, i) => (
                <td key={i} className="py-3 pr-4">
                  <span className="t-matrix-number inline-flex h-9 w-9 items-center justify-center rounded-full border border-gold/60 bg-gold/10 text-gold">
                    {v}
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <aside className="flex flex-col gap-4">
        <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-5">
          <p className="t-ui text-ivory">Leitura simbólica</p>
          <p className="t-caption mt-2 text-lavender">
            Correspondências psíquicas, energéticas e emocionais da metodologia.
            Não é diagnóstico clínico nem medição de saúde.
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-5">
          <p className="t-ui text-ivory">Sete dimensões</p>
          <ul className="t-caption mt-2 space-y-1.5 text-lavender">
            {CHAKRA_ROWS.map((r) => (
              <li key={r.name}>{r.label}</li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
    <ChakraReadingDialog cell={cell} onClose={() => setCell(null)} />
    </>
  );
}

function ChakraReadingDialog({ cell, onClose }: {
  cell: { chakra: ChakraKey; label: string; dimension: ChakraDimension; dimLabel: string; arcana: number } | null;
  onClose: () => void;
}) {
  const reading = useChakraInterpretation(cell?.chakra ?? 'coronario', cell?.dimension ?? 'psiquico', cell?.arcana ?? 1);
  return (
    <Dialog open={!!cell} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        {cell && (
          <>
            <DialogHeader>
              <DialogTitle>{cell.label} · {cell.dimLabel} · {arcanaRoman(cell.arcana)} — {arcanaById(cell.arcana).name}</DialogTitle>
            </DialogHeader>
            {reading.data ? (
              <div className="prose-reading mt-3 text-ivory">
                <h2 className="t-h3">{reading.data.title}</h2>
                {reading.data.sections.map((s) => (
                  <section key={s.heading} className="mt-4">
                    <h3 className="t-card text-gold">{s.heading}</h3>
                    <div className="t-body mt-2 text-lavender">
                      <SectionBody text={s.text} />
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <p className="t-caption mt-3 text-lavender/70">
                A interpretação desta célula está em preparação pela equipe editorial.
              </p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CyclesPreview({ result }: { result: import('@domain/index').NatalMatrixResult }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="mm-editorial-panel rounded-2xl border p-5">
        <p className="t-eyebrow mb-2 text-gold">Roda da Vida</p>
        <p className="t-body text-lavender">
          Seus 16 capítulos — cada mesa reúne cinco energias vindas da roda,
          com âncoras compartilhadas. A roda completa está em Ciclos.
        </p>
        <Button asChild className="mt-4">
          <Link to="/app/ciclos">
            Abrir a Roda da Vida
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {result.chapters.map((ch) => (
          <Link
            key={ch.chapterIndex}
            to={`/app/ciclos/${ch.chapterIndex}`}
            className="mm-editorial-link group rounded-xl border border-line bg-obsidian-sunken/60 p-4"
          >
            <p className="t-eyebrow text-[0.6rem] text-lavender">Capítulo {ch.chapterIndex}</p>
            <p className="t-ui mt-1 text-ivory">{ch.ageStart}–{ch.ageEnd} anos</p>
            <p className="mt-3 flex gap-1.5">
              {ch.values.map((v, i) => (
                <span key={i} className="t-matrix-number flex h-7 w-7 items-center justify-center rounded-full border border-line-strong text-[0.75rem] text-ivory transition-colors group-hover:border-gold/50">
                  {v}
                </span>
              ))}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
