import * as React from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/feedback';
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
  const isLast = stepIdx === TOTAL - 1;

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

  const goNext = async () => {
    const s = step;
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
    setStepIdx((i) => Math.min(i + 1, TOTAL - 1));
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
    onDone();
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Minha Jornada</p>
        <h1 className="t-h1 mt-2 text-ivory">Sua história, em suas palavras</h1>
        <p className="t-body mt-3 text-lavender">
          Antes de escrever sua leitura, conte um pouco de você. Suas respostas são opcionais na maioria —
          e só entram na leitura as que você autorizar. Nada aqui é julgado: é contexto, não prova.
        </p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-obsidian-sunken">
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="t-caption mt-2 text-lavender/70">Etapa {stepIdx + 1} de {TOTAL} · {answeredCount} respostas salvas</p>
      </header>

      <section className="rounded-2xl border border-line bg-plum-deep/60 p-6">
        {step.kind === 'intro' && (
          <div className="flex flex-col gap-4">
            <p className="t-body text-ivory">A Minha Jornada é a leitura mais profunda da plataforma: dezesseis capítulos que costuram sua matriz com a sua biografia.</p>
            <ul className="flex flex-col gap-2 text-lavender">
              {['Um questionário por etapas — você pode parar e continuar depois', 'Respostas salvas automaticamente', 'Perguntas pessoais sempre com opção de não responder', 'Linha do tempo e perguntas complementares guiadas por IA', 'Revisão e autorização antes de gerar'].map((t) => (
                <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span className="t-body">{t}</span></li>
              ))}
            </ul>
          </div>
        )}

        {step.kind === 'section' && (() => {
          const sec = BIO_SECTIONS[step.index]!;
          return (
            <div className="flex flex-col gap-5">
              <div>
                <p className="t-eyebrow text-gold">{sec.title}</p>
                {sec.intro && <p className="t-caption mt-1 text-lavender">{sec.intro}</p>}
              </div>
              {sec.questions.map((q) => {
                const st = answers[q.id] ?? { text: '', skipped: false };
                return (
                  <div key={q.id} className="flex flex-col gap-1.5">
                    <label htmlFor={`bq-${q.id}`} className="t-body text-ivory">
                      {q.text} {q.req && <span className="text-gold">*</span>}
                    </label>
                    <textarea
                      id={`bq-${q.id}`} rows={3} value={st.text}
                      disabled={st.skipped}
                      onChange={(e) => setAnswers((m) => ({ ...m, [q.id]: { ...st, text: e.target.value, skipped: false } }))}
                      onBlur={() => st.text.trim() && void persist(q.id, q.text, sec.key, st.text, false)}
                      className="w-full resize-y rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory placeholder:text-lavender/50 focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = { text: '', skipped: !st.skipped };
                        setAnswers((m) => ({ ...m, [q.id]: next }));
                        void persist(q.id, q.text, sec.key, '', next.skipped);
                      }}
                      className="t-caption self-start text-lavender/70 underline-offset-2 hover:text-gold hover:underline"
                    >
                      {st.skipped ? 'Responder esta pergunta' : 'Prefiro não responder'}
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {step.kind === 'story' && (
          <div className="flex flex-col gap-3">
            <div>
              <p className="t-eyebrow text-gold">{FREE_STORY_TITLE}</p>
              <p className="t-body mt-2 text-lavender">{FREE_STORY_DESC}</p>
            </div>
            <textarea
              rows={12} value={story}
              onChange={(e) => setStory(e.target.value)}
              onBlur={() => story.trim() && void persist(FREE_STORY_ID, FREE_STORY_TITLE, 'story', story, false, 'free')}
              className="w-full resize-y rounded-lg border border-line bg-obsidian-sunken px-4 py-3 text-ivory placeholder:text-lavender/50 focus-visible:outline-2 focus-visible:outline-gold"
            />
            <p className="t-caption text-lavender/70">Facultativo — pode escrever o quanto quiser, sem ordem nem pressa. Salvo automaticamente ao sair do campo.</p>
          </div>
        )}

        {step.kind === 'timeline' && (
          <div className="flex flex-col gap-5">
            <div>
              <p className="t-eyebrow text-gold">Sua linha do tempo</p>
              <p className="t-body mt-1 text-lavender">Registre acontecimentos marcantes — ajudam a Jornada a situar cada fase da sua vida.</p>
            </div>
            <ul className="flex flex-col gap-2">
              {(bio.data?.events ?? []).map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 rounded-xl border border-line bg-obsidian-sunken/60 px-4 py-3">
                  <div className="min-w-0">
                    <p className="t-body text-ivory">{e.title}</p>
                    <p className="t-caption text-lavender">
                      {[e.approx_when, e.category].filter(Boolean).join(' · ')}
                      {e.description ? ` — ${e.description}` : ''}
                    </p>
                  </div>
                  <button type="button" aria-label="Excluir acontecimento" onClick={() => delEvent.mutate(e.id)} className="text-lavender/60 hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
              {!(bio.data?.events.length) && <li className="t-caption text-lavender/60">Nenhum acontecimento registrado ainda.</li>}
            </ul>
            <div className="grid gap-2 rounded-xl border border-line p-4 sm:grid-cols-2">
              <input value={evForm.title} onChange={(e) => setEvForm((f) => ({ ...f, title: e.target.value }))} placeholder="Acontecimento (ex.: mudança de cidade aos 19)" className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory sm:col-span-2" />
              <input value={evForm.approx_when} onChange={(e) => setEvForm((f) => ({ ...f, approx_when: e.target.value }))} placeholder="Quando? (ano ou idade)" className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
              <select value={evForm.category} onChange={(e) => setEvForm((f) => ({ ...f, category: e.target.value }))} className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory">
                {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input value={evForm.description} onChange={(e) => setEvForm((f) => ({ ...f, description: e.target.value }))} placeholder="Descrição breve (opcional)" className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory sm:col-span-2" />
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
                  <li key={i} className="flex items-start justify-between gap-3 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3">
                    <div className="min-w-0">
                      <p className="t-body text-ivory">{ev.title} <Badge variant="muted">sugerido</Badge></p>
                      <p className="t-caption text-lavender">{[ev.approx_when, ev.category].filter(Boolean).join(' · ')}{ev.description ? ` — ${ev.description}` : ''}</p>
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
              <p className="t-body mt-1 text-lavender">
                A IA identificou lacunas no seu contexto e propôs aprofundamentos. São opcionais — responda só o que fizer sentido.
              </p>
            </div>
            {!assistData && (
              <Button type="button" variant="outline" onClick={runAssist} disabled={assist.isPending}>
                {assist.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-gold" />}
                Gerar perguntas complementares
              </Button>
            )}
            {assistData && assistData.followup_questions.length === 0 && (
              <p className="t-caption text-lavender/70">Nenhuma lacuna relevante identificada — seu contexto já está bem coberto.</p>
            )}
            {(assistData?.followup_questions ?? []).map((fq) => (
              <div key={fq.id} className="flex flex-col gap-1.5">
                <label htmlFor={`fq-${fq.id}`} className="t-body text-ivory">{fq.text}</label>
                {fq.why && <p className="t-caption text-lavender/60">{fq.why}</p>}
                <textarea
                  id={`fq-${fq.id}`} rows={2} value={followupAnswers[fq.id] ?? ''}
                  onChange={(e) => setFollowupAnswers((m) => ({ ...m, [fq.id]: e.target.value }))}
                  className="w-full resize-y rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold"
                />
              </div>
            ))}
          </div>
        )}

        {step.kind === 'review' && (
          <div className="flex flex-col gap-5">
            <div>
              <p className="t-eyebrow text-gold">Revisão do seu contexto</p>
              <p className="t-body mt-1 text-lavender">
                {answeredCount} respostas · {(bio.data?.events ?? []).length} acontecimentos ·{' '}
                {(bio.data?.answers ?? []).filter((a) => a.source === 'adaptive').length} complementares
              </p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {BIO_SECTIONS.map((sec, i) => {
                const n = sec.questions.filter((q) => answers[q.id]?.text.trim()).length;
                return (
                  <li key={sec.key}>
                    <button type="button" onClick={() => setStepIdx(1 + i)} className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-left hover:border-gold/50">
                      <span className="t-body text-ivory">{sec.title}</span>
                      <span className="t-caption text-lavender">{n}/{sec.questions.length}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <label className="flex items-start gap-3 rounded-xl border border-line bg-obsidian-sunken/60 p-4">
              <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} className="mt-1 accent-[#d4af37]" />
              <span className="t-body text-lavender">
                Autorizo que este contexto biográfico — respostas, relato livre, acontecimentos e complementares — seja utilizado
                pela inteligência artificial para gerar e personalizar a Minha Jornada. Posso editar ou revogar depois em Meu Contexto Pessoal.
              </span>
            </label>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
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
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : isLast ? 'Continuar' : 'Continuar'}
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
