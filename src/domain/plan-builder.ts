import { BEHAVIORAL_TOPIC } from './interview-engine';
import { copy } from '@/ui/copy.uk';
import type { InterviewState, PlanItem, Review, Rubric } from './schemas';

// Preparation plan without AI (AC-401, AC-402). Decision 2026-11-21: always the 3 weakest
// topics, plus further topics scoring below WEAK_BELOW, at most 5. Ties keep slot order.

const MIN_ITEMS = 3;
const MAX_ITEMS = 5;
export const WEAK_BELOW = 3;

export type TopicInfo = {
  title: string;
  studyHint: string | null;
  materials: { title: string; url: string }[];
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;

/** Nearest rubric descriptor level for an average criterion score. */
const level = (score: number): 1 | 3 | 5 => (score < 2 ? 1 : score < 4 ? 3 : 5);

export function buildPlan(
  state: InterviewState,
  review: Review,
  rubric: Rubric,
  topicInfo: (topic: string) => TopicInfo,
): PlanItem[] {
  // The behavioral slot is not a study topic with materials; the plan covers technical topics.
  const topics = new Map<string, Review['questions']>();
  for (const q of review.questions) {
    const topic = state.slots[q.slotIndex].topic;
    if (topic === BEHAVIORAL_TOPIC) continue;
    topics.set(topic, [...(topics.get(topic) ?? []), q]);
  }

  const ranked = [...topics]
    .map(([topic, questions]) => ({
      topic,
      questions,
      score: round1(mean(questions.map((q) => q.questionScore))),
    }))
    .sort((a, b) => a.score - b.score); // stable: equal scores keep slot order

  const chosen = ranked.filter(
    (t, i) => i < MIN_ITEMS || (i < MAX_ITEMS && t.score < WEAK_BELOW),
  );

  return chosen.map(({ topic, questions, score }, i) => {
    const criteria = rubric.criteria.map((c) => ({
      criterion: c,
      score: mean(
        questions.map(
          (q) => q.scores.find((s) => s.criterionId === c.id)!.score,
        ),
      ),
    }));
    // Rubric order breaks ties, so the heaviest criterion wins.
    const weakest = criteria.reduce((a, b) => (b.score < a.score ? b : a));
    const info = topicInfo(topic);
    return {
      topic,
      title: info.title,
      rank: i + 1,
      why: copy.plan.why(
        score,
        weakest.criterion.title,
        weakest.criterion.descriptors[level(weakest.score)],
      ),
      studyHint:
        info.studyHint ??
        copy.plan.customStudyHint(
          weakest.criterion.title,
          weakest.criterion.descriptors[5],
        ),
      materials: info.materials,
    };
  });
}
