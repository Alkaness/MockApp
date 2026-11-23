import type { z } from 'zod';
import { InterviewEngineError } from '@/domain/interview-engine';
import { copy } from '@/ui/copy.uk';
import { loadData, type AppData } from '@/server/data-loader';
import { parseEnvironment } from '@/server/environment';
import { createProvider } from '@/server/llm';
import {
  LlmError,
  llmOutSchemas,
  type LlmCall,
  type LlmErrorCode,
  type LlmProvider,
} from '@/server/llm/provider';

// Shared route plumbing. Never log request bodies, vacancy text or answers (FR-011).

export type Deps = {
  data: AppData;
  provider: () => LlmProvider;
  timeoutMs: number;
  /** Review calls may wait out provider rate limits (decision 2026-11-23, option A). */
  reviewBudgetMs?: number;
};

// Free Groq tier: 8000 tokens/min against ~11k tokens for 6 reviews, so one review may wait about a minute.
const REVIEW_BUDGET_MS = 180_000;

let cached: Deps | undefined;

export function getDeps(): Deps {
  if (!cached) {
    const env = parseEnvironment(process.env);
    const data = loadData();
    cached = {
      data,
      provider: () => createProvider(env, data),
      timeoutMs: env.LLM_TIMEOUT_MS,
      reviewBudgetMs: REVIEW_BUDGET_MS,
    };
  }
  return cached;
}

type ErrorCode = 'validation' | LlmErrorCode;

const STATUS: Record<ErrorCode, number> = {
  validation: 400,
  llm_timeout: 504,
  llm_invalid: 502,
  llm_unavailable: 503,
};

/** Invalid client input; `message` is Ukrainian and never contains user text. */
export class ValidationError extends Error {
  constructor(message: string = copy.errors.validation) {
    super(message);
    this.name = 'ValidationError';
  }
}

function errorResponse(code: ErrorCode, message: string) {
  return Response.json({ error: { code, message } }, { status: STATUS[code] });
}

export async function respond(
  request: Request,
  handler: (body: unknown, deps: Deps) => Promise<unknown>,
  deps: () => Deps = getDeps,
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('validation', copy.errors.validation);
  }
  try {
    return Response.json(await handler(body, deps()));
  } catch (error) {
    if (error instanceof ValidationError)
      return errorResponse('validation', error.message);
    if (error instanceof InterviewEngineError)
      return errorResponse('validation', copy.errors.validation);
    if (error instanceof LlmError)
      return errorResponse(error.code, copy.errors[error.code]);
    throw error;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new LlmError('llm_timeout', `model call exceeded ${ms} ms`)),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

type Out<K extends LlmCall['kind']> = z.infer<(typeof llmOutSchemas)[K]>;

/**
 * Calls the model, validates the output schema plus `accept`, and retries once on invalid output (AC-303).
 * `accept` returns undefined to reject schema-valid output that breaks a cross-field rule.
 */
export async function callModel<K extends LlmCall['kind'], T = Out<K>>(
  deps: Deps,
  call: Extract<LlmCall, { kind: K }>,
  accept: (out: Out<K>) => T | undefined = (out) => out as T,
): Promise<T> {
  const provider = deps.provider();
  const budget =
    call.kind === 'review'
      ? (deps.reviewBudgetMs ?? deps.timeoutMs)
      : deps.timeoutMs;
  const schema = llmOutSchemas[call.kind] as unknown as z.ZodType<Out<K>>;
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw: unknown;
    try {
      raw = await withTimeout(
        provider.generate(call, Date.now() + budget),
        budget,
      );
    } catch (error) {
      if (error instanceof LlmError && error.code === 'llm_invalid') continue;
      if (error instanceof LlmError) throw error;
      throw new LlmError('llm_unavailable', 'provider call failed');
    }
    const parsed = schema.safeParse(raw);
    const value = parsed.success ? accept(parsed.data) : undefined;
    if (value !== undefined) return value;
  }
  throw new LlmError('llm_invalid', 'model output invalid twice');
}
