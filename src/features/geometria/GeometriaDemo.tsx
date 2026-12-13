import * as React from 'react';
import {
  EssenceOrb, SacredGeometry, OraclePresence, SoulConnection,
  MemoryPortal, CycleOrbit, BreathingCircle, CelestialBackground,
  ArchetypeHalo, type OracleState, type SoulState,
} from '@/components/geometria';
import { useMatrix } from '@/features/matrix/matrix-context';
import { MatrixReveal } from '@/components/geometria';
import { Badge } from '@/components/ui/feedback';

function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-plum-deep/40 p-6">
      <div>
        <h2 className="t-card text-ivory">{title}</h2>
        <p className="t-caption mt-1 text-lavender">{desc}</p>
      </div>
      <div className="flex flex-wrap items-center gap-8">{children}</div>
    </section>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      {children}
      <Badge variant="muted">{label}</Badge>
    </div>
  );
}

/** Biblioteca viva — demonstração interna de todos os componentes e estados. */
export function GeometriaDemoPage() {
  const { result } = useMatrix();
  const [oracleState, setOracleState] = React.useState<OracleState>('idle');
  const [soulState, setSoulState] = React.useState<SoulState>('far');

  return (
    <div className="flex flex-col gap-6 pb-10">
      <header>
        <p className="t-eyebrow text-gold">Geometria Viva</p>
        <h1 className="t-h1 mt-2 text-ivory">Biblioteca proprietária</h1>
        <p className="t-body mt-3 max-w-2xl text-lavender">
          Elementos gráficos simbólicos, animados e interativos. Todos aceitam
          size, color, intensity, speed, variant, state e motion — e respeitam
          prefers-reduced-motion e visibilidade na viewport.
        </p>
      </header>

      <Section title="EssenceOrb" desc="Centelha dourada, círculos concêntricos e elipses orbitais cruzadas.">
        <Labeled label="full"><EssenceOrb size={170} /></Labeled>
        <Labeled label="portal"><EssenceOrb size={170} variant="portal" intensity={1.2} /></Labeled>
        <Labeled label="mini"><EssenceOrb size={64} variant="mini" /></Labeled>
        <Labeled label="motion off"><EssenceOrb size={64} variant="mini" motion="off" /></Labeled>
      </Section>

      <Section title="SacredGeometry" desc="Linhas finas: círculos, quadrados, losangos e semente da vida.">
        <Labeled label="compass"><SacredGeometry size={150} /></Labeled>
        <Labeled label="octagram"><SacredGeometry size={150} variant="octagram" /></Labeled>
        <Labeled label="seed"><SacredGeometry size={150} variant="seed" /></Labeled>
      </Section>

      <Section title="OraclePresence" desc="Esfera luminosa com centelha — estados reais do Oráculo.">
        <div className="flex w-full flex-wrap items-center gap-3">
          {(['idle', 'listening', 'thinking', 'speaking'] as const).map((st) => (
            <button
              key={st} onClick={() => setOracleState(st)}
              className={`rounded-full border px-3 py-1 text-[0.72rem] ${oracleState === st ? 'border-gold bg-gold/15 text-gold' : 'border-line text-lavender'}`}
            >{st}</button>
          ))}
        </div>
        <Labeled label={oracleState}><OraclePresence size={160} state={oracleState} /></Labeled>
      </Section>

      <Section title="SoulConnection" desc="Duas geometrias que se aproximam, se entrelaçam e revelam a região da união.">
        <div className="flex w-full flex-wrap items-center gap-3">
          {(['far', 'approaching', 'united'] as const).map((st) => (
            <button
              key={st} onClick={() => setSoulState(st)}
              className={`rounded-full border px-3 py-1 text-[0.72rem] ${soulState === st ? 'border-gold bg-gold/15 text-gold' : 'border-line text-lavender'}`}
            >{st}</button>
          ))}
        </div>
        <Labeled label={soulState}><SoulConnection size={260} state={soulState} /></Labeled>
      </Section>

      <Section title="MemoryPortal" desc="Arcos concêntricos em camadas temporais com iluminação gradual.">
        <Labeled label="arcs"><MemoryPortal size={170} /></Labeled>
        <Labeled label="suave"><MemoryPortal size={170} intensity={0.6} speed={0.6} /></Labeled>
      </Section>

      <Section title="CycleOrbit" desc="Círculos concêntricos com marcadores orbitais cíclicos.">
        <Labeled label="4 marcadores"><CycleOrbit size={150} /></Labeled>
        <Labeled label="7 marcadores"><CycleOrbit size={150} markers={7} /></Labeled>
      </Section>

      <Section title="BreathingCircle" desc="Expansão e contração sincronizadas às instruções de respiração.">
        <Labeled label="4-4-6"><BreathingCircle size={170} /></Labeled>
        <Labeled label="personalizado 3-6"><BreathingCircle size={170} phases={[{ label: 'Inspire', seconds: 3, kind: 'in' }, { label: 'Solte', seconds: 6, kind: 'out' }]} /></Labeled>
      </Section>

      <Section title="ArchetypeHalo" desc="Auréola decorativa atrás das representações das energias.">
        <Labeled label="12 raios"><ArchetypeHalo size={200} /></Labeled>
        <Labeled label="22 raios"><ArchetypeHalo size={200} rays={22} /></Labeled>
      </Section>

      <Section title="CelestialBackground" desc="Halos atmosféricos, partículas discretas e geometrias de fundo (variante auth).">
        <div className="relative h-56 w-full overflow-hidden rounded-xl border border-line bg-obsidian-sunken">
          <CelestialBackground variant="auth" />
          <p className="t-caption absolute inset-0 flex items-center justify-center text-lavender">fundo atmosférico — sem conteúdo acima</p>
        </div>
      </Section>

      <Section title="MatrixReveal" desc="Formação progressiva do diagrama real (linhas → casas → roda).">
        {result ? (
          <div className="w-full max-w-md"><MatrixReveal positions={result.positions} wheelIntervals={result.wheelIntervals} /></div>
        ) : (
          <p className="t-caption text-lavender">Calcule sua matriz para ver a formação progressiva do diagrama.</p>
        )}
      </Section>
    </div>
  );
}
