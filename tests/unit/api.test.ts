import { describe, expect, it, vi } from 'vitest';
import { startInterview } from '@/domain/interview-engine';
import type { InterviewState } from '@/domain/schemas';
import { analyzeVacancy } from '@/server/api/analyze';
import { respond, type Deps } from '@/server/api/common';
import { evaluateInterview } from '@/server/api/evaluate';
import { preparationPlan } from '@/server/api/plan';
import { interviewTurn } from '@/server/api/turn';
import { loadData } from '@/server/data-loader';
import { parseEnvironment } from '@/server/environment';
import { createProvider } from '@/server/llm';
import { MockProvider } from '@/server/llm/mock';
import type { LlmCall, LlmProvider } from '@/server/llm/provider';
import { copy } from '@/ui/copy.uk';

const data = loadData();
const mock = new MockProvider();

/** Wraps MockProvider; `override` may replace the output of a given call number (1-based). */
function stubProvider(
  override: (call: LlmCall, n: number) => unknown = () => undefined,
) {
  let n = 0;
  const generate = vi.fn<LlmProvider['generate']>(async (call) => {
    const replaced = await override(call, ++n);
    return replaced === undefined ? mock.generate(call) : replaced;
  });
  const provider: LlmProvider = { generate };
  return { generate, deps: { data, provider: () => provider, timeoutMs: 50 } };
}

async function post(
  handler: (body: unknown, deps: Deps) => Promise<unknown>,
  body: unknown,
  deps: Deps,
) {
  const request = new Request('http://localhost/api', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const response = await respond(request, handler, () => deps);
  return { status: response.status, json: await response.json() };
}

const vacancy = (length: number) =>
  'Вакансія Python. '.repeat(500).slice(0, length);

describe('POST /api/vacancy/analyze', () => {
  it('takes template topics without calling the model (AC-103)', async () => {
    const { deps, generate } = stubProvider();
    const { status, json } = await post(
      analyzeVacancy,
      { trackId: 'qa', language: 'uk' },
      deps,
    );
    expect(status).toBe(200);
    expect(json.trackId).toBe('qa');
    expect(json.topics).toEqual(
      data.tracks.find((t) => t.id === 'qa')!.topics.map((t) => t.id),
    );
    expect(generate).not.toHaveBeenCalled();
  });

  it.each([
    [199, 400],
    [200, 200],
    [8000, 200],
    [8001, 400],
  ])(
    'vacancy of %i characters gives %i (AC-101, AC-102)',
    async (length, expected) => {
      const { deps } = stubProvider();
      const { status, json } = await post(
        analyzeVacancy,
        { text: vacancy(length), language: 'uk' },
        deps,
      );
      expect(status).toBe(expected);
      if (expected === 400)
        expect(json.error.message).toBe(copy.errors.vacancyLength);
    },
  );

  it.each([
    [
      'Sales Manager B2B SaaS. Шукаємо менеджера з продажу B2B SaaS-продукту для складського обліку. Обов’язки: пошук і кваліфікація лідів, демо разом з engineering-командою, робота із запереченнями, ведення угод у CRM, виконання квартального плану продажів. Вимоги: від 1 року в B2B-продажах, переговори, англійська B1.',
      'non-technical',
    ],
    [
      'Backend Developer Node.js. Шукаємо junior backend-розробника в продуктову команду. Обов’язки: розробка REST API на Node.js і TypeScript, робота з PostgreSQL, unit-тести, участь у code review. Вимоги: JavaScript або TypeScript, основи HTTP, SQL, Git; плюсом буде Docker і NestJS.',
      'technical',
    ],
    [
      'Presales Engineer. Шукаємо presales-інженера для B2B SaaS-платформи інтеграцій. Обов’язки: виявлення потреб клієнта разом з менеджером з продажу, технічні демо, відповіді на RFP, пояснення інтеграцій через REST API і вебхуки. Вимоги: досвід роботи з клієнтами, базове розуміння HTTP API і JSON.',
      'hybrid',
    ],
  ])('offline analysis detects the role type: %s', async (text, roleType) => {
    const { deps } = stubProvider();
    const { status, json } = await post(
      analyzeVacancy,
      { text, language: 'uk' },
      deps,
    );
    expect(status).toBe(200);
    expect(json.roleType).toBe(roleType);
    if (roleType === 'non-technical')
      expect(json.topics.join(' ')).not.toMatch(/API|SQL|код/);
  });

  it('keeps the role type from the model and fills technical for templates', async () => {
    const { deps } = stubProvider((call) =>
      call.kind === 'analyze'
        ? { roleType: 'hybrid', level: 'junior', topics: ['a', 'b', 'c'] }
        : undefined,
    );
    const custom = await post(
      analyzeVacancy,
      { text: vacancy(300), language: 'uk' },
      deps,
    );
    expect(custom.json.roleType).toBe('hybrid');
    const template = await post(
      analyzeVacancy,
      { trackId: 'qa', language: 'uk' },
      deps,
    );
    expect(template.json.roleType).toBe('technical');
  });

  it('rejects an unknown template and a malformed body', async () => {
    const { deps } = stubProvider();
    expect(
      (await post(analyzeVacancy, { trackId: 'rust', language: 'uk' }, deps))
        .status,
    ).toBe(400);
    expect(
      (await post(analyzeVacancy, '{not json', deps)).json.error.code,
    ).toBe('validation');
    expect(
      (
        await post(
          analyzeVacancy,
          { text: vacancy(300), trackId: 'qa', language: 'uk' },
          deps,
        )
      ).status,
    ).toBe(400);
  });

  it('retries once after invalid JSON and then succeeds (AC-303)', async () => {
    const { deps, generate } = stubProvider((_, n) =>
      n === 1 ? 'not json' : undefined,
    );
    const { status, json } = await post(
      analyzeVacancy,
      { text: vacancy(300), language: 'uk' },
      deps,
    );
    expect(status).toBe(200);
    expect(json.trackId).toBe('custom');
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('sends the vacancy to the model without emails and phones (FR-015)', async () => {
    const { deps, generate } = stubProvider();
    const text = `${vacancy(300)} Контакти: hr@company.ua, +380 67 123 45 67.`;
    await post(analyzeVacancy, { text, language: 'uk' }, deps);
    const sent = (generate.mock.calls[0][0] as { text: string }).text;
    expect(sent).not.toMatch(/hr@company|123 45 67/);
    expect(sent).toContain('[email приховано]');
    expect(sent).toContain('[телефон приховано]');
  });

  it('treats topics that collapse below 3 after normalization as invalid output', async () => {
    const { deps, generate } = stubProvider(() => ({
      roleType: 'technical',
      level: 'junior',
      topics: ['git', 'Git', 'GIT'],
    }));
    const { status, json } = await post(
      analyzeVacancy,
      { text: vacancy(300), language: 'uk' },
      deps,
    );
    expect(status).toBe(502);
    expect(json.error.code).toBe('llm_invalid');
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('maps a timeout to 504 without echoing the vacancy text (AC-104)', async () => {
    const { deps } = stubProvider(() => new Promise(() => {}));
    const text = vacancy(300);
    const { status, json } = await post(
      analyzeVacancy,
      { text, language: 'uk' },
      deps,
    );
    expect(status).toBe(504);
    expect(json.error).toEqual({
      code: 'llm_timeout',
      message: copy.errors.llm_timeout,
    });
  });

  it('maps a provider crash and a real provider without a key to 503', async () => {
    const crash = stubProvider(() => {
      throw new Error('socket hang up');
    });
    expect(
      (
        await post(
          analyzeVacancy,
          { text: vacancy(300), language: 'uk' },
          crash.deps,
        )
      ).status,
    ).toBe(503);

    const env = parseEnvironment({ LLM_PROVIDER: 'openai-compatible' });
    const real: Deps = {
      data,
      provider: () => createProvider(env, data),
      timeoutMs: 50,
    };
    const { status, json } = await post(
      analyzeVacancy,
      { text: vacancy(300), language: 'uk' },
      real,
    );
    expect(status).toBe(503);
    expect(json.error.code).toBe('llm_unavailable');
  });
});

const LONG_ANSWER =
  'Детальна відповідь з прикладом із власного проєкту, поясненням компромісів і обмежень підходу.';

describe('POST /api/interview/turn', () => {
  const start = () =>
    startInterview({
      trackId: 'qa',
      level: 'junior',
      topics: data.tracks.find((t) => t.id === 'qa')!.topics.map((t) => t.id),
      language: 'uk',
      roleType: 'technical',
    });

  it('runs a full interview: one follow-up at most, skip, finished after 6 (AC-201-AC-204)', async () => {
    const { deps } = stubProvider();
    let res = await post(interviewTurn, { state: start() }, deps);
    expect(res.json.next).toMatchObject({
      type: 'question',
      progress: { current: 1, total: 6 },
    });

    // Short answer triggers the single follow-up; a short follow-up answer does not trigger another.
    res = await post(
      interviewTurn,
      { state: res.json.state, answer: 'Коротко.' },
      deps,
    );
    expect(res.json.next.type).toBe('follow_up');
    res = await post(
      interviewTurn,
      { state: res.json.state, answer: 'Теж коротко.' },
      deps,
    );
    expect(res.json.next).toMatchObject({
      type: 'question',
      progress: { current: 2 },
    });

    res = await post(
      interviewTurn,
      { state: res.json.state, skip: true },
      deps,
    );
    expect(res.json.next.type).toBe('question');
    while (res.json.next.type !== 'finished') {
      expect(res.status).toBe(200);
      res = await post(
        interviewTurn,
        { state: res.json.state, answer: LONG_ANSWER },
        deps,
      );
    }
    const state: InterviewState = res.json.state;
    expect(state.status).toBe('finished');
    expect(state.turns).toHaveLength(6);
    expect(state.turns[1].skipped).toBe(true);
    expect(JSON.stringify(res.json)).not.toMatch(/score|strongAnswer/);

    const extra = await post(
      interviewTurn,
      { state, answer: LONG_ANSWER },
      deps,
    );
    expect(extra.status).toBe(400);
  });

  it('rejects an answer over 4000 characters before calling the model (AC-206)', async () => {
    const { deps, generate } = stubProvider();
    const first = await post(interviewTurn, { state: start() }, deps);
    generate.mockClear();
    const { status, json } = await post(
      interviewTurn,
      { state: first.json.state, answer: 'a'.repeat(4001) },
      deps,
    );
    expect(status).toBe(400);
    expect(json.error.message).toBe(copy.errors.answerTooLong);
    expect(generate).not.toHaveBeenCalled();
  });

  it('rejects tampered state and actions out of order', async () => {
    const { deps } = stubProvider();
    expect(
      (
        await post(
          interviewTurn,
          { state: { ...start(), status: 'finished' } },
          deps,
        )
      ).status,
    ).toBe(400);
    expect(
      (await post(interviewTurn, { state: start(), answer: LONG_ANSWER }, deps))
        .status,
    ).toBe(400);
    const first = await post(interviewTurn, { state: start() }, deps);
    expect(
      (await post(interviewTurn, { state: first.json.state }, deps)).status,
    ).toBe(400);
    expect(
      (
        await post(
          interviewTurn,
          { state: first.json.state, answer: 'x', skip: true },
          deps,
        )
      ).status,
    ).toBe(400);
  });

  it('keeps the client state usable after a timeout so the same answer can be resent (AC-205)', async () => {
    const first = await post(
      interviewTurn,
      { state: start() },
      stubProvider().deps,
    );
    const hang = stubProvider(() => new Promise(() => {}));
    const failed = await post(
      interviewTurn,
      { state: first.json.state, answer: LONG_ANSWER },
      hang.deps,
    );
    expect(failed.status).toBe(504);
    const retried = await post(
      interviewTurn,
      { state: first.json.state, answer: LONG_ANSWER },
      stubProvider().deps,
    );
    expect(retried.status).toBe(200);
  });
});

async function finishedState(skipFirst: boolean): Promise<InterviewState> {
  const { deps } = stubProvider();
  let res = await post(
    interviewTurn,
    {
      state: startInterview({
        trackId: 'custom',
        level: 'junior',
        topics: ['git', 'http-rest', 'Власна тема'],
        language: 'uk',
        roleType: 'technical',
      }),
    },
    deps,
  );
  let first = true;
  while (res.json.next.type !== 'finished') {
    const input = first && skipFirst ? { skip: true } : { answer: LONG_ANSWER };
    first = false;
    res = await post(interviewTurn, { state: res.json.state, ...input }, deps);
  }
  return res.json.state;
}

describe('POST /api/interview/evaluate', () => {
  it('scores in code and gives a skipped question 1 on every criterion (AC-301, AC-302, AC-304)', async () => {
    const { deps, generate } = stubProvider();
    const { status, json } = await post(
      evaluateInterview,
      { state: await finishedState(true) },
      deps,
    );
    expect(status).toBe(200);
    expect(generate).toHaveBeenCalledTimes(6);
    expect(json.questions).toHaveLength(6);
    const [skipped, answered] = json.questions;
    expect(skipped.scores.map((s: { score: number }) => s.score)).toEqual([
      1, 1, 1,
    ]);
    expect(skipped.questionScore).toBe(1);
    expect(skipped.strongAnswer).toBeTruthy();
    // Mock gives 3 on every criterion for this answer length; overall = mean(1, 3 x 5) = 2.67 -> 2.7.
    expect(answered.questionScore).toBe(3);
    expect(json.overall).toBe(2.7);
  });

  it('refuses an unfinished interview', async () => {
    const { deps } = stubProvider();
    const state = startInterview({
      trackId: 'custom',
      level: 'junior',
      topics: ['git', 'http-rest', 'sql'],
      language: 'uk',
      roleType: 'technical',
    });
    expect((await post(evaluateInterview, { state }, deps)).status).toBe(400);
  });

  it('returns llm_invalid instead of invented scores when a review misses a criterion twice (AC-303)', async () => {
    const state = await finishedState(false);
    const { deps } = stubProvider(async (call) => {
      if (call.kind !== 'review') return undefined;
      const out = (await mock.generate(call)) as { scores: unknown[] };
      return { ...out, scores: out.scores.slice(1) };
    });
    const { status, json } = await post(evaluateInterview, { state }, deps);
    expect(status).toBe(502);
    expect(json).toEqual({
      error: { code: 'llm_invalid', message: copy.errors.llm_invalid },
    });
  });

  it('gives reviews the long budget so they can wait out rate limits, turns keep the 20 s one', async () => {
    const state = await finishedState(false);
    const { deps, generate } = stubProvider();
    const before = Date.now();
    await post(
      evaluateInterview,
      { state },
      { ...deps, timeoutMs: 20_000, reviewBudgetMs: 180_000 },
    );
    for (const [, deadline] of generate.mock.calls)
      expect(deadline! - before).toBeGreaterThan(170_000);

    generate.mockClear();
    await post(
      interviewTurn,
      { state: startInterview(state.analysis) },
      { ...deps, timeoutMs: 20_000, reviewBudgetMs: 180_000 },
    );
    expect(generate.mock.calls[0][1]! - before).toBeLessThanOrEqual(21_000);
  });
});

describe('POST /api/plan', () => {
  it('builds a plan without model calls, with links only from data/materials (AC-402)', async () => {
    const state = await finishedState(true);
    const review = (
      await post(evaluateInterview, { state }, stubProvider().deps)
    ).json;
    const { deps, generate } = stubProvider();
    const { status, json } = await post(
      preparationPlan,
      { state, review },
      deps,
    );
    expect(status).toBe(200);
    expect(generate).not.toHaveBeenCalled();
    expect(json.length).toBeGreaterThanOrEqual(3);
    const curated = new Set(
      [...data.materials.values()].flat().map((m) => m.url),
    );
    for (const item of json)
      for (const m of item.materials) expect(curated.has(m.url)).toBe(true);
    const custom = json.find(
      (p: { topic: string }) => p.topic === 'Власна тема',
    );
    expect(custom.materials).toEqual([]);
    expect(
      json.find((p: { topic: string }) => p.topic === 'git').materials.length,
    ).toBeGreaterThanOrEqual(3);
  });

  it('recomputes question scores instead of trusting the client review', async () => {
    const state = await finishedState(false);
    const review = (
      await post(evaluateInterview, { state }, stubProvider().deps)
    ).json;
    const tampered = {
      ...review,
      questions: review.questions.map((q: object, i: number) => ({
        ...q,
        questionScore: i === 2 ? 1 : 5,
      })),
    };
    const honest = await post(
      preparationPlan,
      { state, review },
      stubProvider().deps,
    );
    const res = await post(
      preparationPlan,
      { state, review: tampered },
      stubProvider().deps,
    );
    expect(res.json).toEqual(honest.json);
  });

  it('rejects an unfinished interview and a review that does not match the rubric or slots', async () => {
    const state = await finishedState(false);
    const review = (
      await post(evaluateInterview, { state }, stubProvider().deps)
    ).json;
    const { deps } = stubProvider();
    const unfinished = startInterview(state.analysis);
    expect(
      (await post(preparationPlan, { state: unfinished, review }, deps)).status,
    ).toBe(400);
    const missing = {
      ...review,
      questions: review.questions.map((q: { scores: unknown[] }) => ({
        ...q,
        scores: q.scores.slice(1),
      })),
    };
    expect(
      (await post(preparationPlan, { state, review: missing }, deps)).status,
    ).toBe(400);
    const shuffled = { ...review, questions: [...review.questions].reverse() };
    expect(
      (await post(preparationPlan, { state, review: shuffled }, deps)).status,
    ).toBe(400);
  });
});
