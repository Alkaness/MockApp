import { describe, expect, it } from 'vitest';
import { overallScore, questionScore } from '@/domain/scoring';
import { loadData } from '@/server/data-loader';

const { rubric } = loadData();
const scores = (
  c: 1 | 2 | 3 | 4 | 5,
  m: 1 | 2 | 3 | 4 | 5,
  l: 1 | 2 | 3 | 4 | 5,
) =>
  [
    { criterionId: 'correctness', score: c, reason: 'r' },
    { criterionId: 'completeness', score: m, reason: 'r' },
    { criterionId: 'clarity', score: l, reason: 'r' },
  ] as const;

describe('scoring (AC-302)', () => {
  it('weights criteria by the rubric (0.5/0.3/0.2) and rounds to 0.1', () => {
    expect(questionScore(rubric, [...scores(5, 3, 1)])).toBe(3.6);
    expect(questionScore(rubric, [...scores(3, 3, 3)])).toBe(3);
    expect(questionScore(rubric, [...scores(2, 3, 2)].reverse())).toBe(2.3);
  });

  it('refuses scores that do not cover every criterion once', () => {
    expect(() =>
      questionScore(rubric, [...scores(5, 5, 5)].slice(1)),
    ).toThrow();
    const dup = [...scores(5, 5, 5)];
    dup[2] = { ...dup[0] };
    expect(() => questionScore(rubric, dup)).toThrow();
  });

  it('averages question scores', () => {
    expect(overallScore([1, 3, 3, 3, 3, 3])).toBe(2.7);
    expect(overallScore([5, 5, 5, 5, 5, 5])).toBe(5);
  });
});
