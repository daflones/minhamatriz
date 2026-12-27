import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import {
  houseByCode,
  arcanaById,
  arcanaRoman,
  type HouseCode,
  type MatrixPositions,
} from '@domain/index';
import { Button } from '@/components/ui/button';
import { Badge, ContentPending } from '@/components/ui/feedback';
import { useHouseInterpretation } from '@/features/reading/content-service';
import { SectionBody } from '@/features/matrix/HouseReadingPage';
import { cn } from '@/lib/utils';

/** Prévia lateral: seções até "Dimensão comportamental" (inclusive). */
function previewSections(sections: { heading: string; text: string }[]) {
  const idx = sections.findIndex((s) => /comportamental/i.test(s.heading));
  const end = idx >= 0 ? idx + 1 : Math.min(4, sections.length);
  return sections.slice(0, end);
}

/**
 * Painel de detalhe da casa selecionada — mostra posição, energia,
 * função da casa e estado editorial (leitura publicada ou pendente).
 * Nunca gera texto: a leitura vem da base editorial revisada.
 */
export function HouseDetailPanel({
  code,
  positions,
  onOpenReading,
  compact,
  preview,
}: {
  code: HouseCode;
  positions: MatrixPositions;
  onOpenReading?: () => void;
  compact?: boolean;
  /** Prévia ampliada da interpretação — só na aba Números. */
  preview?: boolean;
}) {
  const navigate = useNavigate();
  const house = houseByCode(code);
  const arcanaId = positions[code];
  const arcana = arcanaById(arcanaId);
  const { data: interpretation, isLoading } = useHouseInterpretation(code, arcanaId);

  return (
    <div className={cn('flex flex-col gap-4', compact && 'gap-3')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="t-eyebrow text-lavender">Casa {code} · {house.label}</p>
          <h3 className="t-h3 mt-1 text-ivory">
            {arcanaRoman(arcanaId)} — {arcana.name}
          </h3>
        </div>
        <span className="t-matrix-number flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-plum text-2xl text-ivory">
          {arcanaId}
        </span>
      </div>

      <p className="t-caption text-gold">{arcana.essence}</p>
      <p className="t-body text-lavender">{house.meaning}</p>

      <Button
        variant="ghost"
        size="sm"
        className="self-start text-gold"
        onClick={() => navigate(`/app/arquetipos/${arcanaId}`)}
      >
        Conectar-se com esta energia
        <ArrowRight className="h-4 w-4" />
      </Button>

      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          <div className="h-4 w-3/4 animate-pulse rounded bg-plum/50" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-plum/50" />
        </div>
      ) : interpretation ? (
        <div className="flex flex-col gap-3">
          {interpretation.testFixture && (
            <Badge variant="gold">Conteúdo técnico de teste — não editorial</Badge>
          )}
          <h4 className="t-ui text-ivory">{interpretation.title}</h4>
          {interpretation.summary && (
            <p className="t-body text-lavender">{interpretation.summary}</p>
          )}
          {preview && previewSections(interpretation.sections).map((s) => (
            <div key={s.heading} className="flex flex-col gap-1">
              <p className="t-eyebrow text-gold">{s.heading}</p>
              <div className="t-body text-lavender"><SectionBody text={s.text} /></div>
            </div>
          ))}
          <Button
            variant="secondary"
            onClick={onOpenReading ?? (() => navigate(`/app/matriz/casa/${code}`))}
            className="mt-1 self-start"
          >
            <BookOpen className="h-4 w-4" />
            Abrir leitura completa
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <ContentPending
            title="Interpretação em preparação"
            description="A ficha completa desta posição está sendo escrita e revisada. Veja ao lado a referência simbólica da casa."
          />
          <Button
            variant="ghost"
            className="self-start text-gold"
            onClick={onOpenReading ?? (() => navigate(`/app/matriz/casa/${code}`))}
          >
            Ver referência da posição
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
