import { describe, expect, it } from 'vitest';
import { parseEnvironment } from '@/server/environment';

describe('server environment', () => {
  it('defaults to mock mode without a key or external endpoint', () => {
    expect(parseEnvironment({})).toMatchObject({
      LLM_PROVIDER: 'mock',
      LLM_BASE_URL: '',
      LLM_API_KEY: '',
    });
  });

  it.each([
    { LLM_PROVIDER: 'unknown' },
    { LLM_TIMEOUT_MS: '0' },
    { LLM_MAX_TOKENS: '-1' },
    { DEMO_RATE_LIMIT_PER_HOUR: '-1' },
    { LLM_BASE_URL: 'invalid-url' },
  ])('rejects invalid configuration: %o', (source) => {
    expect(() => parseEnvironment(source)).toThrow();
  });
});
