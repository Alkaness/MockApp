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
