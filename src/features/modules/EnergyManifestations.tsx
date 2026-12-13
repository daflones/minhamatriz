import * as React from 'react';
import { arcanaRoman } from '@domain/index';
import { useEditorialMediaUrl, useEnergyManifestations, type EnergyManifestation } from '@/features/reading/content-service';
import { Separator } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

type Gender = 'feminina' | 'masculina';

const FRAMES: { key: 'classica' | 'contemporanea'; year: number; label: string }[] = [
  { key: 'classica', year: 1750, label: 'Clássica' },
  { key: 'contemporanea', year: 2026, label: 'Contemporânea' },
];

/**
 * Seção editorial "A mesma energia através do tempo".
 * Quatro manifestações artísticas por energia (feminina/masculina × 1750/2026).
 * Todas disponíveis para exploração — o gênero não filtra acesso nem altera
 * o significado metodológico da energia. Assets oficiais chegam pela coleção
 * editorial; enquanto ausentes, molduras marcadas como "em produção".
 */
export function EnergyManifestations({ energyId, energyName }: { energyId: number; energyName: string }) {
  const [gender, setGender] = React.useState<Gender>('feminina');
  const { data } = useEnergyManifestations(energyId);
  const byKey = new Map((data ?? []).map((m) => [m.manifestation, m]));

  return (
    <section className="flex flex-col gap-5" aria-labelledby="manifestacoes-title">
      <Separator />
      <header className="text-center">
        <p className="t-eyebrow text-gold">Coleção artística</p>
        <h2 id="manifestacoes-title" className="t-h2 mt-2 text-ivory">
          A mesma energia através do tempo
        </h2>
        <p className="t-body mx-auto mt-3 max-w-xl text-lavender">
          Os tempos mudam. As formas de viver, sentir e expressar também.
          A essência de uma energia pode ser reconhecida através de diferentes
          épocas, histórias e experiências humanas.
        </p>
      </header>

      <div className="flex justify-center gap-2" role="tablist" aria-label="Manifestação">
        {(['feminina', 'masculina'] as const).map((g) => (
          <button
            key={g}
            role="tab"
            aria-selected={gender === g}
            onClick={() => setGender(g)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-[0.78rem] capitalize transition-colors',
              gender === g
                ? 'border-gold bg-gold/15 text-gold'
                : 'border-line text-lavender hover:border-line-strong',
            )}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {FRAMES.map((f) => (
          <ManifestationFrame
            key={f.key}
            energyId={energyId}
            energyName={energyName}
            record={byKey.get(`${gender}_${f.key}` as EnergyManifestation['manifestation'])}
            year={f.year}
            label={`${gender === 'feminina' ? 'Feminina' : 'Masculina'} ${f.label.toLowerCase()}`}
          />
        ))}
      </div>
    </section>
  );
}

function ManifestationFrame({
  energyId,
  energyName,
  record,
  year,
  label,
}: {
  energyId: number;
  energyName: string;
  record: { imagePath: string | null; caption: string | null; title: string | null } | undefined;
  year: number;
  label: string;
}) {
  const url = useEditorialMediaUrl(record?.imagePath);

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-gold/25 bg-plum-deep/60">
        {url.data ? (
          <img
            src={url.data}
            alt={`${energyName} — manifestação ${label}, ${year}`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"
            role="img"
            aria-label={`${energyName} — manifestação ${label}, ${year}, em produção`}
          >
            <span className="t-matrix-number text-4xl text-gold/40">{arcanaRoman(energyId)}</span>
            <span className="t-eyebrow text-lavender/50">{year}</span>
            <span className="t-caption text-lavender/40">Ilustração em produção</span>
          </div>
        )}
      </div>
      <figcaption className="text-center">
        <p className="t-caption capitalize text-lavender">{label} · {year}</p>
        {record?.caption && <p className="t-caption mt-0.5 text-lavender/60">{record.caption}</p>}
      </figcaption>
    </figure>
  );
}
