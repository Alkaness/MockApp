import { describe, expect, it, vi } from 'vitest';
import { loadData } from '@/server/data-loader';
import { parseEnvironment } from '@/server/environment';
import { createProvider } from '@/server/llm';
import { OpenAiCompatibleProvider } from '@/server/llm/openai-compatible';
import { LlmError, type LlmCall } from '@/server/llm/provider';

const data = loadData();

const config = {
  baseUrl: 'https://llm.example.test/v1/',
  apiKey: 'test-key',
  model: 'test-model',
  maxTokens: 800,
  timeoutMs: 50,
};
const call: LlmCall = {
  kind: 'analyze',
  text: 'Секретний текст вакансії',
  language: 'uk',
};
const toMessages = () => [{ role: 'user' as const, content: 'prompt' }];

const completion = (content: unknown) =>
  Response.json({ choices: [{ message: { content } }] });

function provider(fetchFn: typeof fetch) {
  return new OpenAiCompatibleProvider(config, toMessages, fetchFn);
}

async function codeOf(promise: Promise<unknown>) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(LlmError);
  return (error as LlmError).code;
}

describe('OpenAiCompatibleProvider', () => {
  it('sends a JSON-mode chat request with the token limit and parses the content', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      completion('{"level":"junior"}'),
    );
    await expect(provider(fetchFn).generate(call)).resolves.toEqual({
      level: 'junior',
    });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://llm.example.test/v1/chat/completions');
    expect(new Headers(init?.headers).get('authorization')).toBe(
      'Bearer test-key',
    );
    expect(JSON.parse(init?.body as string)).toMatchObject({
      model: 'test-model',
      max_tokens: 800,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: 'prompt' }],
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('maps a hung request to llm_timeout by aborting it', async () => {
    const fetchFn = vi.fn<typeof fetch>(
      (_, init) =>
        new Promise((_, reject) =>
          init!.signal!.addEventListener('abort', () =>
            reject(init!.signal!.reason),
          ),
        ),
    );
    expect(await codeOf(provider(fetchFn).generate(call))).toBe('llm_timeout');
  });

  it.each([
    ['HTTP 401', async () => new Response('denied', { status: 401 })],
    ['HTTP 429', async () => new Response('slow down', { status: 429 })],
    [
      'network error',
      async () => Promise.reject(new TypeError('fetch failed')),
    ],
    ['non-JSON body', async () => new Response('<html>')],
  ])('maps %s to llm_unavailable', async (_, impl) => {
    expect(await codeOf(provider(vi.fn(impl)).generate(call))).toBe(
      'llm_unavailable',
    );
  });

  it.each([
    ['missing content', Response.json({ choices: [] })],
    ['content that is not JSON', completion('Ось ваш JSON: {')],
    [
      'Groq json_validate_failed',
      Response.json(
        { error: { code: 'json_validate_failed', message: 'Failed' } },
        { status: 400 },
      ),
    ],
  ])('maps %s to llm_invalid so the caller retries', async (_, response) => {
    expect(await codeOf(provider(async () => response).generate(call))).toBe(
      'llm_invalid',
    );
  });

  it('waits out a 429 for retry-after and repeats the request', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response('limit', {
          status: 429,
          headers: { 'retry-after': '0.02' },
        }),
      )
      .mockResolvedValueOnce(completion('{"ok":true}'));
    await expect(
      provider(fetchFn).generate(call, Date.now() + 5_000),
    ).resolves.toEqual({ ok: true });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('gives up at once with llm_unavailable when the wait would pass the deadline', async () => {
    const fetchFn = vi.fn<typeof fetch>(
      async () =>
        new Response('limit', {
          status: 429,
          headers: { 'retry-after': '30' },
        }),
    );
    const started = Date.now();
    expect(
      await codeOf(provider(fetchFn).generate(call, Date.now() + 1_000)),
    ).toBe('llm_unavailable');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('does not log the request or the model output', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map(
      (m) => vi.spyOn(console, m).mockImplementation(() => {}),
    );
    await provider(async () => completion('{"a":1}')).generate(call);
    await provider(async () => completion('oops'))
      .generate(call)
      .catch(() => {});
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });
});

describe('createProvider in real mode', () => {
  const full = {
    LLM_PROVIDER: 'openai-compatible',
    LLM_BASE_URL: 'https://llm.example.test/v1',
    LLM_API_KEY: 'test-key',
    LLM_MODEL: 'test-model',
  };

  it('builds the provider from the environment', () => {
    expect(createProvider(parseEnvironment(full), data)).toBeInstanceOf(
      OpenAiCompatibleProvider,
    );
  });

  it.each(['LLM_API_KEY', 'LLM_BASE_URL', 'LLM_MODEL'])(
    'refuses with llm_unavailable when %s is empty',
    (name) => {
      expect(() =>
        createProvider(parseEnvironment({ ...full, [name]: '' }), data),
      ).toThrow(
        expect.objectContaining({
          code: 'llm_unavailable',
        }) as unknown as Error,
      );
    },
  );
});
