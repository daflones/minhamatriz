import * as React from 'react';
import { ARCANA, arcanaRoman } from '@domain/index';
import { useQuery } from '@tanstack/react-query';
import { ImagePlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { Badge, EmptyState, Skeleton } from '@/components/ui/feedback';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { useUploadCardArt } from './admin-service';
import { cn } from '@/lib/utils';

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
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center" role="img" aria-label={`${alt} — slot vazio`}>
        <LogoSymbol className="h-6 w-6 text-lavender/30" />
        <span className="t-caption text-lavender/40">Sem arte</span>
      </div>
    );
  }
  return url
    ? <img src={url} alt={alt} className="h-full w-full object-contain" loading="lazy" />
    : <Skeleton className="h-full w-full" />;
}

/** Slot de carta com upload — clique para escolher ou arraste a imagem. */
function CardSlot({ energyId, manifestation, title, record }: {
  energyId: number;
  manifestation: 'feminina' | 'masculina';
  title: string;
  record?: CardRow;
}) {
  const upload = useUploadCardArt();
  const [drag, setDrag] = React.useState(false);
  const inputId = `card-${energyId}-${manifestation}`;
  const busy = upload.isPending;

  const handle = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Envie um arquivo de imagem.'); return; }
    try {
      await upload.mutateAsync({ energyId, manifestation, title, file, previousPath: record?.image_path });
      toast.success(`${title} — ${manifestation} publicada.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Falha no upload.');
    }
  };

  return (
    <figure>
      <label
        htmlFor={inputId}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void handle(e.dataTransfer.files[0]); }}
        className={cn(
          'relative block aspect-[2/3] cursor-pointer overflow-hidden rounded-xl border transition-colors',
          record?.image_path ? 'border-gold/25 bg-plum-deep/60' : 'border-dashed border-line bg-plum-deep/40',
          drag && 'border-gold bg-gold/10',
          busy && 'pointer-events-none opacity-70',
        )}
        title={`Enviar arte ${manifestation} — ${title}`}
      >
        <CardThumb path={record?.image_path ?? null} alt={`${title} — ${manifestation}`} />
        <span className={cn(
          'absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-obsidian/70 px-2 py-1.5 text-[0.62rem] text-lavender backdrop-blur-sm transition-opacity',
          record?.image_path ? 'opacity-0 hover:opacity-100' : 'opacity-100',
        )}>
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImagePlus className="h-3 w-3" />}
          {busy ? 'Enviando…' : record?.image_path ? 'Substituir arte' : 'Enviar arte'}
        </span>
        <input
          id={inputId} type="file" accept="image/*" className="sr-only"
          disabled={busy}
          onChange={(e) => { void handle(e.target.files?.[0]); e.target.value = ''; }}
        />
      </label>
      <figcaption className="mt-1.5 flex items-center justify-between gap-1">
        <span className="t-caption capitalize text-lavender">{manifestation}</span>
        {record && <Badge variant={record.status === 'published' ? 'gold' : 'muted'}>{record.status}</Badge>}
      </figcaption>
    </figure>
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
                <CardSlot
                  key={kind}
                  energyId={arcana.id}
                  manifestation={kind}
                  title={arcana.name}
                  record={rec}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      {!rows.length && <EmptyState title="Nenhuma manifestação registrada" description="Clique num slot ou arraste uma arte para publicar." />}
      <p className="t-caption text-lavender/60">
        Envie imagens direto pelos slots (clique ou arraste) — o arquivo sobe para o bucket
        <code> editorial</code> em <code>energias/NN/feminina|masculina.ext</code> e o registro nasce publicado.
      </p>
    </div>
  );
}
