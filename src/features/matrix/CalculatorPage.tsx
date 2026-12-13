import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { arcanaById, arcanaRoman, computeNatalMatrix, parseBirthDate, type HouseCode } from '@domain/index';
import { persistMatrix } from './matrix-persistence';
import { useMatrix } from './matrix-context';
import { useAuth } from '@/features/auth/auth-context';
import { DateField } from '@/components/domain/DateField';
import { MatrixDiagram, MatrixHouseList } from '@/components/domain/MatrixDiagram';
import { HouseDetailPanel } from './HouseDetailPanel';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { trackEvent } from '@/lib/telemetry';
import { formatDateBR } from '@/lib/utils';

/**
 * Calculadora gratuita: data → matriz completa + roda com números visíveis.
 * A matriz inteira é exibida sem corte (não escondemos números p/ forçar compra).
 * Prévias sugeridas pelo mestre: essência E, personalidade A, bagagem kármica.
 */
export function CalculatorPage() {
  const { result, birthDateIso, calculate } = useMatrix();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [iso, setIso] = React.useState(birthDateIso ?? '');
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<HouseCode | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = calculate(iso);
    setError(res.error);
    if (!res.error) {
      trackEvent('matrix.calculated');
      setSelected('E');
      if (window.innerWidth < 1024) setSheetOpen(true);
      // persist versioned snapshot if a session is active (no-op for guests)
      void persistMatrix(iso, computeNatalMatrix(parseBirthDate(iso)));
    }
  };

  const onSelectHouse = (code: HouseCode) => {
    setSelected(code);
    if (window.innerWidth < 1024) setSheetOpen(true);
  };

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 py-8 lg:py-14">
      {/* Formulário compacto */}
      <section className="mx-auto max-w-2xl text-center">
        <p className="t-eyebrow text-gold">Cálculo gratuito</p>
        <h1 className="t-h1 mt-3 text-ivory">
          Descubra sua <em className="editorial-accent">matriz do destino</em>
        </h1>
        <p className="t-lead mt-4 text-lavender">
          Informe sua data de nascimento e visualize as 32 posições, a roda da vida
          e os três propósitos — cálculo determinístico, sem IA.
        </p>
        <form onSubmit={submit} className="mt-8 flex flex-col items-center gap-4" noValidate>
          <DateField
            id="birth-date"
            value={iso}
            onChange={setIso}
            error={error ?? undefined}
            required
          />
          <Button type="submit" size="lg" disabled={!iso}>
            Revelar minha matriz
            <Sparkles className="h-4 w-4" />
          </Button>
        </form>
        <p className="t-caption mt-3 text-lavender/70">
          A data não é enviada a serviços de análise nem fica em URLs públicas.
        </p>
      </section>

      {/* Resultado: mapa amplo + coluna de resumo */}
      <AnimatePresence>
        {result && (
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="mt-12 grid gap-8 lg:grid-cols-[1fr_22rem]"
            aria-label="Resultado da matriz"
          >
            <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="t-card text-ivory">Sua matriz</h2>
                {birthDateIso && (
                  <p className="t-caption text-lavender">Nascimento: {formatDateBR(birthDateIso)}</p>
                )}
              </div>
              <MatrixDiagram
                positions={result.positions}
                wheelIntervals={result.wheelIntervals}
                selectedHouse={selected}
                onSelectHouse={onSelectHouse}
                reveal
              />
              <p className="t-caption mt-3 text-center text-lavender">
                Toque em uma posição para ver detalhes. A lista completa está abaixo.
              </p>
            </div>

            {/* Coluna de resumo */}
            <div className="flex flex-col gap-5">
              <div className="rounded-2xl border border-line bg-plum-deep/60 p-5">
                <p className="t-eyebrow text-gold">Detalhe da posição</p>
                {selected ? (
                  <div className="mt-3">
                    <HouseDetailPanel code={selected} positions={result.positions} compact />
                  </div>
                ) : (
                  <p className="t-body mt-3 text-lavender">Selecione uma casa no mapa.</p>
                )}
              </div>

              {/* Prévias gratuitas: E, A, bagagem */}
              <div className="rounded-2xl border border-gold/25 bg-gold/5 p-5">
                <p className="t-eyebrow text-gold">Sua essência</p>
                <p className="t-h3 mt-2 text-ivory">
                  {arcanaRoman(result.positions.E)} — {arcanaById(result.positions.E).name}
                </p>
                <p className="t-caption mt-2 text-lavender">
                  Casa E · zona de conforto e verdadeira natureza.
                </p>
                <Button
                  className="mt-4 w-full"
                  onClick={() => navigate(user ? '/app/matriz' : '/cadastro')}
                >
                  {user ? 'Explorar no Meu Universo' : 'Criar conta para salvar'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                {!user && (
                  <p className="t-caption mt-2 text-center text-lavender/80">
                    O resultado é mantido durante o cadastro.{' '}
                    <Link to="/entrar" className="text-gold underline-offset-2 hover:underline">
                      Já tenho conta
                    </Link>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <PreviewCard label="Personalidade" code="A" value={result.positions.A} onClick={() => onSelectHouse('A')} />
                <PreviewCard label="Bagagem kármica" code="D" value={result.positions.D} onClick={() => onSelectHouse('D')} />
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Lista acessível das 32 posições */}
      {result && (
        <section className="mt-10 rounded-2xl border border-line bg-obsidian-sunken/60 p-4 sm:p-6">
          <h2 className="t-card mb-2 text-ivory">Todas as posições</h2>
          <MatrixHouseList positions={result.positions} selectedHouse={selected} onSelectHouse={onSelectHouse} />
        </section>
      )}

      {/* Sheet mobile com detalhe */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="p-5">
          <SheetHeader>
            <SheetTitle>Posição selecionada</SheetTitle>
          </SheetHeader>
          {selected && result && (
            <div className="mt-4">
              <HouseDetailPanel
                code={selected}
                positions={result.positions}
                onOpenReading={() => setSheetOpen(false)}
                compact
              />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function PreviewCard({ label, code, value, onClick }: { label: string; code: string; value: number; onClick: () => void }) {
  const arcana = arcanaById(value);
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-line bg-plum-deep/60 p-4 text-left transition-colors hover:border-gold/50 hover:bg-plum/50"
    >
      <p className="t-eyebrow text-[0.6rem] text-lavender">{label} · {code}</p>
      <p className="t-matrix-number mt-2 text-2xl text-gold">{value}</p>
      <p className="t-caption mt-1 text-ivory">{arcana.name}</p>
    </button>
  );
}
