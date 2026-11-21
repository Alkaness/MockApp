import {
  interviewStateSchema,
  MAX_ANSWER_LENGTH,
  QUESTION_COUNT,
  type InterviewState,
  type Slot,
  type Turn,
  type VacancyAnalysis,
} from './schemas';

// Deterministic interview flow. The model only supplies question text; this module decides what may happen next.

export const BEHAVIORAL_TOPIC = 'behavioral';
const THEORY_COUNT = 4;

export type NextStep =
  | 'question' // a new main question must be generated
  | 'await_answer' // the candidate must answer the last question or follow-up
  | 'follow_up_or_next' // main answer received: ask one follow-up, the next question, or finish
  | 'finished';

export type AnswerInput = { answer: string } | { skip: true };

export class InterviewEngineError extends Error {
  constructor(
    readonly code: 'invalid_state' | 'invalid_action',
    message: string,
  ) {
    super(message);
    this.name = 'InterviewEngineError';
  }
}

export function buildSlots(topics: string[]): Slot[] {
  const theory = Array.from({ length: THEORY_COUNT }, (_, i) => ({
    index: i,
    kind: 'theory' as const,
    topic: topics[i % topics.length],
  }));
  return [
    ...theory,
    { index: 4, kind: 'practical', topic: topics[4 % topics.length] },
    { index: 5, kind: 'behavioral', topic: BEHAVIORAL_TOPIC },
  ];
}

export function startInterview(analysis: VacancyAnalysis): InterviewState {
  return parseState({
    version: 1,
    analysis,
    slots: buildSlots(analysis.topics),
    turns: [],
    status: 'in_progress',
  });
}

const sameSlot = (a: Slot, b: Slot | undefined) =>
  !!b && a.index === b.index && a.kind === b.kind && a.topic === b.topic;

function awaitsAnswer(turn: Turn): boolean {
  if (turn.skipped) return false;
  if (turn.answer === undefined) return true;
  return (
    turn.followUp !== undefined &&
    turn.followUpAnswer === undefined &&
    !turn.followUpSkipped
  );
}

function followUpClosed(turn: Turn): boolean {
  return turn.skipped || turn.followUp !== undefined;
}

export function nextStep(state: InterviewState): NextStep {
  if (state.status === 'finished') return 'finished';
  const last = state.turns.at(-1);
  if (!last) return 'question';
  if (awaitsAnswer(last)) return 'await_answer';
  if (!followUpClosed(last)) return 'follow_up_or_next';
  return 'question';
}

export function progress(state: InterviewState) {
  return { current: Math.max(state.turns.length, 1), total: QUESTION_COUNT };
}

function turnErrors(turn: Turn): string | undefined {
  if (
    turn.skipped &&
    (turn.answer ||
      turn.followUp ||
      turn.followUpAnswer ||
      turn.followUpSkipped)
  )
    return 'skipped turn has answer data';
  if (turn.followUp !== undefined && turn.answer === undefined)
    return 'follow-up without main answer';
  if (
    (turn.followUpAnswer !== undefined || turn.followUpSkipped) &&
    turn.followUp === undefined
  )
    return 'follow-up answer without follow-up';
  if (turn.followUpAnswer !== undefined && turn.followUpSkipped)
    return 'follow-up both answered and skipped';
  return undefined;
}

/** Validates untrusted state (schema and cross-field invariants). The server never trusts client status. */
export function parseState(input: unknown): InterviewState {
  const result = interviewStateSchema.safeParse(input);
  if (!result.success)
    throw new InterviewEngineError('invalid_state', 'state schema mismatch');
  const state = result.data;
  const fail = (reason: string) => {
    throw new InterviewEngineError('invalid_state', reason);
  };

  const expected = buildSlots(state.analysis.topics);
  if (!state.slots.every((slot, i) => sameSlot(slot, expected[i])))
    fail('unexpected slots');
  state.turns.forEach((turn, i) => {
    if (!sameSlot(turn.slot, state.slots[i])) fail(`turn ${i} slot mismatch`);
    const error = turnErrors(turn);
    if (error) fail(`turn ${i}: ${error}`);
    if (i < state.turns.length - 1 && awaitsAnswer(turn))
      fail(`turn ${i} unanswered`);
  });

  const last = state.turns.at(-1);
  const allAsked = state.turns.length === QUESTION_COUNT;
  if (state.status === 'finished' && !(allAsked && last && !awaitsAnswer(last)))
    fail('finished before all questions');
  if (
    state.status === 'in_progress' &&
    allAsked &&
    last &&
    followUpClosed(last) &&
    !awaitsAnswer(last)
  )
    fail('complete interview not finished');
  return state;
}

function withLastTurn(state: InterviewState, turn: Turn): InterviewState {
  const turns = [...state.turns.slice(0, -1), turn];
  const done =
    turns.length === QUESTION_COUNT &&
    followUpClosed(turn) &&
    !awaitsAnswer(turn);
  return { ...state, turns, status: done ? 'finished' : 'in_progress' };
}

function requireStep(
  state: InterviewState,
  allowed: NextStep[],
  action: string,
) {
  const step = nextStep(state);
  if (!allowed.includes(step))
    throw new InterviewEngineError(
      'invalid_action',
      `${action} not allowed at ${step}`,
    );
}

export function addQuestion(
  state: InterviewState,
  question: string,
): InterviewState {
  requireStep(state, ['question', 'follow_up_or_next'], 'addQuestion');
  if (state.turns.length >= QUESTION_COUNT)
    throw new InterviewEngineError('invalid_action', 'no slots left');
  const slot = state.slots[state.turns.length];
  return {
    ...state,
    turns: [...state.turns, { slot, question, skipped: false }],
  };
}

export function addFollowUp(
  state: InterviewState,
  followUp: string,
): InterviewState {
  requireStep(state, ['follow_up_or_next'], 'addFollowUp');
  return withLastTurn(state, { ...state.turns.at(-1)!, followUp });
}

/** Ends the interview after the last main answer when no follow-up is asked. */
export function finishInterview(state: InterviewState): InterviewState {
  requireStep(state, ['follow_up_or_next'], 'finishInterview');
  if (state.turns.length !== QUESTION_COUNT)
    throw new InterviewEngineError('invalid_action', 'questions remain');
  return { ...state, status: 'finished' };
}

export function applyAnswer(
  state: InterviewState,
  input: AnswerInput,
): InterviewState {
  requireStep(state, ['await_answer'], 'applyAnswer');
  const turn = state.turns.at(-1)!;
  const onFollowUp = turn.answer !== undefined;

  if ('skip' in input) {
    return withLastTurn(
      state,
      onFollowUp
        ? { ...turn, followUpSkipped: true }
        : { ...turn, skipped: true },
    );
  }
  const answer = input.answer.trim();
  if (answer.length === 0 || answer.length > MAX_ANSWER_LENGTH)
    throw new InterviewEngineError(
      'invalid_action',
      'answer length out of range',
    );
  return withLastTurn(
    state,
    onFollowUp ? { ...turn, followUpAnswer: answer } : { ...turn, answer },
  );
}
