import { z } from 'zod';
import { parseState } from '@/domain/interview-engine';
import type { QuestionReview, Review } from '@/domain/schemas';
import { overallScore, questionScore } from '@/domain/scoring';
import { copy } from '@/ui/copy.uk';
import { callModel, ValidationError, type Deps } from './common';

const CONCURRENCY = 3;

const bodySchema = z.strictObject({ state: z.unknown() });

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

/** POST /api/interview/evaluate: one model review per turn; all scores are computed in code (AC-301-AC-304). */
export async function evaluateInterview(
  body: unknown,
  deps: Deps,
): Promise<Review> {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) throw new ValidationError();
  const state = parseState(parsed.data.state);
  if (state.status !== 'finished') throw new ValidationError();

  const { rubric } = deps.data;
  const criterionIds = rubric.criteria.map((c) => c.id);
  const coversRubric = (ids: string[]) =>
    ids.length === criterionIds.length &&
    criterionIds.every((id) => ids.includes(id));

  const questions = await mapLimit(
    state.turns,
    CONCURRENCY,
    async (turn): Promise<QuestionReview> => {
      const out = await callModel(
        deps,
        { kind: 'review', analysis: state.analysis, turn, criterionIds },
        (o) =>
          coversRubric(o.scores.map((s) => s.criterionId)) ? o : undefined,
      );
      // AC-304: a skipped question scores 1 on every criterion; only the strong answer comes from the model.
      const scores = turn.skipped
        ? criterionIds.map((criterionId) => ({
            criterionId,
            score: 1 as const,
            reason: copy.review.skippedReason,
          }))
        : out.scores;
      return {
        slotIndex: turn.slot.index,
        scores,
        strengths: turn.skipped ? [] : out.strengths,
        mistakes: turn.skipped ? [] : out.mistakes,
        strongAnswer: out.strongAnswer,
        questionScore: questionScore(rubric, scores),
      };
    },
  );

  return {
    overall: overallScore(questions.map((q) => q.questionScore)),
    questions,
  };
}
