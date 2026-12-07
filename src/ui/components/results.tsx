'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type {
  InterviewState,
  PlanItem,
  QuestionReview,
  Review,
  RoleType,
  Turn,
} from '@/domain/schemas';
import { postJson } from '@/ui/api-client';
import { copy } from '@/ui/copy.uk';
import { Badge, Button, ErrorAlert, Spinner } from '@/ui/components/ui';

// Screens 3 and 4 (T008). Scores come from the server (scoring.ts); links only from data/materials.

export type Criterion = { id: string; title: string };

/** Runs one POST on mount unless the result is already known; exposes retry for the error state. */
function useLoad<T>(
  url: string,
  body: unknown,
  done: boolean,
  onData: (data: T) => void,
) {
  const [busy, setBusy] = useState(!done);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  async function run() {
    setBusy(true);
    setError(null);
    const result = await postJson<T>(url, body);
    setBusy(false);
    if (result.ok) onData(result.data);
    else setError(result.message);
  }
  useEffect(() => {
    if (done || started.current) return; // StrictMode runs effects twice in development
    started.current = true;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { busy, error, retry: run };
}

const h1 = 'text-[28px] leading-9 font-bold sm:text-[32px] sm:leading-10';
const label = 'text-[13px] font-semibold';

function Skeleton() {
  return (
    <div
      aria-hidden
      className="flex h-[132px] flex-col gap-3 rounded-xl border border-line bg-surface p-5"
    >
      <span className="h-3.5 w-[220px] rounded bg-subtle" />
      <span className="h-3.5 w-full rounded bg-subtle" />
      <span className="h-3.5 w-[420px] max-w-full rounded bg-subtle" />
    </div>
  );
}

function Loading({
  busy,
  error,
  retry,
  busyText,
  busyHint,
  keptText,
}: {
  busy: boolean;
  error: string | null;
  retry: () => void;
  busyText: string;
  busyHint?: string;
  keptText?: string;
}) {
  return (
    <>
      {error ? (
        <>
          <ErrorAlert
            action={
              <Button
                kind="secondary"
                className="px-3.5 py-2"
                disabled={busy}
                onClick={retry}
              >
                {copy.common.retry}
              </Button>
            }
          >
            {error}
          </ErrorAlert>
          {keptText && <p className="text-sm text-muted">{keptText}</p>}
        </>
      ) : (
        <p
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-[10px] bg-primary-soft px-5 py-4"
        >
          <span className="flex items-center gap-3 font-semibold text-primary">
            <Spinner />
            {busyText}
          </span>
          {busyHint && <span className="text-sm text-muted">{busyHint}</span>}
        </p>
      )}
      <Skeleton />
      <Skeleton />
      <Skeleton />
    </>
  );
}

export function ReviewScreen({
  state,
  review,
  criteria,
  topicTitle,
  onReview,
  onPlan,
}: {
  state: InterviewState;
  review: Review | null;
  criteria: Criterion[];
  topicTitle: (topic: string) => string;
  onReview: (review: Review) => void;
  onPlan: () => void;
}) {
  const load = useLoad<Review>(
    '/api/interview/evaluate',
    { state },
    review !== null,
    onReview,
  );
  return (
    <>
      <h1 className={h1}>{copy.review.heading}</h1>
      {!review ? (
        <Loading
          {...load}
          busyText={copy.review.evaluating}
          busyHint={copy.review.evaluatingHint}
          keptText={copy.review.answersKept}
        />
      ) : (
        <>
          <section className="flex flex-col gap-4 rounded-xl border border-primary/35 bg-surface p-6">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div>
                <p className="text-sm font-semibold text-muted">
                  {copy.review.overallLabel}
                </p>
                <p className="text-[44px] leading-[52px] font-bold">
                  {copy.review.overall(review.overall)}
                </p>
              </div>
              <p className="min-w-0 flex-1 text-sm text-muted">
                {copy.review.overallHint}
              </p>
            </div>
            {/* AC-305 */}
            <p className="text-sm font-medium text-amber">
              {copy.review.disclaimer}
            </p>
          </section>
          <ol className="flex flex-col gap-7">
            {review.questions.map((q, i) => (
              <li key={q.slotIndex}>
                <ReviewCard
                  n={i + 1}
                  turn={state.turns[q.slotIndex]}
                  roleType={state.analysis.roleType}
                  review={q}
                  criteria={criteria}
                  topicTitle={topicTitle}
                />
              </li>
            ))}
          </ol>
          <div>
            <Button onClick={onPlan}>{copy.review.toPlan}</Button>
          </div>
        </>
      )}
    </>
  );
}

function Detail({
  title,
  tone = 'text-muted',
  children,
}: {
  title: string;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className={`${label} ${tone}`}>{title}</h3>
      {children}
    </div>
  );
}

function ReviewCard({
  n,
  turn,
  roleType,
  review,
  criteria,
  topicTitle,
}: {
  n: number;
  turn: Turn;
  roleType: RoleType;
  review: QuestionReview;
  criteria: Criterion[];
  topicTitle: (topic: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const id = `review-details-${n}`;
  const list = (items: string[]) =>
    items.length === 1 ? (
      <p>{items[0]}</p>
    ) : (
      <ul className="list-disc pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 text-[15px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{n}.</span>
          <Badge>{copy.slotKind(turn.slot.kind, roleType)}</Badge>
          <span className="text-sm text-muted">
            {topicTitle(turn.slot.topic)}
          </span>
        </div>
        {turn.skipped ? (
          <Badge tone="amber">{copy.review.skippedBadge}</Badge>
        ) : (
          <span className="text-base font-bold">
            {copy.review.overall(review.questionScore)}
          </span>
        )}
      </div>
      <h2 className="text-[17px] leading-[26px] font-semibold">
        {turn.question}
      </h2>
      {turn.skipped ? (
        <p className="text-sm text-muted">
          {copy.review.skippedReason} {copy.review.noAnswer}.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label={copy.review.criteria}>
          {criteria.map((c) => {
            const score = review.scores.find(
              (s) => s.criterionId === c.id,
            )!.score;
            return (
              <li
                key={c.id}
                className="flex gap-2 rounded-md bg-subtle px-2.5 py-1.5 text-[13px]"
              >
                <span className="text-muted">{c.title}</span>
                <span className={`font-bold ${score <= 2 ? 'text-error' : ''}`}>
                  {copy.review.criterionScore(score)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {open && (
        <div
          id={id}
          className="flex flex-col gap-3.5 border-t border-line pt-3.5"
        >
          {!turn.skipped && (
            <>
              <Detail title={copy.review.answer}>
                <p className="whitespace-pre-wrap">
                  {turn.answer ?? copy.review.noAnswer}
                </p>
              </Detail>
              {turn.followUp && (
                <Detail title={copy.review.followUp}>
                  <p className="text-muted">{turn.followUp}</p>
                  <p className="whitespace-pre-wrap">
                    {turn.followUpAnswer ?? copy.review.noAnswer}
                  </p>
                </Detail>
              )}
              {review.strengths.length > 0 && (
                <Detail title={copy.review.strengths} tone="text-success">
                  {list(review.strengths)}
                </Detail>
              )}
              {review.mistakes.length > 0 && (
                <Detail title={copy.review.mistakes} tone="text-error">
                  {list(review.mistakes)}
                </Detail>
              )}
            </>
          )}
          <div className="rounded-lg bg-subtle p-3.5">
            <Detail title={copy.review.strongAnswer}>
              <p>{review.strongAnswer}</p>
            </Detail>
          </div>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="self-start rounded text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {turn.skipped
          ? open
            ? copy.review.hideStrongAnswer
            : copy.review.showStrongAnswer
          : open
            ? copy.review.hideDetails
            : copy.review.showDetails}
      </button>
    </article>
  );
}

export function PlanScreen({
  state,
  review,
  plan,
  isCustom,
  onPlan,
  onAgain,
  onBack,
}: {
  state: InterviewState;
  review: Review;
  plan: PlanItem[] | null;
  isCustom: (topic: string) => boolean;
  onPlan: (plan: PlanItem[]) => void;
  onAgain: (topics: string[]) => void;
  onBack: () => void;
}) {
  const load = useLoad<PlanItem[]>(
    '/api/plan',
    { state, review },
    plan !== null,
    onPlan,
  );
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className={h1}>{copy.plan.heading}</h1>
        <p className="text-muted">{copy.plan.description}</p>
      </div>
      {!plan ? (
        <Loading {...load} busyText={copy.plan.loading} />
      ) : (
        <>
          <ol className="flex flex-col gap-7">
            {plan.map((item) => (
              <li key={item.topic}>
                <PlanCard item={item} custom={isCustom(item.topic)} />
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => onAgain(plan.map((p) => p.topic))}>
              {copy.plan.again}
            </Button>
            <Button kind="secondary" onClick={onBack}>
              {copy.plan.backToReview}
            </Button>
          </div>
        </>
      )}
    </>
  );
}

function PlanCard({ item, custom }: { item: PlanItem; custom: boolean }) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6 text-[15px]">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="text-xl font-bold">
          <span className="mr-2.5 text-primary">
            {copy.plan.rank(item.rank)}
          </span>
          {item.title}
        </h2>
        {custom && <Badge>{copy.plan.customTopic}</Badge>}
      </div>
      <Detail title={copy.plan.whyLabel}>
        <p>{item.why}</p>
      </Detail>
      <Detail title={copy.plan.studyLabel}>
        <p>{item.studyHint}</p>
      </Detail>
      <Detail title={copy.plan.materialsLabel}>
        {item.materials.length === 0 ? (
          <p className="mt-1 rounded-lg bg-subtle px-3.5 py-3 text-muted">
            {copy.plan.noMaterials}
          </p>
        ) : (
          <ul className="mt-1 flex flex-col gap-2">
            {item.materials.map((m) => (
              <li key={m.url}>
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {m.title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Detail>
    </article>
  );
}
