import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { arcanaById, arcanaRoman, computeNatalMatrix, computePrimary, computeWheelIntervals, findJointProgram, jointResult, karmicArcanaNames, karmicKeyString, parseBirthDate, RELATION_TYPES, type HouseCode, type JointMatrixResult, type RelationType } from '@domain/index';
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
type CalcMode = 'matriz' | 'conexao';

interface JointPreview {
  joint: JointMatrixResult;
  myName: string;
  otherName: string;
  relation: RelationType;
  myIso: string;
  otherIso: string;
}

export function CalculatorPage() {
  const { result, birthDateIso, profile, calculate, setProfile } = useMatrix();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = React.useState<CalcMode>('matriz');
  const [iso, setIso] = React.useState(birthDateIso ?? '');
  const [fullName, setFullName] = React.useState(
    profile?.fullName ?? (user?.user_metadata?.display_name as string | undefined) ?? '',
  );
  const [gender, setGender] = React.useState<GenderOption | ''>(profile?.gender ?? '');
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<HouseCode | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [joint, setJoint] = React.useState<JointPreview | null>(null);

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
      {/* Seletor: matriz individual ou conexão de almas */}
      <section className="mx-auto max-w-2xl text-center">
        <p className="t-eyebrow text-gold">Cálculo gratuito</p>
        <div className="mt-5 inline-flex rounded-full border border-line bg-obsidian-sunken/70 p-1" role="tablist" aria-label="Tipo de cálculo">
          {([
            ['matriz', 'Minha matriz'],
            ['conexao', 'Conexão de Almas'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={`rounded-full px-5 py-2 t-ui transition-colors ${
                mode === value ? 'bg-gold/15 text-gold' : 'text-lavender hover:text-ivory'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'matriz' ? (
          <>
            <h1 className="t-h1 mt-4 text-ivory">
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
          </>
        ) : (
          <>
            <h1 className="t-h1 mt-4 text-ivory">
              Descubra a <em className="editorial-accent">conexão de almas</em>
            </h1>
            <p className="t-lead mt-4 text-lavender">
              Informe os dados dos dois e o tipo de vínculo para sobrepor as
              matrizes — os nove pontos, a roda e as 32 posições da conexão são
              calculados gratuitamente, sem IA.
            </p>
            <JointForm onCalculated={setJoint} />
          </>
        )}
      </section>

      {/* Resultado: matriz individual */}
      {mode === 'matriz' && (
      <>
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

              <div className="grid grid-cols-2 gap-3">
                <PreviewCard label="Personalidade" code="A" value={result.positions.A} onClick={() => onSelectHouse('A')} />
                <PreviewCard label="Bagagem kármica" code="D" value={result.positions.D} onClick={() => onSelectHouse('D')} />
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Lista acessível das 32 posições — matriz individual */}
      {result && (
        <section className="mt-10 rounded-2xl border border-line bg-obsidian-sunken/60 p-4 sm:p-6">
          <h2 className="t-card mb-2 text-ivory">Todas as posições</h2>
          <MatrixHouseList positions={result.positions} selectedHouse={selected} onSelectHouse={onSelectHouse} />
        </section>
      )}
      </>
      )}

      {/* Resultado: conexão de almas — mesmo layout da matriz individual */}
      {mode === 'conexao' && joint && (
        <JointResult
          data={joint}
          user={!!user}
          selected={selected}
          onSelectHouse={onSelectHouse}
        />
      )}

      {/* Sheet mobile com detalhe */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="p-5">
          <SheetHeader>
            <SheetTitle>Posição selecionada</SheetTitle>
          </SheetHeader>
          {selected && (mode === 'conexao' ? joint?.joint.positions : result?.positions) && (
            <div className="mt-4">
              {mode === 'conexao' && joint ? (
                CONNECTION_CODES.includes(selected) ? (
                  <JointDetailPanel code={selected} positions={joint.joint.positions} user={!!user} />
                ) : null
              ) : (
                <HouseDetailPanel
                  code={selected}
                  positions={result!.positions}
                  onOpenReading={() => setSheetOpen(false)}
                  compact
                />
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Posições da conexão com núcleo editorial em relationship_cores —
 *  rótulos e significados do vínculo (não da matriz individual). */
const CONNECTION_HOUSES: ReadonlyArray<{ code: HouseCode; label: string; meaning: string }> = [
  { code: 'E', label: 'Essência do vínculo', meaning: 'A energia central da relação — o que sustenta o vínculo no íntimo.' },
  { code: 'A', label: 'Retrato em conjunto', meaning: 'Como a conexão aparece para o mundo e para as pessoas ao redor.' },
  { code: 'B', label: 'Essência superior', meaning: 'O potencial mais elevado do vínculo — o que ele pode alcançar.' },
  { code: 'W', label: 'Céu do vínculo', meaning: 'Saberes e habilidades que a relação traz de experiências anteriores.' },
  { code: 'K', label: 'Terra do vínculo', meaning: 'O talento e o dom predominante da conexão.' },
  { code: 'J', label: 'Carma relacional', meaning: 'O padrão de amor e vínculo que se repete dentro da relação.' },
  { code: 'S', label: 'Bagagem kármica', meaning: 'Padrões e lições kármicas compartilhados pelo casal.' },
  { code: 'D', label: 'Bagagem do vínculo', meaning: 'O que cada um carrega de histórias e pendências para dentro da conexão.' },
  { code: 'AMOR', label: 'Canal relacional', meaning: 'O centro do canal amoroso da conexão.' },
  { code: 'R', label: 'Interseção', meaning: 'Onde amor e recursos se encontram na vida do vínculo.' },
  { code: 'M', label: 'Como gastávamos juntos', meaning: 'A dinâmica compartilhada de gastos, sustento e abundância.' },
  { code: 'DINHEIRO', label: 'Canal material', meaning: 'O centro do canal financeiro da conexão.' },
  { code: 'Y', label: 'Recursos', meaning: 'Os recursos e a prosperidade material do vínculo.' },
];

const CONNECTION_CODES = CONNECTION_HOUSES.map((h) => h.code);
const CONNECTION_LABEL = new Map(CONNECTION_HOUSES.map((h) => [h.code, h.label]));
const connectionLabel = (code: HouseCode) => CONNECTION_LABEL.get(code) ?? '';

/** Nove pontos da matriz conjunta — mesmos rótulos de /app/conexoes. */
const JOINT_POINTS = [
  ['E', 'Essência do vínculo'], ['A', 'Retrato em conjunto'], ['B', 'Essência superior'],
  ['W', 'Céu do vínculo'], ['K', 'Terra do vínculo'], ['AMOR', 'Canal relacional'],
  ['R', 'Interseção'], ['DINHEIRO', 'Canal material'], ['Y', 'Recursos'],
] as const;

/** Formulário da Conexão de Almas: dados dos dois + tipo de vínculo. */
function JointForm({ onCalculated }: { onCalculated: (j: JointPreview) => void }) {
  const { birthDateIso, profile } = useMatrix();
  const [myName, setMyName] = React.useState(profile?.fullName ?? '');
  const [myIso, setMyIso] = React.useState(birthDateIso ?? '');
  const [otherName, setOtherName] = React.useState('');
  const [otherIso, setOtherIso] = React.useState('');
  const [relation, setRelation] = React.useState<RelationType>('romantic');
  const [error, setError] = React.useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myName.trim()) { setError('Informe o seu nome.'); return; }
    if (!otherName.trim()) { setError('Informe o nome da outra pessoa.'); return; }
    try {
      const joint = jointResult(
        computePrimary(parseBirthDate(myIso)),
        computePrimary(parseBirthDate(otherIso)),
      );
      setError(null);
      onCalculated({
        joint,
        myName: myName.trim(),
        otherName: otherName.trim(),
        relation,
        myIso,
        otherIso,
      });
      trackEvent('matrix.calculated');
      sparkCelebration();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verifique as datas informadas.');
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto mt-8 flex w-full max-w-2xl flex-col items-stretch gap-5 text-left" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="flex flex-col gap-3 rounded-xl border border-line bg-obsidian-sunken/50 p-4">
          <legend className="t-eyebrow px-1 text-gold">Você</legend>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="joint-my-name">Nome</Label>
            <Input
              id="joint-my-name"
              autoComplete="name"
              placeholder="Como você se apresenta"
              value={myName}
              onChange={(e) => setMyName(e.target.value)}
            />
          </div>
          <DateField id="joint-my-date" label="Data de nascimento" value={myIso} onChange={setMyIso} required />
        </fieldset>
        <fieldset className="flex flex-col gap-3 rounded-xl border border-line bg-obsidian-sunken/50 p-4">
          <legend className="t-eyebrow px-1 text-gold">Outra pessoa</legend>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="joint-other-name">Nome ou iniciais</Label>
            <Input
              id="joint-other-name"
              placeholder="Nome ou apelido"
              value={otherName}
              onChange={(e) => setOtherName(e.target.value)}
            />
          </div>
          <DateField id="joint-other-date" label="Data de nascimento" value={otherIso} onChange={setOtherIso} required />
        </fieldset>
      </div>
      <div className="flex flex-col gap-1.5 sm:max-w-xs">
        <Label htmlFor="joint-relation">Tipo de vínculo</Label>
        <select
          id="joint-relation"
          value={relation}
          onChange={(e) => setRelation(e.target.value as RelationType)}
          className="flex h-11 w-full rounded-lg border border-line-strong bg-obsidian-sunken px-4 py-2 t-body text-ivory transition-colors focus-visible:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
        >
          {RELATION_TYPES.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert" className="t-caption text-destructive-foreground">{error}</p>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={!myIso || !otherIso || !myName.trim() || !otherName.trim()}
        className="self-center"
      >
        Revelar a conexão
        <Sparkles className="h-4 w-4" />
      </Button>
      <p className="t-caption text-center text-lavender/70">
        Os cálculos são determinísticos e não usam IA. Seus dados não vão a
        serviços de análise nem ficam em URLs públicas.
      </p>
    </form>
  );
}

/** Resultado da conexão: mesmo layout da matriz individual — diagrama,
 *  detalhe por posição, lista completa e CTA para salvar/ler. */
function JointResult({ data, user, selected, onSelectHouse }: {
  data: JointPreview;
  user: boolean;
  selected: HouseCode | null;
  onSelectHouse: (code: HouseCode) => void;
}) {
  const navigate = useNavigate();
  const { joint, myName, otherName, myIso, otherIso } = data;
  const relationLabel = RELATION_TYPES.find((r) => r.id === data.relation)?.label ?? '';
  // Só as 13 posições com núcleo de conexão são selecionáveis — as demais
  // casas da matriz conjunta não têm nomenclatura/edição do vínculo.
  const jointSelected = selected && CONNECTION_CODES.includes(selected) ? selected : null;
  const jointProgram = findJointProgram(joint.karmicKey);
  const karmicNames = karmicArcanaNames(joint.karmicKey);
  const onSelectJointHouse = (code: HouseCode) => {
    if (CONNECTION_CODES.includes(code)) onSelectHouse(code);
  };

  return (
    <>
      <AnimatePresence>
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12 grid gap-8 lg:grid-cols-[1fr_22rem]"
          aria-label="Resultado da conexão"
        >
          <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="t-card text-ivory">
                Conexão: {myName.split(/\s+/)[0]} × {otherName.split(/\s+/)[0]}
              </h2>
              <p className="t-caption text-lavender">
                {relationLabel} · {formatDateBR(myIso)} × {formatDateBR(otherIso)}
              </p>
            </div>
            <MatrixDiagram
              positions={joint.positions}
              wheelIntervals={computeWheelIntervals(joint.positions)}
              selectedHouse={jointSelected}
              onSelectHouse={onSelectJointHouse}
              labelFor={connectionLabel}
              reveal
            />
            <p className="t-caption mt-3 text-center text-lavender">
              Toque em uma posição para ver detalhes. A lista completa está abaixo.
            </p>
          </div>

          <div className="flex flex-col gap-5">
            <div className="rounded-2xl border border-line bg-plum-deep/60 p-5">
              <p className="t-eyebrow text-gold">Detalhe da posição</p>
              {jointSelected ? (
                <div className="mt-3">
                  <JointDetailPanel code={jointSelected} positions={joint.positions} user={user} />
                </div>
              ) : (
                <p className="t-body mt-3 text-lavender">Selecione uma posição do vínculo no mapa.</p>
              )}
            </div>

            {/* Bagagem kármica compartilhada — destaque do vínculo */}
            <div className="rounded-2xl border border-gold/50 bg-gradient-to-b from-gold/15 to-gold/5 p-5">
              <p className="t-eyebrow text-gold">Bagagem kármica compartilhada</p>
              <p className="t-h3 mt-2 text-ivory">
                {jointProgram?.title || `Programa conjunto ${karmicKeyString(joint.karmicKey)}`}
              </p>
              <p className="t-matrix-number mt-2 text-2xl text-gold">
                Chave {karmicKeyString(joint.karmicKey)}
              </p>
              <p className="t-caption mt-2 text-lavender">
                Tríade do vínculo: {karmicNames[0]} → {karmicNames[1]} → {karmicNames[2]}
              </p>
              <p className="t-caption mt-3 text-lavender/80">
                O programa que os dois carregam juntos — a leitura completa está na Conexão de Almas.
              </p>
            </div>

            {/* Nove pontos do vínculo */}
            <div className="rounded-2xl border border-gold/25 bg-gold/5 p-5">
              <p className="t-eyebrow text-gold">Nove pontos do vínculo</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {JOINT_POINTS.map(([key, label]) => (
                  <div key={key} className="rounded-lg border border-line bg-obsidian-sunken/60 p-2 text-center">
                    <p className="t-caption text-[0.55rem] leading-tight text-lavender">{label}</p>
                    <p className="t-matrix-number mt-1 text-lg text-gold">{joint.positions[key]}</p>
                  </div>
                ))}
              </div>
              <Button
                className="mt-4 w-full"
                onClick={() => navigate(user ? '/app/conexoes' : '/cadastro')}
              >
                {user ? 'Salvar esta conexão' : 'Criar conta para salvar e ler'}
                <ArrowRight className="h-4 w-4" />
              </Button>
              {!user && (
                <p className="t-caption mt-2 text-center text-lavender/80">
                  O vínculo é mantido durante o cadastro.{' '}
                  <Link to="/entrar" className="text-gold underline-offset-2 hover:underline">
                    Já tenho conta
                  </Link>
                </p>
              )}
            </div>
          </div>
        </motion.section>
      </AnimatePresence>

      <section className="mt-10 rounded-2xl border border-line bg-obsidian-sunken/60 p-4 sm:p-6">
        <h2 className="t-card mb-2 text-ivory">Posições do vínculo</h2>
        <MatrixHouseList
          positions={joint.positions}
          selectedHouse={jointSelected}
          onSelectHouse={onSelectJointHouse}
          codes={CONNECTION_CODES}
          labelFor={connectionLabel}
        />
      </section>
    </>
  );
}

/** Painel de detalhe de uma posição do vínculo: nomenclatura e significado
 *  da conexão (não da matriz individual) + energia. Sem interpretação
 *  editorial — essa fica na conta, como aquisição. */
function JointDetailPanel({ code, positions, user }: { code: HouseCode; positions: JointMatrixResult['positions']; user: boolean }) {
  const navigate = useNavigate();
  const house = CONNECTION_HOUSES.find((h) => h.code === code);
  const arcanaId = positions[code];
  const arcana = arcanaById(arcanaId);
  if (!house) return null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="t-eyebrow text-lavender">Posição {code} · {house.label}</p>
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
        className="mt-1 self-start"
        onClick={() => navigate(user ? '/app/conexoes' : '/cadastro')}
      >
        {user ? 'Ler a interpretação do vínculo' : 'Criar conta para ler o vínculo'}
        <ArrowRight className="h-4 w-4" />
      </Button>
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
