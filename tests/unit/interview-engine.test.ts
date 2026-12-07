import { describe, expect, it } from 'vitest';
import {
  addFollowUp,
  addQuestion,
  applyAnswer,
  BEHAVIORAL_TOPIC,
  finishInterview,
  InterviewEngineError,
  nextStep,
  parseState,
  progress,
  startInterview,
} from '@/domain/interview-engine';
import type { InterviewState, VacancyAnalysis } from '@/domain/schemas';

const analysis: VacancyAnalysis = {
  trackId: 'python-backend',
  level: 'junior',
  topics: ['python-core', 'http-rest', 'sql'],
  language: 'uk',
  roleType: 'technical',
};

function answerAll(state: InterviewState, count: number): InterviewState {
  for (let i = 0; i < count; i++) {
    state = addQuestion(state, `Питання ${i + 1}`);
    state = applyAnswer(state, { answer: 'Відповідь' });
  }
  return state;
}

const expectEngineError = (fn: () => unknown, code: string) =>
  expect(fn).toThrow(
    expect.objectContaining({ name: InterviewEngineError.name, code }),
  );

describe('interview engine', () => {
  it('builds 6 slots: 4 theory, 1 practical, 1 behavioral (AC-201)', () => {
    const state = startInterview(analysis);
    expect(state.slots.map((s) => s.kind)).toEqual([
      'theory',
      'theory',
      'theory',
      'theory',
      'practical',
      'behavioral',
    ]);
    expect(state.slots.map((s) => s.topic)).toEqual([
      'python-core',
      'http-rest',
      'sql',
      'python-core',
      'http-rest',
      BEHAVIORAL_TOPIC,
    ]);
    expect(nextStep(state)).toBe('question');
  });

  it('runs the full path without follow-ups and refuses a seventh question', () => {
    let state = answerAll(startInterview(analysis), 6);
    expect(progress(state)).toEqual({ current: 6, total: 6 });
    expect(nextStep(state)).toBe('follow_up_or_next');
    expectEngineError(() => addQuestion(state, 'Сьоме'), 'invalid_action');
    state = finishInterview(state);
    expect(state.status).toBe('finished');
    expect(parseState(state)).toEqual(state);
    expectEngineError(() => addQuestion(state, 'Сьоме'), 'invalid_action');
  });

  it('allows at most one follow-up per question (AC-202)', () => {
    let state = addQuestion(startInterview(analysis), 'Що таке генератор?');
    state = applyAnswer(state, { answer: 'Функція з yield' });
    state = addFollowUp(state, 'А як працює send()?');
    expect(nextStep(state)).toBe('await_answer');
    state = applyAnswer(state, { answer: 'Передає значення' });
    expect(state.turns[0]).toMatchObject({
      followUpAnswer: 'Передає значення',
    });
    expect(nextStep(state)).toBe('question');
    expectEngineError(() => addFollowUp(state, 'Ще одне'), 'invalid_action');
  });

  it('marks «Не знаю» as skipped, moves on and forbids a follow-up (AC-203)', () => {
    let state = addQuestion(startInterview(analysis), 'Питання');
    state = applyAnswer(state, { skip: true });
    expect(state.turns[0]).toMatchObject({ skipped: true });
    expect(state.turns[0].answer).toBeUndefined();
    expect(nextStep(state)).toBe('question');
    expectEngineError(() => addFollowUp(state, 'Уточнення'), 'invalid_action');
    expect(progress(addQuestion(state, 'Друге'))).toEqual({
      current: 2,
      total: 6,
    });
  });

  it('skipping the follow-up keeps the main answer and completes the turn', () => {
    let state = addQuestion(startInterview(analysis), 'Питання');
    state = applyAnswer(state, { answer: 'Відповідь' });
    state = applyAnswer(addFollowUp(state, 'Уточнення'), { skip: true });
    expect(state.turns[0]).toMatchObject({
      answer: 'Відповідь',
      skipped: false,
      followUpSkipped: true,
    });
    expect(nextStep(state)).toBe('question');
  });

  it('finishes automatically when the last question is skipped', () => {
    let state = answerAll(startInterview(analysis), 5);
    state = applyAnswer(addQuestion(state, 'Останнє'), { skip: true });
    expect(state.status).toBe('finished');
    expect(nextStep(state)).toBe('finished');
  });

  it('rejects answers out of order or out of range (AC-206)', () => {
    const empty = startInterview(analysis);
    expectEngineError(
      () => applyAnswer(empty, { answer: 'x' }),
      'invalid_action',
    );
    const asked = addQuestion(empty, 'Питання');
    expectEngineError(() => addQuestion(asked, 'Ще'), 'invalid_action');
    expectEngineError(
      () => applyAnswer(asked, { answer: '   ' }),
      'invalid_action',
    );
    expectEngineError(
      () => applyAnswer(asked, { answer: 'a'.repeat(4001) }),
      'invalid_action',
    );
    expect(
      applyAnswer(asked, { answer: 'a'.repeat(4000) }).turns[0].answer,
    ).toHaveLength(4000);
  });

  describe('parseState rejects tampered client state', () => {
    const base = applyAnswer(addQuestion(startInterview(analysis), 'Питання'), {
      answer: 'Так',
    });
    const cases: [string, (s: InterviewState) => unknown][] = [
      ['seventh slot', (s) => ({ ...s, slots: [...s.slots, s.slots[0]] })],
      [
        'swapped slot kind',
        (s) => ({
          ...s,
          slots: s.slots.map((x, i) =>
            i === 4 ? { ...x, kind: 'theory' } : x,
          ),
        }),
      ],
      ['finished early', (s) => ({ ...s, status: 'finished' })],
      [
        'answer data on skipped turn',
        (s) => ({ ...s, turns: [{ ...s.turns[0], skipped: true }] }),
      ],
      [
        'follow-up answer without follow-up',
        (s) => ({ ...s, turns: [{ ...s.turns[0], followUpAnswer: 'x' }] }),
      ],
      [
        'unanswered turn before last',
        (s) => ({
          ...s,
          turns: [
            { ...s.turns[0], answer: undefined },
            { ...s.turns[0], slot: s.slots[1] },
          ],
        }),
      ],
      [
        'turn slot mismatch',
        (s) => ({ ...s, turns: [{ ...s.turns[0], slot: s.slots[3] }] }),
      ],
      ['unknown version', (s) => ({ ...s, version: 2 })],
    ];
    it.each(cases)('%s', (_, tamper) => {
      expectEngineError(() => parseState(tamper(base)), 'invalid_state');
    });

    it('rejects in_progress status for a fully completed interview', () => {
      const done = applyAnswer(
        addQuestion(answerAll(startInterview(analysis), 5), 'Останнє'),
        {
          skip: true,
        },
      );
      expectEngineError(
        () => parseState({ ...done, status: 'in_progress' }),
        'invalid_state',
      );
    });
  });
});
