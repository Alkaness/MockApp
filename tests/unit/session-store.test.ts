import { beforeEach, describe, expect, it } from 'vitest';
import {
  addFollowUp,
  addQuestion,
  applyAnswer,
  startInterview,
} from '@/domain/interview-engine';
import { loadSession, resumeNext, saveSession } from '@/ui/session-store';

const analysis = {
  trackId: 'qa',
  level: 'junior' as const,
  topics: ['qa-fundamentals', 'test-design', 'http-rest'],
  language: 'uk' as const,
  roleType: 'non-technical' as const,
};

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as Storage;
});

describe('session store (FR-014)', () => {
  it('round-trips a session and drops one whose state breaks invariants', () => {
    const state = addQuestion(startInterview(analysis), 'Питання?');
    const session = {
      stage: 'interview' as const,
      vacancy: { text: '', trackId: 'qa' },
      analysis,
      interview: { state, answer: 'чернетка' },
      finished: null,
      review: null,
      plan: null,
    };
    saveSession(session);
    expect(loadSession()).toEqual(session);
    expect(loadSession()!.interview!.state.analysis.roleType).toBe(
      'non-technical',
    );

    const [key] = store.keys();
    const broken = structuredClone(session);
    broken.interview.state.turns[0].skipped = true;
    broken.interview.state.turns[0].answer = 'x'; // skipped turn with an answer
    store.set(key, JSON.stringify(broken));
    expect(loadSession()).toBeNull();
    expect(store.size).toBe(0);

    store.set(key, '{not json');
    expect(loadSession()).toBeNull();

    // Saved before role types existed: still valid, read as technical (the only kind then).
    const legacy = structuredClone(session) as Record<string, unknown> & {
      analysis: Record<string, unknown>;
    };
    delete legacy.analysis.roleType;
    store.set(key, JSON.stringify(legacy));
    expect(loadSession()!.analysis!.roleType).toBe('technical');
  });

  it('resumes the pending question or follow-up without a server call', () => {
    const asked = addQuestion(startInterview(analysis), 'Питання?');
    expect(resumeNext(asked)).toMatchObject({
      type: 'question',
      text: 'Питання?',
    });
    const followUp = addFollowUp(
      applyAnswer(asked, { answer: 'коротко' }),
      'Уточніть?',
    );
    expect(resumeNext(followUp)).toMatchObject({
      type: 'follow_up',
      text: 'Уточніть?',
    });
    expect(resumeNext(startInterview(analysis))).toBeNull();
  });
});
