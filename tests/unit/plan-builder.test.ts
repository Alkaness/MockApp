import { describe, expect, it } from 'vitest';
import { startInterview } from '@/domain/interview-engine';
import { buildPlan, type TopicInfo } from '@/domain/plan-builder';
import type { QuestionReview, Review } from '@/domain/schemas';
import { loadData } from '@/server/data-loader';
import { copy } from '@/ui/copy.uk';

const { rubric } = loadData();
type S = 1 | 2 | 3 | 4 | 5;

const question = (
  slotIndex: number,
  score: S,
  clarity: S = score,
): QuestionReview => ({
  slotIndex,
  scores: [
    { criterionId: 'correctness', score, reason: 'r' },
    { criterionId: 'completeness', score, reason: 'r' },
    { criterionId: 'clarity', score: clarity, reason: 'r' },
  ],
  strengths: [],
  mistakes: [],
  strongAnswer: 'a',
  questionScore: score, // buildPlan trusts questionScore; the route recomputes it
});

const review = (scores: S[]): Review => ({
  overall: 3,
  questions: scores.map((s, i) => question(i, s)),
});

const info = (topic: string): TopicInfo =>
  topic.startsWith('custom')
    ? { title: topic, studyHint: null, materials: [] }
    : {
        title: `T ${topic}`,
        studyHint: `hint ${topic}`,
        materials: [{ title: 'm', url: `https://x/${topic}` }],
      };

// Five topics: slots 0-3 theory a-d, slot 4 practical e, slot 5 behavioral.
const state = startInterview({
  trackId: 'custom',
  level: 'junior',
  topics: ['a', 'b', 'c', 'd', 'e'],
  language: 'uk',
  roleType: 'technical',
});

describe('buildPlan (AC-401, AC-402)', () => {
  it('orders from the weakest topic and keeps slot order on ties', () => {
    const plan = buildPlan(state, review([4, 2, 4, 2, 1, 1]), rubric, info);
    expect(plan.map((p) => [p.topic, p.rank])).toEqual([
      ['e', 1],
      ['b', 2],
      ['d', 3],
    ]);
  });

  it('always lists 3 topics, adds weak ones below 3.0 up to 5, and skips the behavioral slot', () => {
    expect(
      buildPlan(state, review([5, 5, 5, 5, 5, 1]), rubric, info),
    ).toHaveLength(3);
    expect(
      buildPlan(state, review([2, 2, 2, 2, 5, 1]), rubric, info),
    ).toHaveLength(4);
    const all = buildPlan(state, review([1, 1, 1, 1, 1, 1]), rubric, info);
    expect(all.map((p) => p.topic)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('averages a topic asked twice and explains the weakest criterion with its descriptor', () => {
    const three = startInterview({
      trackId: 'custom',
      level: 'junior',
      topics: ['a', 'b', 'c'],
      language: 'uk',
      roleType: 'technical',
    });
    // Topic a: slots 0 and 3 -> mean(2, 4) = 3; topic b: slots 1 and 4.
    const r: Review = {
      overall: 3,
      questions: [
        question(0, 2),
        question(1, 5, 1),
        question(2, 5),
        question(3, 4),
        question(4, 5, 1),
        question(5, 3),
      ],
    };
    const plan = buildPlan(three, r, rubric, info);
    expect(plan[0]).toMatchObject({
      topic: 'a',
      why: expect.stringContaining('3,0 з 5'),
    });
    const clarity = rubric.criteria.find((c) => c.id === 'clarity')!;
    const b = plan.find((p) => p.topic === 'b')!;
    expect(b.why).toContain(clarity.descriptors[1].toLocaleLowerCase('uk'));
  });

  it('gives a custom topic no links and a study hint from the rubric only', () => {
    const custom = startInterview({
      trackId: 'custom',
      level: 'junior',
      topics: ['custom-x', 'b', 'c'],
      language: 'uk',
      roleType: 'technical',
    });
    const item = buildPlan(custom, review([1, 5, 5, 1, 5, 5]), rubric, info)[0];
    expect(item.topic).toBe('custom-x');
    expect(item.materials).toEqual([]);
    expect(item.studyHint).toBe(
      copy.plan.customStudyHint(
        rubric.criteria[0].title,
        rubric.criteria[0].descriptors[5],
      ),
    );
  });
});
