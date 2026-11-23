import type { parseEnvironment } from '@/server/environment';
import type { AppData } from '@/server/data-loader';
import { createPrompts } from '@/server/prompts';
import { MockProvider } from './mock';
import { OpenAiCompatibleProvider } from './openai-compatible';
import { LlmError, type LlmProvider } from './provider';

export function createProvider(
  env: ReturnType<typeof parseEnvironment>,
  data: AppData,
): LlmProvider {
  if (env.LLM_PROVIDER === 'mock') return new MockProvider();
  // Without full configuration the server refuses with llm_unavailable; the UI text offers demo mode.
  if (!env.LLM_API_KEY || !env.LLM_BASE_URL || !env.LLM_MODEL)
    throw new LlmError(
      'llm_unavailable',
      'LLM_API_KEY, LLM_BASE_URL and LLM_MODEL are required; set LLM_PROVIDER=mock for demo mode',
    );
  return new OpenAiCompatibleProvider(
    {
      baseUrl: env.LLM_BASE_URL,
      apiKey: env.LLM_API_KEY,
      model: env.LLM_MODEL,
      maxTokens: env.LLM_MAX_TOKENS,
      timeoutMs: env.LLM_TIMEOUT_MS,
    },
    createPrompts(data),
  );
}
