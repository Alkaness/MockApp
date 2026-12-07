'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { BEHAVIORAL_TOPIC, startInterview } from '@/domain/interview-engine';
import {
  MAX_ANSWER_LENGTH,
  type InterviewState,
  type Lang,
  type Level,
  type PlanItem,
  type Review,
  type VacancyAnalysis,
} from '@/domain/schemas';
import { postJson } from '@/ui/api-client';
import {
  loadSession,
  resumeNext,
  saveSession,
  type Next,
  type Session,
} from '@/ui/session-store';
import { copy } from '@/ui/copy.uk';
import {
  Badge,
  Button,
  ErrorAlert,
  Header,
  InfoNote,
  Spinner,
} from '@/ui/components/ui';
import {
  PlanScreen,
  ReviewScreen,
  type Criterion,
} from '@/ui/components/results';

// Screens 1-4 (T007, T008). Interview state lives only in this component (plan.md: state in the browser).

export type TrackOption = {
  id: string;
  title: string;
  level: Level;
  topicCount: number;
};

type TurnResponse = { state: InterviewState; next: Next };

const MIN_VACANCY = 200;
const MAX_VACANCY = 8000;

const fieldClass =
  'w-full resize-none rounded-lg border bg-surface p-3.5 text-[15px] leading-6 outline-none placeholder:text-faint focus:border-2 focus:border-primary focus:p-[13px] disabled:bg-subtle disabled:text-muted';

export function InterviewFlow({
  tracks,
  topicTitles,
  criteria,
}: {
  tracks: TrackOption[];
  topicTitles: Record<string, string>;
  criteria: Criterion[];
}) {
  const [analysis, setAnalysis] = useState<VacancyAnalysis | null>(null);
  const [stage, setStage] = useState<Session['stage']>('vacancy');
  // Progress of the running interview, mirrored here only to be saved (FR-014).
  const [interview, setInterview] = useState<Session['interview']>(null);
  const [finished, setFinished] = useState<InterviewState | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [plan, setPlan] = useState<PlanItem[] | null>(null);
  // Remounts the interview for «Пройти ще одну співбесіду».
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);
  // Kept across stages so «Змінити» returns to the same text (AC-104: text is never lost).
  const [vacancy, setVacancy] = useState({
    text: '',
    trackId: null as string | null,
  });

  // FR-014: restore after mount (sessionStorage does not exist during SSR), then save every change.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return; // StrictMode reruns effects; a second read would see the save below
    const saved = loadSession();
    if (saved) {
      /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from browser storage */
      setStage(saved.stage);
      setVacancy(saved.vacancy);
      setAnalysis(saved.analysis);
      setInterview(saved.interview);
      setFinished(saved.finished);
      setReview(saved.review);
      setPlan(saved.plan);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    restored.current = true;
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    saveSession({
      stage,
      vacancy,
      analysis,
      interview,
      finished,
      review,
      plan,
    });
  }, [stage, vacancy, analysis, interview, finished, review, plan]);

  const topicTitle = (topic: string) =>
    topic === BEHAVIORAL_TOPIC
      ? copy.behavioralTopic
      : (topicTitles[topic] ?? topic);

  return (
    <div className="min-h-screen">
      <Header
        step={
          (
            {
              vacancy: 1,
              confirm: 1,
              interview: 2,
              review: 3,
              plan: 4,
            } as const
          )[stage]
        }
      />
      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-4 pt-6 pb-10 sm:gap-7 sm:px-0 sm:pt-12 sm:pb-16">
        {stage === 'vacancy' && (
          <VacancyScreen
            tracks={tracks}
            value={vacancy}
            onChange={setVacancy}
            onAnalyzed={(a) => {
              setAnalysis(a);
              setStage('confirm');
            }}
          />
        )}
        {stage === 'confirm' && analysis && (
          <ConfirmScreen
            analysis={analysis}
            trackTitle={
              tracks.find((t) => t.id === analysis.trackId)?.title ??
              copy.vacancy.customTrack
            }
            topicTitle={topicTitle}
            onStart={() => {
              setInterview(null);
              setStage('interview');
            }}
            onChange={() => setStage('vacancy')}
          />
        )}
        {stage === 'interview' && analysis && (
          <InterviewScreen
            key={attempt}
            initial={interview?.state ?? startInterview(analysis)}
            initialAnswer={interview?.answer ?? ''}
            onProgress={setInterview}
            trackTitle={
              tracks.find((t) => t.id === analysis.trackId)?.title ??
              copy.vacancy.customTrack
            }
            topicTitle={topicTitle}
            onReview={(state) => {
              setFinished(state);
              setInterview(null);
              setReview(null);
              setPlan(null);
              setStage('review');
            }}
          />
        )}
        {stage === 'review' && finished && (
          <ReviewScreen
            state={finished}
            review={review}
            criteria={criteria}
            topicTitle={topicTitle}
            onReview={setReview}
            onPlan={() => setStage('plan')}
          />
        )}
        {stage === 'plan' && finished && review && (
          <PlanScreen
            state={finished}
            review={review}
            plan={plan}
            isCustom={(topic) => !(topic in topicTitles)}
            onPlan={setPlan}
            onAgain={(topics) => {
              setAnalysis({ ...finished.analysis, topics });
              setInterview(null);
              setAttempt(attempt + 1);
              setStage('interview');
            }}
            onBack={() => setStage('review')}
          />
        )}
      </main>
    </div>
  );
}

function VacancyScreen({
  tracks,
  value,
  onChange,
  onAnalyzed,
}: {
  tracks: TrackOption[];
  value: { text: string; trackId: string | null };
  onChange: (v: { text: string; trackId: string | null }) => void;
  onAnalyzed: (a: VacancyAnalysis) => void;
}) {
  const [language, setLanguage] = useState<Lang>('uk');
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  async function start() {
    setFieldError(null);
    setApiError(null);
    const text = value.text.trim();
    if (
      !value.trackId &&
      (text.length < MIN_VACANCY || text.length > MAX_VACANCY)
    ) {
      setFieldError(copy.errors.vacancyLength); // AC-102: nothing is sent
      return;
    }
    setBusy(true);
    const result = await postJson<VacancyAnalysis>(
      '/api/vacancy/analyze',
      value.trackId ? { trackId: value.trackId, language } : { text, language },
    );
    setBusy(false);
    if (result.ok) onAnalyzed(result.data);
    else setApiError(result.message);
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-9 font-bold sm:text-[32px] sm:leading-10">
          {copy.vacancy.heading}
        </h1>
        <p className="text-muted">{copy.description}</p>
      </div>
      <InfoNote>{copy.privacy}</InfoNote>

      <fieldset disabled={busy} className="flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <label htmlFor="vacancy-text" className="text-sm font-semibold">
            {copy.vacancy.textLabel}
          </label>
          <textarea
            id="vacancy-text"
            rows={8}
            maxLength={MAX_VACANCY}
            value={value.text}
            placeholder={copy.vacancy.textPlaceholder}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby="vacancy-meta"
            onChange={(e) => {
              onChange({ text: e.target.value, trackId: null });
              setFieldError(null);
            }}
            className={`${fieldClass} h-[200px] ${fieldError ? 'border-2 border-error p-[13px]' : 'border-line'}`}
          />
          <div id="vacancy-meta" className="flex gap-3 text-[13px]">
            <p className="flex-1 font-medium text-error">{fieldError}</p>
            <p className={fieldError ? 'text-error' : 'text-muted'}>
              {copy.common.counter(value.text.length, MAX_VACANCY)}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">
            {copy.vacancy.templatesHeading}
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {tracks.map((track) => {
              const selected = value.trackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onChange({ ...value, trackId: selected ? null : track.id });
                    setFieldError(null);
                  }}
                  className={`flex flex-col gap-1.5 rounded-[10px] border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-55 ${selected ? 'border-2 border-primary bg-primary-soft p-[15px]' : 'border-line bg-surface hover:bg-subtle'}`}
                >
                  <span className="text-[15px] font-semibold">
                    {track.title}
                  </span>
                  <span className="text-[13px] text-muted">
                    {copy.vacancy.templateMeta(
                      copy.levels[track.level],
                      track.topicCount,
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">
            {copy.vacancy.languageLabel}
          </legend>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex gap-1 rounded-[10px] bg-subtle p-1">
              {(['uk', 'en'] as const).map((lang) => (
                <label
                  key={lang}
                  className="cursor-pointer rounded-[7px] border border-transparent px-4 py-2 text-sm font-medium text-muted has-checked:border-line has-checked:bg-surface has-checked:font-semibold has-checked:text-ink has-disabled:cursor-not-allowed has-disabled:text-faint has-focus-visible:outline-2 has-focus-visible:outline-primary"
                >
                  <input
                    type="radio"
                    name="language"
                    value={lang}
                    className="sr-only"
                    checked={language === lang}
                    // English is P2 (FR-010, T018).
                    disabled={lang === 'en'}
                    onChange={() => setLanguage(lang)}
                  />
                  {copy.vacancy.languages[lang]}
                </label>
              ))}
            </div>
            <span className="text-[13px] text-muted">
              {copy.vacancy.languageSoon}
            </span>
          </div>
        </fieldset>
      </fieldset>

      {apiError && (
        <ErrorAlert
          action={
            <Button kind="secondary" className="px-3.5 py-2" onClick={start}>
              {copy.common.retry}
            </Button>
          }
        >
          {apiError} {copy.vacancy.errorOfferTemplate}
        </ErrorAlert>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={start} disabled={busy}>
          {busy && <Spinner />}
          {busy ? copy.vacancy.analyzing : copy.vacancy.start}
        </Button>
        {busy && (
          <p role="status" className="text-sm text-muted">
            {copy.vacancy.analyzingHint}
          </p>
        )}
      </div>
    </>
  );
}

function ConfirmScreen({
  analysis,
  trackTitle,
  topicTitle,
  onStart,
  onChange,
}: {
  analysis: VacancyAnalysis;
  trackTitle: string;
  topicTitle: (topic: string) => string;
  onStart: () => void;
  onChange: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const label = 'text-[13px] font-semibold text-muted';
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-[28px] leading-9 font-bold outline-none sm:text-[32px] sm:leading-10"
        >
          {copy.vacancy.confirmHeading}
        </h1>
        <p className="text-muted">{copy.vacancy.confirmDescription}</p>
        <p className="font-semibold">
          {copy.vacancy.roleType(analysis.roleType)}
        </p>
      </div>
      <dl className="flex flex-col gap-6 rounded-xl border border-line bg-surface p-6">
        <div className="flex flex-col gap-1.5">
          <dt className={label}>{copy.vacancy.trackLabel}</dt>
          <dd className="text-lg font-semibold">{trackTitle}</dd>
        </div>
        <div className="flex flex-col gap-1.5">
          <dt className={label}>{copy.vacancy.levelLabel}</dt>
          <dd>
            <Badge tone="primary">{copy.levels[analysis.level]}</Badge>
          </dd>
        </div>
        <div className="flex flex-col gap-1.5">
          <dt className={label}>{copy.vacancy.topicsLabel}</dt>
          <dd>
            <ul className="flex flex-wrap gap-2">
              {analysis.topics.map((topic) => (
                <li key={topic}>
                  <Badge>{topicTitle(topic)}</Badge>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onStart}>{copy.vacancy.confirm}</Button>
        <Button kind="secondary" onClick={onChange}>
          {copy.vacancy.change}
        </Button>
      </div>
    </>
  );
}

function InterviewScreen({
  initial,
  initialAnswer,
  onProgress,
  trackTitle,
  topicTitle,
  onReview,
}: {
  initial: InterviewState;
  initialAnswer: string;
  onProgress: (saved: { state: InterviewState; answer: string }) => void;
  trackTitle: string;
  topicTitle: (topic: string) => string;
  onReview: (state: InterviewState) => void;
}) {
  const [state, setState] = useState(initial);
  // A restored state already holds the pending question, so no request is needed (FR-014).
  const [next, setNext] = useState<Next | null>(() => resumeNext(initial));
  const [answer, setAnswer] = useState(initialAnswer);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  // The failed request is resent as is: the client keeps the old state until a success (T006).
  const [failed, setFailed] = useState<object | null>(null);
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const started = useRef(false);

  async function send(body: object) {
    setBusy(true);
    setError(null);
    const result = await postJson<TurnResponse>('/api/interview/turn', body);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      setFailed(body);
      return;
    }
    setFailed(null);
    setState(result.data.state);
    setNext(result.data.next);
    setAnswer('');
  }

  useEffect(() => {
    if (started.current || next) return; // StrictMode runs effects twice in development
    started.current = true;
    void send({ state: initial });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => onProgress({ state, answer }), [state, answer, onProgress]);

  useEffect(() => {
    if (next && next.type !== 'finished') answerRef.current?.focus();
  }, [next]);

  function submit() {
    if (busy || !answer.trim()) return;
    if (answer.trim().length > MAX_ANSWER_LENGTH) {
      setFieldError(copy.errors.answerTooLong); // AC-206: nothing is sent
      return;
    }
    void send({ state, answer });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    }
  }

  const total = next?.progress.total ?? state.slots.length;
  const current = next?.progress.current ?? 1;
  const finished = next?.type === 'finished';
  const turn = state.turns.at(-1);
  const tooLong = answer.trim().length > MAX_ANSWER_LENGTH;

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap justify-between gap-x-4 text-sm">
          <p className="font-semibold">
            {copy.interview.progress(current, total)}
          </p>
          <p className="text-muted">{trackTitle}</p>
        </div>
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-label={copy.interview.progress(current, total)}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={finished ? total : current - 1}
        >
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${finished || i < current - 1 ? 'bg-primary' : i === current - 1 ? 'bg-primary/60' : 'bg-line'}`}
            />
          ))}
        </div>
      </div>

      {finished ? (
        <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6">
          <h1 className="text-2xl font-bold">
            {copy.interview.finishedHeading}
          </h1>
          <p className="text-muted">{copy.interview.finishedText}</p>
          <div>
            <Button onClick={() => onReview(state)}>
              {copy.interview.toReview}
            </Button>
          </div>
        </section>
      ) : (
        <>
          <section
            aria-live="polite"
            className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6"
          >
            {turn && next ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="primary">
                    {copy.slotKind(turn.slot.kind, state.analysis.roleType)}
                  </Badge>
                  <span className="text-sm text-muted">
                    {topicTitle(turn.slot.topic)}
                  </span>
                </div>
                {next.type === 'follow_up' && (
                  <>
                    <p className="text-[15px] text-muted">{turn.question}</p>
                    <div className="border-t border-line pt-3">
                      <Badge tone="amber">{copy.interview.followUpBadge}</Badge>
                    </div>
                  </>
                )}
                <h1 className="text-lg leading-7 font-semibold sm:text-xl sm:leading-[30px]">
                  {next.text}
                </h1>
              </>
            ) : (
              <p className="flex items-center gap-2.5 text-sm font-medium text-primary">
                <Spinner />
                {copy.interview.waiting}
              </p>
            )}
          </section>

          <div className="flex flex-col gap-2">
            <label htmlFor="answer" className="text-sm font-semibold">
              {copy.interview.answerLabel}
            </label>
            <textarea
              id="answer"
              ref={answerRef}
              rows={8}
              value={answer}
              // Read-only after a failure: «Спробувати ще раз» resends exactly what is shown.
              readOnly={busy || !!error}
              disabled={!next}
              placeholder={copy.interview.answerPlaceholder}
              aria-invalid={tooLong || undefined}
              aria-describedby="answer-meta"
              onChange={(e) => {
                setAnswer(e.target.value);
                setFieldError(null);
              }}
              onKeyDown={onKeyDown}
              className={`${fieldClass} h-[200px] read-only:bg-subtle read-only:text-muted ${tooLong ? 'border-2 border-error p-[13px]' : 'border-line'}`}
            />
            <div id="answer-meta" className="flex gap-3 text-[13px]">
              <p
                className={`flex-1 ${fieldError ? 'font-medium text-error' : 'text-muted'}`}
              >
                {fieldError ??
                  (busy
                    ? copy.interview.waitingHint
                    : copy.interview.submitHint)}
              </p>
              <p className={tooLong ? 'text-error' : 'text-muted'}>
                {copy.common.counter(answer.length, MAX_ANSWER_LENGTH)}
              </p>
            </div>
          </div>

          {error && (
            <>
              <ErrorAlert
                action={
                  <Button
                    kind="secondary"
                    className="px-3.5 py-2"
                    disabled={busy}
                    onClick={() => failed && send(failed)}
                  >
                    {copy.common.retry}
                  </Button>
                }
              >
                {error}
              </ErrorAlert>
              {answer && (
                <p className="text-sm text-muted">
                  {copy.interview.answerKept}
                </p>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={submit}
              disabled={busy || !next || !answer.trim() || !!error}
            >
              {copy.interview.submit}
            </Button>
            <Button
              kind="secondary"
              disabled={busy || !next}
              onClick={() => send({ state, skip: true })}
            >
              {copy.interview.skip}
            </Button>
            {busy && next && (
              <p
                role="status"
                className="flex items-center gap-2.5 text-sm font-medium text-primary"
              >
                <Spinner />
                {copy.interview.waiting}
              </p>
            )}
          </div>
        </>
      )}
    </>
  );
}
