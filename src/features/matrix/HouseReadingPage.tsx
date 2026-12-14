import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  houseByCode, arcanaById, arcanaRoman, HOUSE_CODES, type HouseCode,
} from '@domain/index';
import { useMatrix } from './matrix-context';
import { useHouseInterpretation } from '@/features/reading/content-service';
import { Gate } from '@/features/commerce/Gate';
import { Button } from '@/components/ui/button';
import { Badge, ContentPending, ErrorState, CentelhaLoading } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import { EmptyState } from '@/components/ui/feedback';

const order = HOUSE_CODES;

export function HouseReadingPage() {
  const { code } = useParams<{ code: string }>();
  const { result } = useMatrix();
  const navigate = useNavigate();

  if (!result) {
    return (
      <EmptyState
        title="Calcule sua matriz primeiro"
        action={<Button asChild><Link to="/calcular">Calcular</Link></Button>}
      />
    );
  }

  let house;
  try {
    house = houseByCode(code ?? '');
  } catch {
    return <ErrorState title="Posição desconhecida" description="Este código de casa não existe na metodologia." />;
  }
  const houseCode = house.code;
  const arcanaId = result.positions[houseCode];
  const arcana = arcanaById(arcanaId);
  return (
    <Gate
      feature="matrix.full"
      productId="matriz"
      title={`A leitura completa de ${house.label}`}
      description={`Sua casa ${houseCode} carrega a energia ${arcanaRoman(arcanaId)} — ${arcana.name}. A interpretação posicional completa faz parte da Minha Matriz Completa.`}
    >
      <HouseReadingBody
      houseCode={houseCode}
      arcanaId={arcanaId}
      arcanaName={arcana.name}
      onPrev={() => navigate(`/app/matriz/casa/${order[(order.indexOf(houseCode) + 31) % 32]}`)}
      onNext={() => navigate(`/app/matriz/casa/${order[(order.indexOf(houseCode) + 1) % 32]}`)}
    />
    </Gate>
  );
}

function HouseReadingBody({
  houseCode, arcanaId, arcanaName, onPrev, onNext,
}: {
  houseCode: HouseCode;
  arcanaId: number;
  arcanaName: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  const house = houseByCode(houseCode);
  const { data, isLoading, isError, refetch } = useHouseInterpretation(houseCode, arcanaId);
  const idx = order.indexOf(houseCode);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <nav className="flex items-center justify-between" aria-label="Navegação entre casas">
        <Button variant="ghost" size="sm" onClick={onPrev}>
          <ArrowLeft className="h-4 w-4" /> {order[(idx + 31) % 32]}
        </Button>
        <Button variant="ghost" size="sm" onClick={onNext}>
          {order[(idx + 1) % 32]} <ArrowRight className="h-4 w-4" />
        </Button>
      </nav>

      <header className="flex flex-col gap-3">
        <p className="t-eyebrow text-lavender">Casa {houseCode} · {house.label}</p>
        <h1 className="t-h1 text-ivory">
          {arcanaRoman(arcanaId)} — {arcanaName}
        </h1>
        <p className="t-caption text-gold">{arcanaById(arcanaId).essence}</p>
        <p className="t-lead text-lavender">{house.meaning}</p>
        <Button variant="ghost" size="sm" className="self-start text-gold" asChild>
          <Link to={`/app/arquetipos/${arcanaId}`}>
            Conectar-se com esta energia
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </header>
      <Separator />

      {isLoading && (
        <CentelhaLoading message="Abrindo sua leitura…"/>
      )}

      {isError && (
        <ErrorState
          description="Não foi possível carregar a leitura agora."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && !data && (
        <ContentPending
          description={
            `A ficha “${house.label} × ${arcanaName}” está em preparação pela equipe editorial. ` +
            'Quando publicada, esta página mostrará significado central, dimensões espiritual e ' +
            'psicológica, expressões luminosa e em sombra, padrões, aprendizado e perguntas.'
          }
        />
      )}

      {data && (
        <div className="prose-reading text-ivory">
          {data.testFixture && (
            <Badge variant="gold">Conteúdo técnico de teste — não editorial</Badge>
          )}
          <h2 className="t-h2">{data.title}</h2>
          {data.summary && <p className="t-lead text-lavender">{data.summary}</p>}
          {data.sections.map((s) => (
            <section key={s.heading}>
              <h3 className="t-card">{s.heading}</h3>
              <p>{s.text}</p>
            </section>
          ))}
          {data.sections.length === 0 && data.bodyMarkdown && <p className="whitespace-pre-wrap">{data.bodyMarkdown}</p>}
        </div>
      )}
    </article>
  );
}
