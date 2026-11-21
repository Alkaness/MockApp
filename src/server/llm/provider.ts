import { z } from 'zod';
import {
  levelSchema,
  type Lang,
  type Slot,
  type Turn,
  type VacancyAnalysis,
} from '@/domain/schemas';

// Model output contracts. Provider output is untrusted: callers validate it with these schemas.

export const analyzeOutSchema = z.object({
  level: levelSchema,
  topics: z.array(z.string().trim().min(1).max(60)).min(3).max(6),
});

export const questionOutSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  answerIncomplete: z.boolean().optional(),
});

export const reviewOutSchema = z.object({
  scores: z
    .array(
      z.object({
        criterionId: z.string().min(1),
        score: z.union([
          z.literal(1),
          z.literal(2),
          z.literal(3),
          z.literal(4),
          z.literal(5),
        ]),
        reason: z.string().trim().min(1),
      }),
    )
    .min(1),
  strengths: z.array(z.string().trim().min(1)).max(3),
  mistakes: z.array(z.string().trim().min(1)).max(3),
  strongAnswer: z.string().trim().min(1),
});

export type AnalyzeOut = z.infer<typeof analyzeOutSchema>;
export type QuestionOut = z.infer<typeof questionOutSchema>;
export type ReviewOut = z.infer<typeof reviewOutSchema>;

export type LlmCall =
  | { kind: 'analyze'; text: string; language: Lang }
  | {
      kind: 'question';
      analysis: VacancyAnalysis;
      turns: Turn[];
      slot: Slot;
      topicTitle: string;
    }
  | { kind: 'follow_up'; analysis: VacancyAnalysis; turn: Turn }
  | {
      kind: 'review';
      analysis: VacancyAnalysis;
      turn: Turn;
      criterionIds: string[];
    };

export const llmOutSchemas = {
  analyze: analyzeOutSchema,
  question: questionOutSchema,
  follow_up: questionOutSchema,
  review: reviewOutSchema,
} as const;

export interface LlmProvider {
  /** Returns raw model JSON; validate with llmOutSchemas[call.kind]. */
  generate(call: LlmCall): Promise<unknown>;
}

export type LlmErrorCode = 'llm_timeout' | 'llm_invalid' | 'llm_unavailable';

export class LlmError extends Error {
  constructor(
    readonly code: LlmErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'LlmError';
  }
}
