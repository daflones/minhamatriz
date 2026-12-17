import { arcanaRoman } from '@domain/index';
import { useEditorialMediaUrl, useEnergyManifestations } from '@/features/reading/content-service';
import { Separator } from '@/components/ui/primitives';

const MANIFESTATIONS = [
  { key: 'feminina', label: 'Manifestação feminina' },
  { key: 'masculina', label: 'Manifestação masculina' },
] as const;

/**
 * Seção editorial "A mesma energia, duas manifestações".
 * Duas expressões artísticas por energia (feminina e masculina) —
 * ambas disponíveis para exploração: o gênero não filtra acesso nem
 * altera o significado metodológico da energia. Assets oficiais chegam
 * pela coleção editorial; enquanto ausentes, moldura "em produção".
 */
export function EnergyManifestations({ energyId, energyName }: { energyId: number; energyName: string }) {
  const { data } = useEnergyManifestations(energyId);
  const byKey = new Map((data ?? []).map((m) => [m.manifestation, m]));

  return (
    <section className="flex flex-col gap-5" aria-labelledby="manifestacoes-title">
      <Separator />
      <header className="text-center">
        <p className="t-eyebrow text-gold">Coleção artística</p>
        <h2 id="manifestacoes-title" className="t-h2 mt-2 text-ivory">
          A mesma energia, <em className="editorial-accent">duas manifestações.</em>
        </h2>
        <p className="t-body mx-auto mt-3 max-w-xl text-lavender">
          Uma energia não tem rosto único. Ela pode se expressar em corpos
          femininos e masculinos, em diferentes histórias e experiências
          humanas — sem perder sua essência.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {MANIFESTATIONS.map((m) => (
          <ManifestationFrame
            key={m.key}
            energyId={energyId}
            energyName={energyName}
            record={byKey.get(m.key)}
            label={m.label}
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
  label,
}: {
  energyId: number;
  energyName: string;
  record: { imagePath: string | null; caption: string | null; title: string | null } | undefined;
  label: string;
}) {
  const url = useEditorialMediaUrl(record?.imagePath);

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-gold/25 bg-plum-deep/60" data-tilt={9}>
        {url.data ? (
          <img
            src={url.data}
            alt={`${energyName} — ${label.toLowerCase()}`}
            className="h-full w-full object-contain"
            loading="lazy"
          />
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"
            role="img"
            aria-label={`${energyName} — ${label.toLowerCase()}, em produção`}
          >
            <span className="t-matrix-number text-4xl text-gold/40">{arcanaRoman(energyId)}</span>
            <span className="t-caption text-lavender/40">Ilustração em produção</span>
          </div>
        )}
      </div>
      <figcaption className="text-center">
        <p className="t-caption text-lavender">{label}</p>
        {record?.caption && <p className="t-caption mt-0.5 text-lavender/60">{record.caption}</p>}
      </figcaption>
    </figure>
  );
}
