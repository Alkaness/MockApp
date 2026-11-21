import { z } from 'zod';

export const QUESTION_COUNT = 6;
export const MAX_ANSWER_LENGTH = 4000;

export const levelSchema = z.enum(['intern', 'junior', 'middle']);
export const langSchema = z.enum(['uk', 'en']);

export const vacancyAnalysisSchema = z.object({
  trackId: z.string().min(1),
  level: levelSchema,
  topics: z.array(z.string().trim().min(1).max(60)).min(3).max(6),
  language: langSchema,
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
export type VacancyAnalysis = z.infer<typeof vacancyAnalysisSchema>;
export type SlotKind = z.infer<typeof slotKindSchema>;
export type Slot = z.infer<typeof slotSchema>;
export type Turn = z.infer<typeof turnSchema>;
export type InterviewState = z.infer<typeof interviewStateSchema>;

// Data files under data/ (FR-007). Rubric and topics are data, not code (principle 5).

const idSchema = z.string().regex(/^[a-z0-9-]+$/);

export const trackTopicSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1).max(60),
  studyHint: z.string().trim().min(1),
});

export const trackSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1),
  level: levelSchema,
  sampleVacancy: z.string().trim().min(300).max(600),
  topics: z.array(trackTopicSchema).min(3).max(6),
});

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
            1: z.string().min(1),
            3: z.string().min(1),
            5: z.string().min(1),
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

export const materialsSchema = z.object({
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
});

export type Track = z.infer<typeof trackSchema>;
export type Rubric = z.infer<typeof rubricSchema>;
export type Materials = z.infer<typeof materialsSchema>;
