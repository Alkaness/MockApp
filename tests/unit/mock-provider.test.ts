import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addFollowUp,
  addQuestion,
  applyAnswer,
  finishInterview,
  nextStep,
  startInterview,
} from '@/domain/interview-engine';
import type { InterviewState, VacancyAnalysis } from '@/domain/schemas';
import { loadData } from '@/server/data-loader';
import { parseEnvironment } from '@/server/environment';
import { createProvider } from '@/server/llm';
import { MockProvider } from '@/server/llm/mock';
import { LlmError, llmOutSchemas, type LlmCall } from '@/server/llm/provider';

const data = loadData();

const provider = new MockProvider();
const criterionIds = ['correctness', 'completeness', 'clarity'];

async function call<K extends LlmCall['kind']>(
  input: Extract<LlmCall, { kind: K }>,
) {
  return llmOutSchemas[input.kind].parse(
    await provider.generate(input),
  ) as never;
}

describe('MockProvider', () => {
  const fetchSpy = vi.fn(() =>
    Promise.reject(new Error('network is forbidden in mock mode')),
  );
  beforeEach(() => vi.stubGlobal('fetch', fetchSpy));
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchSpy.mockClear();
  });

  it('drives a full interview where every call matches its schema, without network (AC-501)', async () => {
    const analyzed: Pick<VacancyAnalysis, 'level' | 'topics' | 'roleType'> =
      await call({
        kind: 'analyze',
        text: 'Шукаємо junior-розробника',
        language: 'uk',
      });
    let state: InterviewState = startInterview({
      trackId: 'custom',
      language: 'uk',
      ...analyzed,
    });
    // Even slots get a short answer (triggers a follow-up), odd slots a long one.
    const answerFor = (slotIndex: number) =>
      slotIndex % 2 === 0 ? 'Коротко' : 'Детальна відповідь '.repeat(10);

    while (nextStep(state) !== 'finished') {
      const step = nextStep(state);
      if (step === 'question') {
        const slot = state.slots[state.turns.length];
        const out: { question: string } = await call({
          kind: 'question',
          analysis: state.analysis,
          turns: state.turns,
          slot,
          topicTitle: slot.topic,
        });
        state = addQuestion(state, out.question);
        state = applyAnswer(state, { answer: answerFor(slot.index) });
      } else if (step === 'follow_up_or_next') {
        const last = state.turns.at(-1)!;
        const out: { question: string; answerIncomplete?: boolean } =
          await call({
            kind: 'follow_up',
            analysis: state.analysis,
            turn: last,
          });
        if (out.answerIncomplete) {
          state = applyAnswer(addFollowUp(state, out.question), {
            answer: 'Приклад з проєкту',
          });
        } else if (state.turns.length === 6) {
          state = finishInterview(state);
        } else {
          const slot = state.slots[state.turns.length];
          const next: { question: string } = await call({
            kind: 'question',
            analysis: state.analysis,
            turns: state.turns,
            slot,
            topicTitle: slot.topic,
          });
          state = applyAnswer(addQuestion(state, next.question), {
            answer: answerFor(slot.index),
          });
        }
      }
    }

    expect(state.turns).toHaveLength(6);
    expect(state.turns.some((t) => t.followUp)).toBe(true);
    expect(state.turns.some((t) => !t.followUp)).toBe(true);
    for (const turn of state.turns) {
      const review: { scores: { criterionId: string }[] } = await call({
        kind: 'review',
        analysis: state.analysis,
        turn,
        criterionIds,
      });
      expect(review.scores.map((s) => s.criterionId)).toEqual(criterionIds);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('is deterministic for the same input', async () => {
    const turn = {
      slot: { index: 0, kind: 'theory' as const, topic: 'SQL' },
      question: 'q',
      answer: 'a',
      skipped: false,
    };
    const input: LlmCall = {
      kind: 'review',
      analysis: {
        trackId: 'custom',
        level: 'junior',
        topics: ['a', 'b', 'c'],
        language: 'uk',
        roleType: 'technical',
      },
      turn,
      criterionIds,
    };
    expect(await provider.generate(input)).toEqual(
      await provider.generate(input),
    );
  });

  it('flags short answers as incomplete and long ones as complete', async () => {
    const analysis: VacancyAnalysis = {
      trackId: 'custom',
      level: 'junior',
      topics: ['a', 'b', 'c'],
      language: 'uk',
      roleType: 'technical',
    };
    const turn = (answer: string) => ({
      slot: { index: 0, kind: 'theory' as const, topic: 'a' },
      question: 'q',
      answer,
      skipped: false,
    });
    const short: { answerIncomplete?: boolean } = await call({
      kind: 'follow_up',
      analysis,
      turn: turn('Так'),
    });
    const long: { answerIncomplete?: boolean } = await call({
      kind: 'follow_up',
      analysis,
      turn: turn('x'.repeat(200)),
    });
    expect(short.answerIncomplete).toBe(true);
    expect(long.answerIncomplete).toBe(false);
  });
});

describe('createProvider', () => {
  it('returns the mock provider in mock mode', () => {
    expect(createProvider(parseEnvironment({}), data)).toBeInstanceOf(
      MockProvider,
    );
  });

  it('refuses the real provider without a key, URL or model', () => {
    expect(() =>
      createProvider(
        parseEnvironment({ LLM_PROVIDER: 'openai-compatible' }),
        data,
      ),
    ).toThrow(LlmError);
  });
});
