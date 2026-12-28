import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { arcanaById, arcanaRoman, computeNatalMatrix, parseBirthDate, type HouseCode } from '@domain/index';
import { persistMatrix, persistProfileInfo } from './matrix-persistence';
import { sparkCelebration } from '@/components/effects/effects';
import { useMatrix, type GenderOption } from './matrix-context';
import { useAuth } from '@/features/auth/auth-context';
import { DateField } from '@/components/domain/DateField';
import { MatrixDiagram, MatrixHouseList } from '@/components/domain/MatrixDiagram';
import { HouseDetailPanel } from './HouseDetailPanel';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { trackEvent } from '@/lib/telemetry';
import { formatDateBR } from '@/lib/utils';

const GENDERS: { value: GenderOption; label: string }[] = [
  { value: 'feminino', label: 'Feminino' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'outro', label: 'Outro' },
  { value: 'prefiro_nao_informar', label: 'Prefiro não informar' },
];

/**
 * Calculadora gratuita: nome + data + gênero → matriz completa + roda
 * com números visíveis. Gênero e nome não alteram cálculos — servem para
 * personalizar a experiência e atravessar o cadastro.
 * A matriz inteira é exibida sem corte (não escondemos números p/ forçar compra).
 * Prévias sugeridas pelo mestre: essência E, personalidade A, bagagem kármica.
 */
export function CalculatorPage() {
  const { result, birthDateIso, profile, calculate, setProfile } = useMatrix();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [iso, setIso] = React.useState(birthDateIso ?? '');
  const [fullName, setFullName] = React.useState(
    profile?.fullName ?? (user?.user_metadata?.display_name as string | undefined) ?? '',
  );
  const [gender, setGender] = React.useState<GenderOption | ''>(profile?.gender ?? '');
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<HouseCode | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = fullName.trim();
    if (!name) { setError('Informe seu nome completo.'); return; }
    if (!gender) { setError('Escolha como você se identifica.'); return; }
    const res = calculate(iso);
    setError(res.error);
    if (!res.error) {
      setProfile({ fullName: name, gender });
      trackEvent('matrix.calculated');
      sparkCelebration();
      setSelected('E');
      if (window.innerWidth < 1024) setSheetOpen(true);
      // persist versioned snapshot if a session is active (no-op for guests)
      void persistMatrix(iso, computeNatalMatrix(parseBirthDate(iso)));
      void persistProfileInfo(name, gender);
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
          Informe seu nome, data de nascimento e gênero para visualizar as
          32 posições, a roda da vida e os três propósitos — cálculo
          determinístico, sem IA.
        </p>
        <form onSubmit={submit} className="mx-auto mt-8 flex w-full max-w-md flex-col items-stretch gap-4 text-left" noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="full-name">
              Nome completo
              <span className="ml-1 text-gold" aria-hidden="true">*</span>
            </Label>
            <Input
              id="full-name"
              autoComplete="name"
              placeholder="Como você se apresenta"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <DateField
              id="birth-date"
              value={iso}
              onChange={setIso}
              required
            />
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="gender">
                Gênero
                <span className="ml-1 text-gold" aria-hidden="true">*</span>
              </Label>
              <select
                id="gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as GenderOption)}
                className="flex h-11 w-full rounded-lg border border-line-strong bg-obsidian-sunken px-4 py-2 t-body text-ivory transition-colors focus-visible:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              >
                <option value="" disabled>Selecione</option>
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </select>
            </div>
          </div>
          {error && (
            <p role="alert" className="t-caption text-destructive-foreground">{error}</p>
          )}
          <Button type="submit" size="lg" disabled={!iso || !fullName.trim() || !gender} className="self-center">
            Revelar minha matriz
            <Sparkles className="h-4 w-4" />
          </Button>
        </form>
        <p className="t-caption mt-3 text-lavender/70">
          Gênero não altera os cálculos — ajuda a personalizar sua experiência.
          Seus dados não vão a serviços de análise nem ficam em URLs públicas.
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
                <h2 className="t-card text-ivory">
                  {profile?.fullName ? `Matriz de ${profile.fullName.trim().split(/\s+/)[0]}` : 'Sua matriz'}
                </h2>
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

              {/* Conexão de Almas — cálculo gratuito dos nove pontos do vínculo */}
              <div className="rounded-2xl border border-line bg-plum-deep/60 p-5">
                <p className="t-eyebrow text-gold">Conexão de Almas</p>
                <p className="t-h3 mt-2 text-ivory">Você × outra pessoa</p>
                <p className="t-caption mt-2 text-lavender">
                  Sobreponha sua matriz à de alguém especial — os nove pontos do
                  vínculo são calculados gratuitamente.
                </p>
                <Button
                  className="mt-4 w-full"
                  variant="outline"
                  onClick={() => navigate(user ? '/app/conexoes' : '/cadastro')}
                >
                  {user ? 'Criar uma conexão' : 'Criar conta para continuar'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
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
