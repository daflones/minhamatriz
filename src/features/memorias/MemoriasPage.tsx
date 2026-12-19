import { Link } from 'react-router-dom';
import { Grid3x3, TriangleAlert } from 'lucide-react';
import {
  arcanaById, arcanaRoman, findIndividualProgram, INDIVIDUAL_KARMIC_PROGRAMS,
  karmicKeyString,
} from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import catalog from '@/data/karmic-programs.json';
import { supabase } from '@/lib/supabase';
import { MemoryPortal } from '@/components/geometria';
import { Gate } from '@/features/commerce/Gate';
import { useQuery } from '@tanstack/react-query';

/**
 * Memórias da Alma — a chave J–S–D resolve o programa kármico individual.
 * Narrativa do catálogo expandido aprovado (metodologia, fonte §8 do mestre).
 * Arquetípico: possibilidades de identificação, nunca sentenças.
 */

interface EditorialProgram {
  code: string;
  title_pt: string;
  editorial: {
    past_life_narrative: string;
    childhood: string;
    relationships_and_career: string;
    negative: string;
    positive: string;
    transmutation: string;
  };
  /** Camada expandida (lotes v0.8+): seções adicionais aprovadas. */
  expansion?: { heading: string; text: string }[];
}

const editorialByCode = new Map<string, EditorialProgram>(
  (catalog.programs as EditorialProgram[]).map((p) => [p.code, p]),
);

/**      (   ). */
function usePublishedProgram(codeString: string) {
  return useQuery({
    queryKey: ['karmic-program', codeString],
    staleTime: 60_000,
    queryFn: async (): Promise<EditorialProgram | null> => {
      if (!supabase || !codeString) return null;
      const { data, error } = await supabase
        .from('karmic_program_content')
        .select('title, body')
        .eq('code_string', codeString)
        .eq('scope', 'individual')
        .eq('status', 'published')
        .eq('locale', 'pt-BR')
        .order('revision', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error || !data) return null;
      const body = data.body as Record<string, string> & { sections?: { heading: string; text: string }[] };
      return {
        code: codeString,
        title_pt: data.title,
        editorial: {
          past_life_narrative: body.past_life_narrative ?? '',
          childhood: body.childhood ?? '',
          relationships_and_career: body.relationships_and_career ?? '',
          negative: body.negative ?? '',
          positive: body.positive ?? '',
          transmutation: body.transmutation ?? '',
        },
        expansion: body.sections ?? undefined,
      };
    },
  });
}

export function MemoriasPage() {
  const { result } = useMatrix();

  if (!result) {
    return (
      <EmptyState
        icon={<Grid3x3 className="h-8 w-8" />}
        title="Calcule sua matriz para revelar suas memórias"
        action={<Button asChild><Link to="/calcular">Calcular</Link></Button>}
      />
    );
  }

  const [j, s, d] = result.karmicKey;
  const keyString = karmicKeyString(result.karmicKey);
  const program = findIndividualProgram(result.karmicKey);
  const published = usePublishedProgram(keyString);
  const editorial = published.data ?? editorialByCode.get(keyString);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="relative">
        <MemoryPortal size={140} intensity={0.75} className="absolute -top-6 right-0 opacity-80" />
        <p className="t-eyebrow text-gold">Memórias da Alma</p>
        <h1 className="t-h1 mt-2 text-ivory">Sua bagagem kármica</h1>
        <p className="t-caption mt-2 text-lavender">
          Chave J–S–D: <strong className="text-gold">{keyString}</strong> — ordenada por convenção homologada.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {([['J', j], ['S', s], ['D', d]] as const).map(([code, v]) => (
          <div key={code} className="rounded-xl border border-line bg-plum-deep/60 p-4 text-center" data-tilt={4}>
            <p className="t-eyebrow text-lavender">Casa {code}</p>
            <p className="t-matrix-number mt-2 text-3xl text-gold">{v}</p>
            <p className="t-caption mt-1 text-ivory">{arcanaRoman(v)} — {arcanaById(v).name}</p>
          </div>
        ))}
      </div>

      {program && editorial ? (
        <Gate
          feature="karma.full"
          productId="memorias_alma"
          title={`Memórias da Alma — ${program.title}`}
          description="Seu programa kármico está identificado. A experiência completa — memória simbólica, infância, luz e sombra, transmutação — está disponível como aprofundamento avulso ou dentro da Minha Essência."
        >
        <article className="flex flex-col gap-5 rounded-2xl border border-line bg-plum-deep/60 p-6" data-tilt={3} data-reveal="80">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">Programa {keyString}</Badge>
            <Badge variant="muted">Catálogo individual</Badge>
          </div>
          <h2 className="t-h2 text-ivory">{program.title}</h2>

          <EditorialSection title="Memória simbólica" text={editorial.editorial.past_life_narrative} />
          <EditorialSection title="Na infância" text={editorial.editorial.childhood} />
          <EditorialSection title="Amor e trabalho" text={editorial.editorial.relationships_and_career} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-obsidian-sunken/60 p-4" data-tilt={3}>
              <p className="t-eyebrow mb-2 text-lavender">Em sombra, pode…</p>
              <p className="t-body text-lavender">{editorial.editorial.negative}</p>
            </div>
            <div className="rounded-xl border border-gold/25 bg-gold/5 p-4" data-tilt={4}>
              <p className="t-eyebrow mb-2 text-gold">Em luz, tende a…</p>
              <p className="t-body text-ivory">{editorial.editorial.positive}</p>
            </div>
          </div>

          <Separator />
          <EditorialSection title="Transmutação" text={editorial.editorial.transmutation} />

          {editorial.expansion && editorial.expansion.length > 0 && (
            <>
              <Separator />
              <p className="t-eyebrow text-gold">Expansão editorial</p>
              {editorial.expansion.map((s) => (
                <EditorialSection key={s.heading} title={s.heading} text={s.text} />
              ))}
            </>
          )}
        </article>
        </Gate>
      ) : program ? (
        <article className="flex flex-col gap-4 rounded-2xl border border-line bg-plum-deep/60 p-6" data-tilt={3}>
          <Badge variant="gold" className="self-start">Programa {keyString}</Badge>
          <h2 className="t-h2 text-ivory">{program.title}</h2>
          <p className="t-body text-lavender">
            A narrativa expandida deste programa está em revisão editorial e será
            publicada em breve.
          </p>
        </article>
      ) : (
        <EmptyState
          title="Programa não localizado"
          description={`A combinação ${keyString} não consta nos ${INDIVIDUAL_KARMIC_PROGRAMS.length} programas individuais.`}
        />
      )}

      <aside className="flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 p-4" role="note">
        <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
        <p className="t-caption text-lavender">
          Conteúdo simbólico e arquetípico — possibilidades de identificação, não
          sentenças sobre quem você é ou o que acontecerá. Não é terapia,
          diagnóstico clínico nem previsão de eventos. Fonte: catálogo metodológico
          expandido ({catalog.version}, {INDIVIDUAL_KARMIC_PROGRAMS.length} programas individuais).
        </p>
      </aside>
    </div>
  );
}

function EditorialSection({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="t-eyebrow mb-1 text-gold">{title}</p>
      <p className="t-body text-lavender">{text}</p>
    </div>
  );
}
