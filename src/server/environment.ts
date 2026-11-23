import { z } from 'zod';

const environmentSchema = z.object({
  LLM_PROVIDER: z.enum(['mock', 'openai-compatible']).default('mock'),
  LLM_BASE_URL: z.union([z.url(), z.literal('')]).default(''),
  LLM_API_KEY: z.string().default(''),
  LLM_MODEL: z.string().default(''),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(20_000),
  LLM_MAX_TOKENS: z.coerce.number().int().positive().default(1500),
  DEMO_RATE_LIMIT_PER_HOUR: z.coerce.number().int().nonnegative().default(0),
});

export function parseEnvironment(source: Record<string, string | undefined>) {
  return environmentSchema.parse(source);
}
