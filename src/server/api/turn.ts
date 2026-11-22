import { z } from 'zod';
import {
  addFollowUp,
  addQuestion,
  applyAnswer,
  finishInterview,
  nextStep,
  parseState,
  progress,
} from '@/domain/interview-engine';
import {
  MAX_ANSWER_LENGTH,
  QUESTION_COUNT,
  type InterviewState,
} from '@/domain/schemas';
import { resolveTopic } from '@/server/topics';
import { copy } from '@/ui/copy.uk';
import { callModel, ValidationError, type Deps } from './common';

const bodySchema = z.strictObject({
  state: z.unknown(),
  answer: z.string().optional(),
  skip: z.literal(true).optional(),
});

type NextType = 'question' | 'follow_up' | 'finished';

const reply = (state: InterviewState, type: NextType, text?: string) => ({
  state,
  next: { type, text, progress: progress(state) },
});

/**
 * POST /api/interview/turn: applies the answer or skip, then the engine decides the next step.
 * The model only writes question text and flags an incomplete answer (AC-201-AC-203).
 * The response never contains scores or model answers (AC-204).
 */
export async function interviewTurn(body: unknown, deps: Deps) {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) throw new ValidationError();
  const { answer, skip } = parsed.data;
  if (answer !== undefined && skip) throw new ValidationError();
  if (answer !== undefined && answer.trim().length > MAX_ANSWER_LENGTH)
    throw new ValidationError(copy.errors.answerTooLong);

  let state = parseState(parsed.data.state);
  if (skip) state = applyAnswer(state, { skip: true });
  else if (answer !== undefined) state = applyAnswer(state, { answer });
  if (nextStep(state) === 'await_answer') throw new ValidationError();

  if (nextStep(state) === 'follow_up_or_next') {
    const out = await callModel(deps, {
      kind: 'follow_up',
      analysis: state.analysis,
      turn: state.turns.at(-1)!,
    });
    if (out.answerIncomplete) {
      state = addFollowUp(state, out.question);
      return reply(state, 'follow_up', out.question);
    }
    if (state.turns.length === QUESTION_COUNT) state = finishInterview(state);
  }
  if (nextStep(state) === 'finished') return reply(state, 'finished');

  const slot = state.slots[state.turns.length];
  const out = await callModel(deps, {
    kind: 'question',
    analysis: state.analysis,
    turns: state.turns,
    slot,
    topicTitle: resolveTopic(deps.data, slot.topic).title,
  });
  state = addQuestion(state, out.question);
  return reply(state, 'question', out.question);
}
