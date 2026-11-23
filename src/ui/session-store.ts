import { z } from 'zod';
import { nextStep, parseState, progress } from '@/domain/interview-engine';
import {
  planItemSchema,
  reviewSchema,
  vacancyAnalysisSchema,
  type InterviewState,
} from '@/domain/schemas';

// FR-014 (T015): the current session survives a page reload. sessionStorage is per tab and is
// cleared when the tab closes; nothing is sent anywhere. Every access is in try/catch because
// storage may be disabled or full.

const KEY = 'mockup.session.v1';

const stateSchema = z.unknown().transform((value, ctx) => {
  try {
    return parseState(value);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'invalid interview state' });
    return z.NEVER;
  }
});

const sessionSchema = z.object({
  stage: z.enum(['vacancy', 'confirm', 'interview', 'review', 'plan']),
  vacancy: z.object({ text: z.string(), trackId: z.string().nullable() }),
  analysis: vacancyAnalysisSchema.nullable(),
  interview: z.object({ state: stateSchema, answer: z.string() }).nullable(),
  finished: stateSchema.nullable(),
  review: reviewSchema.nullable(),
  plan: z.array(planItemSchema).nullable(),
});

export type Session = z.infer<typeof sessionSchema>;

/** Returns the saved session or null when there is none or it no longer validates. */
export function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = sessionSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    sessionStorage.removeItem(KEY);
  } catch {
    // Unavailable storage or broken JSON: start a new session.
  }
  return null;
}

export function saveSession(session: Session) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Quota or disabled storage: the session simply is not restored.
  }
}

export type Next = {
  type: 'question' | 'follow_up' | 'finished';
  text?: string;
  progress: { current: number; total: number };
};

/** Rebuilds the screen's next step from a saved state; null means the server must be asked. */
export function resumeNext(state: InterviewState): Next | null {
  const step = nextStep(state);
  if (step === 'finished')
    return { type: 'finished', progress: progress(state) };
  if (step !== 'await_answer') return null;
  const last = state.turns.at(-1)!;
  return last.followUp !== undefined
    ? { type: 'follow_up', text: last.followUp, progress: progress(state) }
    : { type: 'question', text: last.question, progress: progress(state) };
}
