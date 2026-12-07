import { z } from 'zod';

export const QUESTION_COUNT = 6;
export const MAX_ANSWER_LENGTH = 4000;

export const levelSchema = z.enum(['intern', 'junior', 'middle']);
export const langSchema = z.enum(['uk', 'en']);
export const roleTypeSchema = z.enum(['technical', 'non-technical', 'hybrid']);

export const vacancyAnalysisSchema = z.object({
  trackId: z.string().min(1),
  level: levelSchema,
  topics: z.array(z.string().trim().min(1).max(60)).min(3).max(6),
  language: langSchema,
  // Default keeps sessions saved before role types (all technical) valid after an update.
  roleType: roleTypeSchema.default('technical'),
});

export const slotKindSchema = z.enum(['theory', 'practical', 'behavioral']);

export const slotSchema = z.object({
  index: z
    .number()
    .int()
    .min(0)
    .max(QUESTION_COUNT - 1),
  kind: slotKindSchema,
  topic: z.string().min(1).max(60),
});

const answerSchema = z.string().trim().min(1).max(MAX_ANSWER_LENGTH);

export const turnSchema = z.object({
  slot: slotSchema,
  question: z.string().min(1),
  answer: answerSchema.optional(),
  followUp: z.string().min(1).optional(),
  followUpAnswer: answerSchema.optional(),
  // Not in the original plan type: marks «Не знаю» pressed on the follow-up, so the turn counts as complete.
  followUpSkipped: z.boolean().optional(),
  skipped: z.boolean(),
});

export const interviewStateSchema = z.object({
  version: z.literal(1),
  analysis: vacancyAnalysisSchema,
  slots: z.array(slotSchema).length(QUESTION_COUNT),
  turns: z.array(turnSchema).max(QUESTION_COUNT),
  status: z.enum(['in_progress', 'finished']),
});

export type Level = z.infer<typeof levelSchema>;
export type Lang = z.infer<typeof langSchema>;
export type RoleType = z.infer<typeof roleTypeSchema>;
export type VacancyAnalysis = z.infer<typeof vacancyAnalysisSchema>;
export type SlotKind = z.infer<typeof slotKindSchema>;
export type Slot = z.infer<typeof slotSchema>;
export type Turn = z.infer<typeof turnSchema>;
export type InterviewState = z.infer<typeof interviewStateSchema>;

// Data files under data/ (FR-007). Rubric and topics are data, not code (principle 5).

const idSchema = z.string().regex(/^[a-z0-9-]+$/);

export const trackTopicSchema = z.object({
  id: idSchema.max(60),
  title: z.string().trim().min(1).max(60),
  studyHint: z.string().trim().min(1),
});

export const trackSchema = z
  .object({
    id: idSchema,
    title: z.string().trim().min(1),
    level: levelSchema,
    roleType: roleTypeSchema.default('technical'),
    sampleVacancy: z.string().trim().min(300).max(600),
    topics: z.array(trackTopicSchema).min(3).max(6),
  })
  .refine(
    (track) =>
      new Set(track.topics.map((topic) => topic.id)).size ===
      track.topics.length,
    { message: 'topic ids must be unique', path: ['topics'] },
  );

export const rubricSchema = z
  .object({
    id: idSchema,
    scale: z.object({ min: z.literal(1), max: z.literal(5) }),
    criteria: z
      .array(
        z.object({
          id: idSchema,
          title: z.string().trim().min(1),
          weight: z.number().positive().max(1),
          descriptors: z.object({
            1: z.string().trim().min(1),
            3: z.string().trim().min(1),
            5: z.string().trim().min(1),
          }),
        }),
      )
      .min(1),
  })
  .refine(
    (r) =>
      Math.abs(r.criteria.reduce((sum, c) => sum + c.weight, 0) - 1) < 1e-9,
    {
      message: 'criterion weights must sum to 1',
    },
  )
  .refine(
    (r) => new Set(r.criteria.map((c) => c.id)).size === r.criteria.length,
    {
      message: 'criterion ids must be unique',
    },
  );

export const materialsSchema = z
  .object({
    topicId: idSchema,
    items: z
      .array(
        z.object({
          title: z.string().trim().min(1),
          url: z.url({ protocol: /^https$/ }),
          language: langSchema,
        }),
      )
      .min(3)
      .max(5),
  })
  .refine(
    (materials) =>
      new Set(materials.items.map((item) => item.url)).size ===
      materials.items.length,
    { message: 'material urls must be unique', path: ['items'] },
  );

export type Track = z.infer<typeof trackSchema>;
export type Rubric = z.infer<typeof rubricSchema>;
export type Materials = z.infer<typeof materialsSchema>;

// Review output (plan.md). questionScore and overall are computed by scoring.ts, never by the model.

export const criterionScoreSchema = z.object({
  criterionId: z.string().min(1),
  score: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  reason: z.string().trim().min(1),
});

export const questionReviewSchema = z.object({
  slotIndex: z
    .number()
    .int()
    .min(0)
    .max(QUESTION_COUNT - 1),
  scores: z.array(criterionScoreSchema).min(1),
  strengths: z.array(z.string().trim().min(1)).max(3),
  mistakes: z.array(z.string().trim().min(1)).max(3),
  strongAnswer: z.string().trim().min(1),
  questionScore: z.number().min(1).max(5),
});

export const reviewSchema = z.object({
  overall: z.number().min(1).max(5),
  questions: z.array(questionReviewSchema).length(QUESTION_COUNT),
});

export type CriterionScore = z.infer<typeof criterionScoreSchema>;
export type QuestionReview = z.infer<typeof questionReviewSchema>;
export type Review = z.infer<typeof reviewSchema>;

export const planItemSchema = z.object({
  topic: z.string().min(1).max(60), // catalog id or custom text, as in Slot.topic; reused for AC-403
  title: z.string().min(1), // not in the original plan type: display title for the topic
  rank: z.number().int().min(1),
  why: z.string().min(1),
  studyHint: z.string().min(1),
  materials: z.array(z.object({ title: z.string(), url: z.string() })),
});

export type PlanItem = z.infer<typeof planItemSchema>;
