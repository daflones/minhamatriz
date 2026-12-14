import { ARCANA, arcanaRoman } from '@domain/index';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Badge, EmptyState, Skeleton } from '@/components/ui/feedback';
import { LogoSymbol } from '@/components/brand/LogoSymbol';

interface CardRow {
  energy_id: number;
  manifestation: 'feminina' | 'masculina';
  title: string | null;
  image_path: string | null;
  status: string;
}

function useAllManifestations() {
  return useQuery({
    queryKey: ['admin', 'manifestations'],
    queryFn: async (): Promise<CardRow[]> => {
      if (!supabase) return [];
      const { data } = await supabase
        .from('energy_manifestations')
        .select('energy_id, manifestation, title, image_path, status')
        .order('energy_id');
      return (data ?? []) as CardRow[];
    },
  });
}

function CardThumb({ path, alt }: { path: string | null; alt: string }) {
  const { data: url } = useQuery({
    queryKey: ['admin', 'signed', path],
    enabled: !!path && !!supabase,
    queryFn: async () => {
      const { data } = await supabase!.storage.from('editorial').createSignedUrl(path!, 3600);
      return data?.signedUrl ?? null;
    },
    staleTime: 55 * 60_000,
  });
  if (!path) {
    return (
      <div className="flex aspect-[2/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-plum-deep/40 p-3 text-center" role="img" aria-label={`${alt} — slot vazio`}>
        <LogoSymbol className="h-6 w-6 text-lavender/30" />
        <span className="t-caption text-lavender/40">Sem arte</span>
      </div>
    );
  }
  return (
    <div className="aspect-[2/3] overflow-hidden rounded-xl border border-gold/25 bg-plum-deep/60">
      {url ? <img src={url} alt={alt} className="h-full w-full object-contain" loading="lazy" /> : <Skeleton className="h-full w-full" />}
    </div>
  );
}

/** Acervo visual — grade real das 44 cartas (22 energias × feminina/masculina). */
export function AdminCardsPage() {
  const { data, isLoading } = useAllManifestations();
  if (isLoading) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-40" />)}</div>;

  const rows = data ?? [];
  const published = rows.filter((r) => r.status === 'published').length;
  const slots = ARCANA.map((a) => ({
    arcana: a,
    feminina: rows.find((r) => r.energy_id === a.id && r.manifestation === 'feminina'),
    masculina: rows.find((r) => r.energy_id === a.id && r.manifestation === 'masculina'),
  }));
  const filled = slots.reduce((n, s) => n + (s.feminina?.image_path ? 1 : 0) + (s.masculina?.image_path ? 1 : 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="t-h1 text-ivory">Acervo — 44 cartas</h1>
          <p className="t-caption mt-1 text-lavender">{filled}/44 slots com arte · {published} registros publicados</p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {slots.map(({ arcana, feminina, masculina }) => (
          <div key={arcana.id} className="mm-editorial-panel rounded-2xl border p-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <p className="t-ui truncate text-ivory">{arcanaRoman(arcana.id)} · {arcana.name}</p>
              <p className="t-caption shrink-0 text-lavender/60">{arcana.essence}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([['feminina', feminina], ['masculina', masculina]] as const).map(([kind, rec]) => (
                <figure key={kind}>
                  <CardThumb path={rec?.image_path ?? null} alt={`${arcana.name} — ${kind}`} />
                  <figcaption className="mt-1.5 flex items-center justify-between gap-1">
                    <span className="t-caption capitalize text-lavender">{kind}</span>
                    {rec && <Badge variant={rec.status === 'published' ? 'gold' : 'muted'}>{rec.status}</Badge>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        ))}
      </div>
      {!rows.length && <EmptyState title="Nenhuma manifestação registrada" description="Cadastre via CMS ou insira os registros na tabela energy_manifestations." />}
      <p className="t-caption text-lavender/60">
        Upload de arquivos: Supabase Storage → bucket <code>editorial</code>, caminho sugerido <code>energias/NN/feminina|masculina.ext</code>.
        Depois registre o caminho em Base de conhecimento → Manifestações.
      </p>
    </div>
  );
}
