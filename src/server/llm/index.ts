import type { parseEnvironment } from '@/server/environment';
import { MockProvider } from './mock';
import { LlmError, type LlmProvider } from './provider';

export function createProvider(
  env: ReturnType<typeof parseEnvironment>,
): LlmProvider {
  if (env.LLM_PROVIDER === 'mock') return new MockProvider();
  // The openai-compatible provider is T010; until then the server refuses and the UI offers demo mode.
  throw new LlmError(
    'llm_unavailable',
    'openai-compatible provider not implemented',
  );
}
