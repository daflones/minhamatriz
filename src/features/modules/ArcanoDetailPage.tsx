import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { ARCANA, arcanaRoman } from '@domain/index';
import { ArchetypeCardFrame } from './ArchetypeGallery';
import { ArcanoLibraryActions } from './PersonalLibrary';
import { EnergyManifestations } from './EnergyManifestations';
import { useMatrix } from '@/features/matrix/matrix-context';
import { SectionBody } from '@/features/matrix/HouseReadingPage';
import { useArcanaProfile, useArcanaRepresentation, usePublishedPractices, useEnergyManifestations, useEditorialMediaUrl } from '@/features/reading/content-service';
import { Button } from '@/components/ui/button';
import { ContentPending, EmptyState } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const REPRESENTATIONS: { key: 'mitologia' | 'cosmovisao' | 'natureza'; label: string }[] = [
  { key: 'mitologia', label: 'Mitologia' },
  { key: 'cosmovisao', label: 'Cosmovisão' },
  { key: 'natureza', label: 'Forças da natureza' },
];

const PROFILE_TABS = [
  { key: 'fundamentos', label: 'Fundamentos' },
  { key: 'luz_sombra', label: 'Luz e Sombra' },
  { key: 'integracao', label: 'Integração' },
  { key: 'praticas', label: 'Meditações e Práticas' },
] as const;

type ProfileTabKey = (typeof PROFILE_TABS)[number]['key'];

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function groupProfileSections(sections: { heading: string; text: string }[] | undefined) {
  const g: Record<ProfileTabKey, { heading: string; text: string }[]> = {
    fundamentos: [], luz_sombra: [], integracao: [], praticas: [],
  };
  for (const s of sections ?? []) {
    const h = norm(s.heading);
    if (/medita|pratic|ritual|leve esta energia|consigo|respirac/.test(h)) g.praticas.push(s);
    else if (/luz|sombra|luminos/.test(h)) g.luz_sombra.push(s);
    else if (/aprendiz|integra|contempor|caminho|padrao/.test(h)) g.integracao.push(s);
    else g.fundamentos.push(s);
  }
  return g;
}

/** Perfil universal da energia: moldura da coleção, simbolismo, manifestações e práticas. */
export function ArcanoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { pathname } = useLocation();
  const { result } = useMatrix();
  const base = pathname.startsWith('/app') ? '/app/arquetipos' : '/arquetipos';
  const index = ARCANA.findIndex((a) => a.id === Number(id));
  const arcana = ARCANA[index];
  const profile = useArcanaProfile(arcana?.id ?? 0);
  const [rep, setRep] = useState<string>('fundamentos');

  if (!arcana) {
    return <EmptyState title="Energia inexistente" action={<Button asChild><Link to={base}>Voltar à coleção</Link></Button>} />;
  }
  const prev = ARCANA[(index + ARCANA.length - 1) % ARCANA.length]!;
  const next = ARCANA[(index + 1) % ARCANA.length]!;
  const myHouses = result
    ? Object.entries(result.positions).filter(([, v]) => v === arcana.id).map(([k]) => k)
    : [];

  return (
    <article className="mm-arcano-detail mx-auto flex w-full max-w-5xl flex-col gap-6">
      <nav className="flex flex-wrap items-center justify-between gap-2" aria-label="Navegação da coleção">
        <Button asChild variant="ghost" size="sm"><Link to={base}><ArrowLeft /> Conexão Arquetípica</Link></Button>
        <div className="flex gap-1">
          <Button asChild variant="outline" size="icon"><Link to={base + '/' + prev.id} aria-label={'Energia anterior: ' + prev.name}><ChevronLeft /></Link></Button>
          <Button asChild variant="outline" size="icon"><Link to={base + '/' + next.id} aria-label={'Próxima energia: ' + next.name}><ChevronRight /></Link></Button>
        </div>
      </nav>

      <div className="mm-arcano-detail-grid">
        <div className="mm-arcano-display">
          <Dialog key={arcana.id}>
            <DialogTrigger asChild>
              <button type="button" className="mm-arcano-art-button" aria-label="Ampliar arte da energia">
                <ArcanaFlipArt arcanaId={arcana.id} arcanaName={arcana.name} />
                <span><Maximize2 className="h-4 w-4" /> Ampliar arte</span>
              </button>
            </DialogTrigger>
            <DialogContent className="mm-arcano-lightbox w-[min(94vw,54rem)]">
              <DialogHeader>
                <DialogTitle className="sr-only">{arcana.name}</DialogTitle>
                <DialogDescription className="sr-only">Manifestações feminina e masculina da energia.</DialogDescription>
              </DialogHeader>
              <DialogClose asChild>
                <button type="button" className="mm-arcano-enlarged block" aria-label="Fechar ampliação">
                  <ArcanaFlipArt arcanaId={arcana.id} arcanaName={arcana.name} />
                </button>
              </DialogClose>
            </DialogContent>
          </Dialog>
        </div>
        <div className="min-w-0">
          <p className="t-eyebrow text-gold">Energia {arcanaRoman(arcana.id)} · {index + 1} de {ARCANA.length}</p>
          <h1 className="t-h1 mt-3 text-ivory">{arcana.name}</h1>
          <p className="t-lead mt-2 text-gold">{arcana.essence}</p>
          {myHouses.length > 0 && (
            <p className="t-caption mt-4 rounded-lg border border-gold/25 bg-gold/5 p-3 text-lavender">
              Presente na sua matriz: {myHouses.join(' · ')}
            </p>
          )}
          <div className="mt-5"><ArcanoLibraryActions number={arcana.id} /></div>

          <div className="mt-7">
            <p className="t-eyebrow text-lavender">Simbolismo arquetípico</p>
            <div className="mt-3 flex w-fit min-w-[13rem] flex-col gap-0.5" role="tablist" aria-label="Lentes de contemplação">
              {[...PROFILE_TABS, ...REPRESENTATIONS].map((r) => (
                <button
                  key={r.key}
                  role="tab"
                  aria-selected={rep === r.key}
                  onClick={() => setRep(r.key)}
                  className={`rounded-md border-l-2 px-3 py-2 text-left t-caption transition-colors ${
                    rep === r.key
                      ? 'border-gold bg-gold/10 text-gold'
                      : 'border-transparent text-lavender hover:bg-plum/50 hover:text-ivory'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section className="flex flex-col gap-4">
        {PROFILE_TABS.some((t) => t.key === rep) ? (
          <ArcanaProfilePanel
            title={rep === 'fundamentos' ? profile.data?.title : undefined}
            sections={groupProfileSections(profile.data?.sections)[rep as ProfileTabKey]}
            arcanaName={arcana.name}
          />
        ) : (
          <ArcanaRepPanel arcanaId={arcana.id} representation={rep} repLabel={REPRESENTATIONS.find((r) => r.key === rep)?.label ?? rep} arcanaName={arcana.name} />
        )}
      </section>

      <EnergyManifestations energyId={arcana.id} energyName={arcana.name} />

      <EnergyPractices arcanaId={arcana.id} />
    </article>
  );
}

function EnergyPractices({ arcanaId }: { arcanaId: number }) {
  const published = usePublishedPractices();
  const items = (published.data ?? []).filter((p) => p.arcanaId === arcanaId);
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-4">
      <Separator />
      <h2 className="t-card text-center text-ivory">Práticas de integração</h2>
      <ul className="flex flex-col gap-3">
        {items.map((p) => (
          <li key={p.id} className="rounded-xl border border-line bg-plum-deep/60 p-4">
            <p className="t-ui text-ivory">{p.title}</p>
            <p className="t-caption mt-2 whitespace-pre-wrap text-lavender">{p.bodyText}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Arte oficial da energia: gira entre manifestacao feminina e masculina quando ambas publicadas. */
function ArcanaFlipArt({ arcanaId, arcanaName }: { arcanaId: number; arcanaName: string }) {
  const { data: mans } = useEnergyManifestations(arcanaId);
  const fem = mans?.find((m) => m.manifestation === 'feminina' && m.imagePath)?.imagePath ?? null;
  const mas = mans?.find((m) => m.manifestation === 'masculina' && m.imagePath)?.imagePath ?? null;
  const femUrl = useEditorialMediaUrl(fem);
  const masUrl = useEditorialMediaUrl(mas);
  const f = femUrl.data;
  const m = masUrl.data;
  if (f && m) {
    return (
      <div className="mm-arcana-flip">
        <img className="mm-arcana-art" src={f} alt={`${arcanaName} — manifestação feminina`} draggable={false} />
        <img className="mm-arcana-art" src={m} alt={`${arcanaName} — manifestação masculina`} draggable={false} />
      </div>
    );
  }
  if (f || m) return <img className="mm-arcana-art" src={f ?? m!} alt={arcanaName} draggable={false} />;
  return <ArchetypeCardFrame number={arcanaId} />;
}

function ArcanaProfilePanel({ title, sections, arcanaName }: { title?: string; sections?: { heading: string; text: string }[]; arcanaName: string }) {
  if (!sections?.length) {
    return (
      <div className="rounded-2xl border border-line bg-plum-deep/60 p-6">
        <ContentPending
          description={`Os fundamentos de ${arcanaName} estão em redação editorial. As lentes de contemplação e as manifestações artísticas oficiais da coleção completam o perfil desta energia.`}
        />
      </div>
    );
  }
  return (
    <div className="prose-reading rounded-2xl border border-line bg-plum-deep/60 p-6">
      {title && <h3 className="t-card text-ivory">{title}</h3>}
      {sections.map((s) => (
        <div key={s.heading} className="mt-5">
          <p className="t-eyebrow mb-2 text-gold">{s.heading}</p>
          <div className="t-body text-lavender"><SectionBody text={s.text} /></div>
        </div>
      ))}
    </div>
  );
}

function ArcanaRepPanel({ arcanaId, representation, repLabel, arcanaName }: { arcanaId: number; representation: string; repLabel: string; arcanaName: string }) {
  const rep = useArcanaRepresentation(arcanaId, representation);
  return (
    <div className="rounded-2xl border border-line bg-plum-deep/60 p-6">
      {rep.data ? (
        <div className="prose-reading">
          <h3 className="t-card text-ivory">{rep.data.title}</h3>
          <div className="t-body mt-3 text-lavender"><SectionBody text={rep.data.bodyText} /></div>
        </div>
      ) : (
        <ContentPending
          description={`A representação “${repLabel}” de ${arcanaName} está em redação editorial. Esta lente oferece uma forma de contemplar a energia — as manifestações artísticas oficiais da coleção estão em produção.`}
        />
      )}
    </div>
  );
}
