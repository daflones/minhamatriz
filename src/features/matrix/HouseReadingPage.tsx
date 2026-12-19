import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import {
  houseByCode, arcanaById, arcanaRoman, HOUSE_CODES, type HouseCode,
} from '@domain/index';
import { useMatrix } from './matrix-context';
import { useHouseInterpretation } from '@/features/reading/content-service';
import { StaggerWords, TiltCard } from '@/components/effects/effects';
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
  const [openSection, setOpenSection] = React.useState(0);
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
          <StaggerWords>{arcanaRoman(arcanaId)} — {arcanaName}</StaggerWords>
        </h1>
        <p className="t-caption text-gold">{arcanaById(arcanaId).essence}</p>
        <p className="t-lead text-lavender">{house.meaning}</p>
        <Button variant="ghost" size="sm" className="mm-link-slide self-start text-gold" asChild>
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
        <div className="prose-reading mm-drop-cap mm-reading-flow text-ivory">
          {data.testFixture && (
            <Badge variant="gold">Conteúdo técnico de teste — não editorial</Badge>
          )}
          <TiltCard className="mm-reading-title" max={5}>
            <h2 className="mm-reading-title-text"><StaggerWords>{data.title}</StaggerWords></h2>
          </TiltCard>
          {data.summary && <p className="t-lead text-lavender">{data.summary}</p>}
          <div className="mm-reading-panel rounded-2xl border border-line bg-plum-deep/60 p-6 sm:p-8" data-tilt={3}>
            {orderSections(data.sections).map((s, i) => (
              <section key={s.heading} className={`mm-reading-acc${openSection === i ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="mm-reading-acc-head"
                  aria-expanded={openSection === i}
                  onClick={() => setOpenSection(openSection === i ? -1 : i)}
                >
                  <span className="t-eyebrow text-gold">{displayHeading(s.heading)}</span>
                  <ChevronDown className="mm-reading-acc-icon h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
                {openSection === i && (
                  <div className="mm-reading-acc-body t-body text-lavender">
                    <SectionBody text={s.text} />
                  </div>
                )}
              </section>
            ))}
            {data.sections.length === 0 && data.bodyMarkdown && <SectionBody text={data.bodyMarkdown} />}
          </div>
        </div>
      )}
    </article>
  );
}

/* Ordem editorial das seções da ficha de casa. */
const SECTION_ORDER: RegExp[] = [
  /significado central/,
  /positivo/,
  /negativo/,
  /comportamental|experiencia/,
  /aprendiz|transmut/,
  /psicolog|emocional/,
  /padro|cren/,
  /espiritual/,
  /pergunta|reflex/,
  /cruzamento/,
];

function orderSections(sections: { heading: string; text: string }[]) {
  return [...sections]
    .map((s, i) => {
      const h = normTxt(s.heading);
      const rank = SECTION_ORDER.findIndex((re) => re.test(h));
      return { s, rank: rank === -1 ? SECTION_ORDER.length : rank, i };
    })
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((x) => x.s);
}

const normTxt = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const displayHeading = (s: string) => s.replace(/\s+poss[ií]veis$/i, '');

/* Renderiza o texto de uma seção da ficha: parágrafos, **negrito**, *itálico*,
   listas "- "/"* ", subtítulos ###/#### e tabelas markdown "| a | b |" */
function renderInline(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\u201c[^\u201d]+\u201d)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-medium text-ivory">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('\u201c') && part.endsWith('\u201d')) {
      return <span key={i} className="mm-say">{part}</span>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

/* Parágrafo com termos "**Citrino:** texto" vira lista de definições com o termo em dourado. */
function renderPara(t: string, key: number): React.ReactNode {
  const segs = t.split(/(\*\*[^*]+?:\*\*)/g);
  if (!segs.some((s) => /^\*\*[^*]+?:\*\*$/.test(s))) return <p key={key}>{renderInline(t)}</p>;
  const rows: { term: string; body: string }[] = [];
  let lead = '';
  for (const s of segs) {
    const m = s.match(/^\*\*([^*]+?):\*\*$/);
    if (m) rows.push({ term: m[1]!, body: '' });
    else if (rows.length) rows[rows.length - 1]!.body += s;
    else lead += s;
  }
  return (
    <div key={key} className="mm-def-list">
      {lead.trim() && <p>{renderInline(lead.trim())}</p>}
      {rows.map((r, i) => (
        <p key={i} className="mm-def-row">
          <strong className="mm-def-term">{r.term}</strong>
          {r.body.trim() && <span> {renderInline(r.body.trim())}</span>}
        </p>
      ))}
    </div>
  );
}

function splitRow(line: string): string[] {
  return line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
}

export function SectionBody({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  let list: string[] | null = null;
  let olist: string[] | null = null;
  let para: string[] = [];
  let quote: string[] | null = null;
  let table: string[][] | null = null;
  const flush = () => {
    if (quote?.length) {
      nodes.push(<blockquote key={nodes.length} className="mm-quote-block">{quote.map((q, j) => <p key={j}>{renderInline(q)}</p>)}</blockquote>);
      quote = null;
    }
    if (olist?.length) {
      const items = olist;
      nodes.push(<ol key={nodes.length} className="mm-md-ol">{items.map((li, j) => <li key={j}>{renderInline(li)}</li>)}</ol>);
      olist = null;
    }
    if (table) {
      const [head, ...bodyRows] = table;
      nodes.push(
        <div key={nodes.length} className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>{head.map((c, j) => <th key={j} className="t-caption border-b border-line pb-2 pr-4 text-gold">{renderInline(c)}</th>)}</tr>
            </thead>
            <tbody>
              {bodyRows.map((r, j) => (
                <tr key={j}>{r.map((c, k) => <td key={k} className="border-b border-line/50 py-2 pr-4 align-top">{renderInline(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      table = null;
    }
    if (list?.length) {
      const items = list;
      nodes.push(<ul key={nodes.length} className="mm-md-ul">{items.map((li, j) => <li key={j}>{renderInline(li)}</li>)}</ul>);
      list = null;
    }
    if (para.length) {
      const t = para.join(' ');
      nodes.push(renderPara(t, nodes.length));
      para = [];
    }
  };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const head = line.match(/^#{2,4}\s+(.+)$/);
    if (head) {
      flush();
      nodes.push(<h4 key={nodes.length} className="mm-md-h4">{renderInline(head[1])}</h4>);
      continue;
    }
    if (line.startsWith('|')) {
      if (para.length || list || olist || quote) flush();
      // linha separadora |---|---| não entra como dado
      if (!/^\|[\s:|-]+\|$/.test(line)) (table ??= []).push(splitRow(line));
      continue;
    }
    if (table) flush();
    if (line.startsWith('> ')) {
      if (para.length || list || olist) flush();
      (quote ??= []).push(line.slice(2));
      continue;
    }
    if (quote) flush();
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (para.length) flush();
      (list ??= []).push(line.slice(2));
      continue;
    }
    const num = line.match(/^\d+\.\s+(.+)$/);
    if (num) {
      if (para.length) flush();
      (olist ??= []).push(num[1]);
      continue;
    }
    if (list || olist) flush();
    para.push(line);
  }
  flush();
  return <div className="flex flex-col gap-3">{nodes}</div>;
}
