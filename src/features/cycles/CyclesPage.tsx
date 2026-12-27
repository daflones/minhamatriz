import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Grid3x3 } from 'lucide-react';
import { arcanaById, arcanaRoman } from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { MatrixDiagram } from '@/components/domain/MatrixDiagram';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState } from '@/components/ui/feedback';
import { useCycleInterpretations, useCycleEnergies, useMesaProtocol } from '@/features/reading/content-service';
import { SectionBody } from '@/features/matrix/HouseReadingPage';
import { CycleOrbit } from '@/components/geometria';
import { Gate } from '@/features/commerce/Gate';

/** Ciclos — roda + linha do tempo + 16 mesas. */
export function CyclesPage() {
  const { result, birthDateIso } = useMatrix();
  const navigate = useNavigate();

  if (!result || !birthDateIso) {
    return (
      <EmptyState
        icon={<Grid3x3 className="h-8 w-8" />}
        title="Calcule sua matriz para ver os ciclos"
        action={<Button asChild><Link to="/calcular">Calcular</Link></Button>}
      />
    );
  }

  const birthYear = Number(birthDateIso.slice(0, 4));
  const currentAge = Math.max(0, new Date().getFullYear() - birthYear);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Ciclos da vida</p>
        <h1 className="t-h1 mt-2 text-ivory">Sua Roda da Vida</h1>
        <p className="t-body mt-3 max-w-2xl text-lavender">
          As energias ao redor do mapa representam anos e períodos de vida — marcos
          de um ciclo completo de evolução, não a linha do tempo do corpo físico.
          A roda completa cobre ~80 anos; cada mesa reúne cinco energias por capítulo.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-4">
          <MatrixDiagram
            positions={result.positions}
            wheelIntervals={result.wheelIntervals}
            reveal
          />
          <p className="t-caption mt-2 text-center text-lavender">
            Anos 0–80 do ciclo simbólico (intervalos homologados: 0–1,25 | 2,5 | 5 | 10).
          </p>
        </div>
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-line bg-plum-deep/60 p-5">
            <p className="t-ui text-ivory">Capítulo atual</p>
            {(() => {
              const ch = result.chapters.find(
                (c) => currentAge >= c.ageStart && currentAge <= c.ageEnd,
              );
              if (!ch) return <p className="t-caption mt-2 text-lavender">Fora da faixa 0–79.</p>;
              return (
                <div className="mt-2">
                  <p className="t-lead text-gold">Capítulo {ch.chapterIndex} · {ch.ageStart}–{ch.ageEnd} anos</p>
                  <p className="mt-3 flex gap-1.5">
                    {ch.values.map((v, i) => (
                      <span key={i} className="t-matrix-number flex h-9 w-9 items-center justify-center rounded-lg border border-gold/50 text-ivory">{v}</span>
                    ))}
                  </p>
                  <Button className="mt-4 w-full" size="sm" onClick={() => navigate(`/app/ciclos/${ch.chapterIndex}`)}>
                    Abrir mesa
                  </Button>
                </div>
              );
            })()}
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-plum-deep/60 p-5">
            <CycleOrbit size={90} />
            <div>
              <p className="t-ui text-ivory">Nota metodológica</p>
              <p className="t-caption mt-2 text-lavender">
                Energias se repetem por desenho do cálculo — a mesa é um conjunto de
                influências, não energias distintas garantidas.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Linha do tempo */}
      <section aria-label="Linha do tempo dos capítulos" className="overflow-x-auto pb-2">
        <ol className="flex min-w-max items-stretch gap-2">
          {result.chapters.map((ch) => {
            const active = currentAge >= ch.ageStart && currentAge <= ch.ageEnd;
            return (
              <li key={ch.chapterIndex}>
                <Link
                  to={`/app/ciclos/${ch.chapterIndex}`}
                  className={`flex h-full w-40 flex-col gap-2 rounded-xl border p-3 transition-colors ${
                    active ? 'border-gold bg-gold/10' : 'border-line bg-plum-deep/40 hover:border-gold/40'
                  }`}
                  aria-current={active ? 'true' : undefined}
                >
                  <span className="t-eyebrow text-[0.6rem] text-lavender">Cap. {ch.chapterIndex}</span>
                  <span className="t-ui text-ivory">{ch.ageStart}–{ch.ageEnd} anos</span>
                  <span className="flex gap-1">
                    {ch.values.map((v, i) => (
                      <span key={i} className="t-matrix-number flex h-6 w-6 items-center justify-center rounded border border-line-strong text-[0.7rem] text-ivory">{v}</span>
                    ))}
                  </span>
                  {active && <Badge variant="gold" className="mt-1 self-start">Agora</Badge>}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

/** Mesa de um capítulo: período, estação, entrada, saída, tom. */
export function ChapterPage() {
  const { id } = useParams<{ id: string }>();
  const { result, birthDateIso } = useMatrix();
  const navigate = useNavigate();
  const chapterIndex = Number(id);
  const chapterValues = result?.chapters.find((c) => c.chapterIndex === chapterIndex)?.values ?? [];
  const fichas = useCycleInterpretations(chapterValues);
  const energies = useCycleEnergies(chapterValues);
  const mesa = useMesaProtocol(chapterIndex);

  if (!result || !birthDateIso) {
    return (
      <EmptyState title="Calcule sua matriz primeiro" action={<Button asChild><Link to="/calcular">Calcular</Link></Button>} />
    );
  }
  const ch = result.chapters.find((c) => c.chapterIndex === chapterIndex);
  if (!ch) {
    return <EmptyState title="Capítulo inexistente" description="A roda tem 16 capítulos (1–16)." />;
  }

  const birthYear = Number(birthDateIso.slice(0, 4));
  // Marcos relativos das 5 energias dentro do capítulo (≈ anos do intervalo homologado)
  const REL_MARKS = [0, 1.25, 2.5, 3.75, 5];
  const anchorAges = REL_MARKS.map((r) => ch.ageStart + r);
  const years = anchorAges.map((a) => birthYear + a);
  const prev = result.chapters.find((c) => c.chapterIndex === chapterIndex - 1);
  const next = result.chapters.find((c) => c.chapterIndex === chapterIndex + 1);
  const seasons = ['Energia inicial', 'Aprofundamento', 'Núcleo do capítulo', 'Integração', 'Ponte para o próximo'];

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <nav className="flex items-center justify-between" aria-label="Navegação entre capítulos">
        <Button variant="ghost" size="sm" disabled={!prev} onClick={() => prev && navigate(`/app/ciclos/${prev.chapterIndex}`)}>
          <ArrowLeft className="h-4 w-4" /> Cap. {prev?.chapterIndex}
        </Button>
        <Button variant="ghost" size="sm" disabled={!next} onClick={() => next && navigate(`/app/ciclos/${next.chapterIndex}`)}>
          Cap. {next?.chapterIndex} <ArrowRight className="h-4 w-4" />
        </Button>
      </nav>

      <header>
        <p className="t-eyebrow text-gold">Mesa {ch.chapterIndex} de 16</p>
        <h1 className="t-h1 mt-2 text-ivory">{ch.ageStart}–{ch.ageEnd} anos</h1>
        <p className="t-caption mt-2 text-lavender">
          ≈ {years[0]}–{years[4]} (anos civis aproximados — intervalos são simbólicos)
        </p>
      </header>

      <Gate
        feature={`cycle.chapter:${chapterIndex}`}
        productId="mesa_vida"
        scope={String(chapterIndex)}
        title={`Mesa ${ch.chapterIndex} — ${ch.ageStart} a ${ch.ageEnd} anos`}
        description="As cinco energias deste capítulo e a leitura completa do período fazem parte da Minha Jornada — ou desta mesa individualmente."
      >
      {mesa.data && mesa.data.sections.length > 0 && (
        <section className="rounded-2xl border border-gold/25 bg-gold/5 p-5">
          <p className="t-eyebrow mb-1 text-gold">Leitura do capítulo</p>
          <h2 className="t-h3 text-ivory">{mesa.data.title}</h2>
          <div className="mt-4 flex flex-col gap-4">
            {mesa.data.sections.map((s) => (
              <div key={s.heading}>
                <p className="t-eyebrow mb-1 text-gold">{s.heading}</p>
                <div className="t-body text-lavender"><SectionBody text={s.text} /></div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ol className="space-y-3">
        {ch.values.map((v, i) => {
          const arcana = arcanaById(v);
          const ficha = fichas.data?.get(`${chapterIndex}:${i + 1}:${v}`);
          const energy = energies.data?.get(v);
          return (
            <li key={i} className="rounded-xl border border-line bg-plum-deep/60 p-4">
              <div className="flex items-center gap-4">
                <span className="t-matrix-number flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/50 text-lg text-ivory">{v}</span>
                <div className="min-w-0 flex-1">
                  <p className="t-ui text-ivory">{arcanaRoman(v)} — {arcana.name}</p>
                  <p className="t-caption text-gold">{arcana.essence}</p>
                  <p className="t-caption text-lavender">
                    {seasons[i]} · marco ~{anchorAges[i]} anos {years[i] ? `(~${years[i]})` : ''}
                  </p>
                </div>
                <Badge variant="muted">{i === 4 ? 'Ponte' : `Energia ${i + 1}`}</Badge>
              </div>
              {ficha && (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="t-ui text-gold">{ficha.title}</p>
                  <p className="t-caption mt-1 whitespace-pre-wrap text-lavender">{ficha.bodyText}</p>
                </div>
              )}
              {!ficha && energy && energy.sections.length > 0 && (
                <details className="mt-3 border-t border-line pt-3">
                  <summary className="t-caption cursor-pointer text-gold hover:underline">
                    {energy.title} — interpretação da energia no ciclo
                  </summary>
                  <div className="mt-3 flex flex-col gap-3">
                    {energy.sections.map((s) => (
                      <div key={s.heading}>
                        <p className="t-caption font-medium text-ivory">{s.heading}</p>
                        <div className="t-caption mt-1 text-lavender"><SectionBody text={s.text} /></div>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ol>
      </Gate>
    </article>
  );
}
