import { z } from 'zod';
import { parseState } from '@/domain/interview-engine';
import { buildPlan } from '@/domain/plan-builder';
import { reviewSchema, type PlanItem } from '@/domain/schemas';
import { questionScore } from '@/domain/scoring';
import { resolveTopic } from '@/server/topics';
import { ValidationError, type Deps } from './common';

const bodySchema = z.strictObject({ state: z.unknown(), review: reviewSchema });

/** POST /api/plan: no model calls; links come only from data/materials (AC-402). */
export async function preparationPlan(
  body: unknown,
  deps: Deps,
): Promise<PlanItem[]> {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) throw new ValidationError();
  const state = parseState(parsed.data.state);
  if (state.status !== 'finished') throw new ValidationError();

  const { rubric, materials } = deps.data;
  // The review comes back from the client: recompute scores in code instead of trusting them.
  let questions;
  try {
    questions = parsed.data.review.questions.map((q, i) => {
      if (q.slotIndex !== i) throw new ValidationError();
      return { ...q, questionScore: questionScore(rubric, q.scores) };
    });
  } catch {
    throw new ValidationError();
  }

  return buildPlan(
    state,
    { ...parsed.data.review, questions },
    rubric,
    (topic) => {
      const resolved = resolveTopic(deps.data, topic);
      return {
        title: resolved.title,
        studyHint: resolved.studyHint,
        materials: (resolved.id ? (materials.get(resolved.id) ?? []) : []).map(
          ({ title, url }) => ({ title, url }),
        ),
      };
    },
  );
}
