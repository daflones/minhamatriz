import * as React from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock3, Loader2, PenLine, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/feedback';
import { StaggerWords, sparkCelebration } from '@/components/effects/effects';
import {
  BIO_SECTIONS, FREE_STORY_ID, FREE_STORY_TITLE, FREE_STORY_DESC,
  EVENT_CATEGORIES,
} from './questionnaire';
import {
  useBiography, useSaveAnswer, useSaveEvents, useDeleteEvent,
  useBiographyAssist, useCompleteBiography, type BioAssistResult,
} from './biography-service';

type Step =
  | { kind: 'intro' }
  | { kind: 'section'; index: number }
  | { kind: 'story' }
  | { kind: 'timeline' }
  | { kind: 'followups' }
  | { kind: 'review' };

const STEPS: Step[] = [
  { kind: 'intro' },
  ...BIO_SECTIONS.map((_, index) => ({ kind: 'section', index }) as Step),
  { kind: 'story' },
  { kind: 'timeline' },
  { kind: 'followups' },
  { kind: 'review' },
];
const TOTAL = STEPS.length;

const STEP_LABELS: Record<Step['kind'], string> = {
  intro: 'Abertura',
  section: 'Capítulo',
  story: 'Sua história',
  timeline: 'Linha do tempo',
  followups: 'Complementares',
  review: 'Revisão',
};

const STEP_ICONS: Record<Step['kind'], typeof Sparkles> = {
  intro: Sparkles,
  section: PenLine,
  story: BookOpen,
  timeline: Clock3,
  followups: Sparkles,
  review: Check,
};

function stepLabel(step: Step): string {
  if (step.kind === 'section') return BIO_SECTIONS[step.index]!.title;
  return STEP_LABELS[step.kind];
}

interface AnswerState { text: string; skipped: boolean }

/** Questionário biográfico da Minha Jornada — etapas, autosave, revisão e autorização. */
export function BiographyWizard({ onDone, onClose }: { onDone: () => void; onClose?: () => void }) {
  const bio = useBiography();
  const saveAnswer = useSaveAnswer();
  const saveEvents = useSaveEvents();
  const delEvent = useDeleteEvent();
  const assist = useBiographyAssist();
  const complete = useCompleteBiography();

  const [stepIdx, setStepIdx] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, AnswerState>>({});
  const [story, setStory] = React.useState('');
  const [assistData, setAssistData] = React.useState<BioAssistResult | null>(null);
  const [followupAnswers, setFollowupAnswers] = React.useState<Record<string, string>>({});
  const [authorized, setAuthorized] = React.useState(false);
  const [evForm, setEvForm] = React.useState({ title: '', description: '', category: 'outro', approx_when: '' });
  const [saving, setSaving] = React.useState(false);
  const hydrated = React.useRef(false);

  // Hidrata respostas salvas (permite continuar outro dia / editar depois).
  React.useEffect(() => {
    if (hydrated.current || !bio.data) return;
    hydrated.current = true;
    const map: Record<string, AnswerState> = {};
    for (const a of bio.data.answers) {
      map[a.question_id] = { text: a.answer ?? '', skipped: a.status === 'skipped' };
    }
    setAnswers(map);
    const storyAns = bio.data.answers.find((a) => a.question_id === FREE_STORY_ID);
    setStory(storyAns?.answer ?? '');
    const ad = bio.data.answers.filter((a) => a.source === 'adaptive');
    setFollowupAnswers(Object.fromEntries(ad.map((a) => [a.question_id, a.answer ?? ''])));
  }, [bio.data]);

  const step = STEPS[stepIdx]!;

  const persist = React.useCallback(async (qid: string, question: string, sectionKey: string | null,
    text: string, skipped: boolean, source: 'bank' | 'adaptive' | 'free' = 'bank') => {
    setSaving(true);
    try {
      await saveAnswer.mutateAsync({
        question_id: qid, question, section_key: sectionKey, source,
        answer: skipped ? null : text, skip: skipped || !text.trim(),
      });
    } finally { setSaving(false); }
  }, [saveAnswer]);

  const persistStep = React.useCallback(async (s: Step) => {
    if (s.kind === 'section') {
      const sec = BIO_SECTIONS[s.index]!;
      for (const q of sec.questions) {
        const st = answers[q.id];
        if (st && (st.text.trim() || st.skipped)) {
          await persist(q.id, q.text, sec.key, st.text, st.skipped);
        }
      }
    } else if (s.kind === 'story' && story.trim()) {
      await persist(FREE_STORY_ID, FREE_STORY_TITLE, 'story', story, false, 'free');
    } else if (s.kind === 'followups') {
      for (const fq of assistData?.followup_questions ?? []) {
        const t = followupAnswers[fq.id];
        if (t?.trim()) await persist(`adaptive_${fq.id}`, fq.text, 'followups', t, false, 'adaptive');
      }
    }
  }, [answers, story, assistData, followupAnswers, persist]);

  const goNext = async () => {
    await persistStep(step);
    setStepIdx((i) => Math.min(i + 1, TOTAL - 1));
  };

  const goTo = async (idx: number) => {
    if (idx === stepIdx) return;
    await persistStep(step);
    setStepIdx(idx);
  };

  const answeredCount = Object.values(answers).filter((a) => a.text.trim()).length;
  const progress = Math.round(((stepIdx + 1) / TOTAL) * 100);

  const runAssist = async () => {
    try { setAssistData(await assist.mutateAsync()); } catch { setAssistData({ followup_questions: [], suggested_events: [] }); }
  };

  const addEvent = async () => {
    if (!evForm.title.trim()) return;
    await saveEvents.mutateAsync([{ ...evForm, use_in_ai: true, confirmed: true }]);
    setEvForm({ title: '', description: '', category: 'outro', approx_when: '' });
  };

  const confirmSuggested = async (ev: BioAssistResult['suggested_events'][number]) => {
    await saveEvents.mutateAsync([{ ...ev, use_in_ai: true, confirmed: true }]);
  };

  const finish = async () => {
    await complete.mutateAsync();
    sparkCelebration();
    onDone();
  };

  const sectionDone = (index: number) =>
    BIO_SECTIONS[index]!.questions.filter((q) => answers[q.id]?.text.trim()).length;

  return (
    <div className="mm-bio-shell mx-auto w-full max-w-6xl">
      <header className="mm-bio-head">
        <p className="t-eyebrow text-gold">Meu Contexto Pessoal · Minha Jornada</p>
        <h1 className="t-h1 mt-2 text-ivory"><StaggerWords>Sua história, em suas palavras</StaggerWords></h1>
        <p className="t-lead mt-3 max-w-2xl text-lavender">
          Antes de escrever sua leitura, conte um pouco de você. Suas respostas são opcionais na maioria —
          e só entram na leitura as que você autorizar. Nada aqui é julgado: é contexto, não prova.
        </p>
        <div className="mt-5 flex items-center gap-4">
          <div className="mm-bio-progress flex-1"><div style={{ width: `${progress}%` }} /></div>
          <span className="t-caption shrink-0 text-lavender/80">{progress}%</span>
        </div>
        <p className="t-caption mt-2 text-lavender/70">
          Etapa {stepIdx + 1} de {TOTAL} · {answeredCount} respostas registradas{saving ? ' · salvando…' : ''}
        </p>
      </header>

      <nav className="mm-bio-rail" aria-label="Etapas do questionário">
        <ol className="mm-bio-steps">
          {STEPS.map((s, i) => {
            const Icon = STEP_ICONS[s.kind];
            const done = i < stepIdx;
            const meta = s.kind === 'section' ? `${sectionDone(s.index)}/${BIO_SECTIONS[s.index]!.questions.length}` : STEP_LABELS[s.kind];
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => void goTo(i)}
                  aria-current={i === stepIdx ? 'step' : undefined}
                  className={`mm-bio-step${i === stepIdx ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                >
                  <span className="mm-bio-step-num">{done ? <Check className="inline h-3 w-3" /> : String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="mm-bio-step-label flex items-center gap-1.5">
                      <Icon className="h-3 w-3 shrink-0 opacity-70" />
                      <span className="truncate">{stepLabel(s)}</span>
                    </span>
                    <span className="mm-bio-step-meta">{meta}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section key={stepIdx} className="mm-bio-panel mm-editorial-panel rounded-3xl border border-line p-6 sm:p-8" style={{ animation: 'mm-editorial-enter .4s ease both' }}>
        {step.kind === 'intro' && (
          <div className="flex flex-col gap-5">
            <div>
              <p className="t-eyebrow text-gold">Antes da jornada</p>
              <h2 className="t-h2 mt-2 text-ivory">Uma conversa em dezesseis capítulos</h2>
            </div>
            <p className="t-body text-lavender">
              A Minha Jornada é a leitura mais profunda da plataforma: capítulos que costuram sua matriz
              com a sua biografia. Para que ela fale de <em className="text-ivory not-italic">você</em> — e não de
              qualquer pessoa com a mesma data de nascimento — precisamos conhecer a sua história.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                ['Um questionário por etapas', 'você pode parar e continuar em outro dia'],
                ['Respostas salvas automaticamente', 'nada se perde se fechar a página'],
                ['Perguntas pessoais protegidas', 'toda questão sensível tem "prefiro não responder"'],
                ['Linha do tempo e complementares', 'a IA sugere marcos e perguntas — você decide'],
                ['Revisão antes de gerar', 'você vê tudo o que será compartilhado'],
                ['Autorização explícita', 'só o que você autorizar entra na leitura'],
              ].map(([t, d]) => (
                <li key={t} className="mm-bio-q flex items-start gap-3 !p-4">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span><span className="t-body block text-ivory">{t}</span><span className="t-caption block text-lavender/80">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {step.kind === 'section' && (() => {
          const sec = BIO_SECTIONS[step.index]!;
          return (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="t-eyebrow text-gold">Capítulo {String(step.index + 1).padStart(2, '0')} de {BIO_SECTIONS.length}</p>
                  <h2 className="t-h2 mt-1 text-ivory">{sec.title}</h2>
                  {sec.intro && <p className="t-body mt-2 text-lavender">{sec.intro}</p>}
                </div>
                <span className="mm-bio-tag">{sec.questions.length} perguntas</span>
              </div>
              {sec.questions.map((q, qi) => {
                const st = answers[q.id] ?? { text: '', skipped: false };
                return (
                  <article key={q.id} className="mm-bio-q" data-reveal={String(Math.min(qi * 60, 240))}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="mm-bio-q-num">Pergunta {qi + 1}</span>
                      <span className={`mm-bio-tag ${q.req ? 'is-req' : 'is-opt'}`}>{q.req ? 'essencial' : 'opcional'}</span>
                    </div>
                    <p className="mm-bio-q-text">{q.text}</p>
                    <textarea
                      aria-label={q.text}
                      rows={3} value={st.text}
                      disabled={st.skipped}
                      onChange={(e) => setAnswers((m) => ({ ...m, [q.id]: { ...st, text: e.target.value, skipped: false } }))}
                      onBlur={() => st.text.trim() && void persist(q.id, q.text, sec.key, st.text, false)}
                      className="mm-bio-input mt-3"
                      placeholder={st.skipped ? '' : 'Escreva com suas palavras…'}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = { text: '', skipped: !st.skipped };
                        setAnswers((m) => ({ ...m, [q.id]: next }));
                        void persist(q.id, q.text, sec.key, '', next.skipped);
                      }}
                      className={`mm-bio-skip${st.skipped ? ' is-on' : ''}`}
                    >
                      {st.skipped ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {st.skipped ? 'Você optou por não responder' : 'Prefiro não responder'}
                    </button>
                  </article>
                );
              })}
            </div>
          );
        })()}

        {step.kind === 'story' && (
          <div className="flex flex-col gap-4">
            <div>
              <p className="t-eyebrow text-gold">Espaço de escrita livre</p>
              <h2 className="t-h2 mt-1 text-ivory">{FREE_STORY_TITLE}</h2>
              <p className="t-body mt-2 text-lavender">{FREE_STORY_DESC}</p>
            </div>
            <div className="mm-journal-paper rounded-2xl border p-5 sm:p-7">
              <textarea
                aria-label={FREE_STORY_TITLE}
                rows={13} value={story}
                onChange={(e) => setStory(e.target.value)}
                onBlur={() => story.trim() && void persist(FREE_STORY_ID, FREE_STORY_TITLE, 'story', story, false, 'free')}
                className="mm-journal-input w-full border-0 bg-transparent px-0 py-0 text-ivory placeholder:text-lavender/50 focus-visible:outline-none"
                placeholder="Comece por onde quiser…"
              />
            </div>
            <p className="t-caption text-lavender/70">Facultativo — pode escrever o quanto quiser, sem ordem nem pressa. Salvo automaticamente ao sair do campo.</p>
          </div>
        )}

        {step.kind === 'timeline' && (
          <div className="flex flex-col gap-5">
            <div>
              <p className="t-eyebrow text-gold">Sua linha do tempo</p>
              <h2 className="t-h2 mt-1 text-ivory">Acontecimentos que marcaram você</h2>
              <p className="t-body mt-2 text-lavender">Registre marcos da sua história — ajudam a Jornada a situar cada fase da sua vida.</p>
            </div>
            <ul className="flex flex-col gap-2">
              {(bio.data?.events ?? []).map((e) => (
                <li key={e.id} className="mm-bio-event">
                  <div className="min-w-0">
                    <p className="t-body text-ivory">{e.title}</p>
                    <p className="t-caption mt-0.5 text-lavender">
                      {[e.approx_when, e.category].filter(Boolean).join(' · ')}
                      {e.description ? ` — ${e.description}` : ''}
                    </p>
                  </div>
                  <button type="button" aria-label="Excluir acontecimento" onClick={() => delEvent.mutate(e.id)} className="mm-bio-ev-del">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
              {!(bio.data?.events.length) && <li className="t-caption text-lavender/60">Nenhum acontecimento registrado ainda — o passo é opcional.</li>}
            </ul>
            <div className="grid gap-2.5 rounded-2xl border border-line bg-obsidian-sunken/40 p-5 sm:grid-cols-2">
              <input value={evForm.title} onChange={(e) => setEvForm((f) => ({ ...f, title: e.target.value }))} placeholder="Acontecimento (ex.: mudança de cidade aos 19)" className="mm-bio-field sm:col-span-2" />
              <input value={evForm.approx_when} onChange={(e) => setEvForm((f) => ({ ...f, approx_when: e.target.value }))} placeholder="Quando? (ano ou idade)" className="mm-bio-field" />
              <select value={evForm.category} onChange={(e) => setEvForm((f) => ({ ...f, category: e.target.value }))} className="mm-bio-field mm-bio-select">
                {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input value={evForm.description} onChange={(e) => setEvForm((f) => ({ ...f, description: e.target.value }))} placeholder="Descrição breve (opcional)" className="mm-bio-field sm:col-span-2" />
              <Button type="button" size="sm" variant="outline" className="sm:col-span-2" onClick={addEvent} disabled={!evForm.title.trim()}>
                <Plus className="h-4 w-4" /> Adicionar acontecimento
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" size="sm" variant="ghost" onClick={runAssist} disabled={assist.isPending}>
                {assist.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-gold" />}
                Sugerir acontecimentos com IA
              </Button>
              <span className="t-caption text-lavender/70">A IA lê suas respostas e sugere marcos — você confirma ou descarta.</span>
            </div>
            {assistData && assistData.suggested_events.length > 0 && (
              <ul className="flex flex-col gap-2">
                {assistData.suggested_events.map((ev, i) => (
                  <li key={i} className="mm-bio-event !border-gold/40 !bg-gold/5">
                    <div className="min-w-0">
                      <p className="t-body text-ivory">{ev.title} <Badge variant="gold">sugerido</Badge></p>
                      <p className="t-caption mt-0.5 text-lavender">{[ev.approx_when, ev.category].filter(Boolean).join(' · ')}{ev.description ? ` — ${ev.description}` : ''}</p>
                    </div>
                    <Button type="button" size="sm" variant="outline" onClick={() => confirmSuggested(ev)}>Confirmar</Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {step.kind === 'followups' && (
          <div className="flex flex-col gap-5">
            <div>
              <p className="t-eyebrow text-gold">Perguntas complementares</p>
              <h2 className="t-h2 mt-1 text-ivory">Aprofundamentos sugeridos pela IA</h2>
              <p className="t-body mt-2 text-lavender">
                A IA identificou lacunas no seu contexto e propôs aprofundamentos. São opcionais — responda só o que fizer sentido.
              </p>
            </div>
            {!assistData && (
              <Button type="button" variant="outline" className="w-fit" onClick={runAssist} disabled={assist.isPending}>
                {assist.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-gold" />}
                Gerar perguntas complementares
              </Button>
            )}
            {assistData && assistData.followup_questions.length === 0 && (
              <p className="t-caption text-lavender/70">Nenhuma lacuna relevante identificada — seu contexto já está bem coberto.</p>
            )}
            {(assistData?.followup_questions ?? []).map((fq, i) => (
              <article key={fq.id} className="mm-bio-q" data-reveal={String(Math.min(i * 60, 240))}>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-gold" />
                  <span className="mm-bio-q-num">Complementar {i + 1}</span>
                </div>
                <p className="mm-bio-q-text">{fq.text}</p>
                {fq.why && <p className="t-caption mt-1 text-lavender/60">{fq.why}</p>}
                <textarea
                  aria-label={fq.text}
                  rows={2} value={followupAnswers[fq.id] ?? ''}
                  onChange={(e) => setFollowupAnswers((m) => ({ ...m, [fq.id]: e.target.value }))}
                  className="mm-bio-input mt-3"
                  placeholder="Escreva com suas palavras…"
                />
              </article>
            ))}
          </div>
        )}

        {step.kind === 'review' && (
          <div className="flex flex-col gap-6">
            <div>
              <p className="t-eyebrow text-gold">Última etapa</p>
              <h2 className="t-h2 mt-1 text-ivory">Revise seu contexto</h2>
              <p className="t-body mt-2 text-lavender">
                {answeredCount} respostas · {(bio.data?.events ?? []).length} acontecimentos ·{' '}
                {(bio.data?.answers ?? []).filter((a) => a.source === 'adaptive').length} complementares
              </p>
              <p className="t-caption mt-1 text-lavender/70">Toque em um capítulo para voltar e editar antes de autorizar.</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {BIO_SECTIONS.map((sec, i) => {
                const n = sec.questions.filter((q) => answers[q.id]?.text.trim()).length;
                return (
                  <li key={sec.key}>
                    <button type="button" onClick={() => void goTo(1 + i)} className="mm-lens-item !w-full !justify-between rounded-xl border border-line bg-obsidian-sunken/50 px-4 py-3">
                      <span className="t-body text-ivory">{sec.title}</span>
                      <span className="t-caption text-lavender">{n}/{sec.questions.length}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mm-bio-auth">
              <label className="mm-bio-auth-check">
                <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} />
                <span className="mm-bio-auth-box"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
                <span className="t-body text-ivory/90">
                  Autorizo que este contexto biográfico — respostas, relato livre, acontecimentos e complementares — seja utilizado
                  pela inteligência artificial para gerar e personalizar a Minha Jornada. Posso editar ou revogar depois em Meu Contexto Pessoal.
                </span>
              </label>
            </div>
          </div>
        )}

        <div className="mm-bio-foot">
          <Button type="button" variant="ghost" size="sm" onClick={() => setStepIdx((i) => Math.max(i - 1, 0))} disabled={stepIdx === 0}>
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
          {step.kind === 'review' ? (
            <Button onClick={finish} disabled={!authorized || complete.isPending}>
              {complete.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Concluir e gerar minha Jornada
            </Button>
          ) : (
            <Button onClick={goNext} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Continuar
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="t-caption mt-3 flex items-center gap-1 text-lavender/60 hover:text-ivory">
            <X className="h-3.5 w-3.5" /> Sair — suas respostas ficam salvas
          </button>
        )}
      </section>
    </div>
  );
}
