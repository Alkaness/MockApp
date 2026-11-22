import type { CriterionScore, Rubric } from './schemas';

// AC-302: scores are computed in code from rubric weights, never taken from the model.

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Weighted mean of criterion scores, rounded to 0.1. Expects exactly one score per rubric criterion. */
export function questionScore(rubric: Rubric, scores: CriterionScore[]) {
  const byId = new Map(scores.map((s) => [s.criterionId, s.score]));
  if (
    scores.length !== rubric.criteria.length ||
    rubric.criteria.some((c) => !byId.has(c.id))
  )
    throw new Error('scores must cover every rubric criterion once');
  return round1(
    rubric.criteria.reduce((sum, c) => sum + c.weight * byId.get(c.id)!, 0),
  );
}

/** Mean of question scores, rounded to 0.1. */
export function overallScore(questionScores: number[]) {
  return round1(
    questionScores.reduce((sum, s) => sum + s, 0) / questionScores.length,
  );
}
