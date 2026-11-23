import { LlmError, type LlmCall, type LlmProvider } from './provider';

// Chat-completions client for any OpenAI-compatible API (FR-008).
// Never log messages or model output: they contain vacancy text and answers (FR-011).

export type ChatMessage = { role: 'system' | 'user'; content: string };

export type OpenAiCompatibleConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  timeoutMs: number;
};

const RATE_LIMIT_FALLBACK_S = 2;

export class OpenAiCompatibleProvider implements LlmProvider {
  constructor(
    private readonly config: OpenAiCompatibleConfig,
    private readonly toMessages: (call: LlmCall) => ChatMessage[],
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  private post(call: LlmCall, deadline: number) {
    const { baseUrl, apiKey, model, maxTokens, timeoutMs } = this.config;
    return this.fetchFn(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: this.toMessages(call),
        temperature: 0.2,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
      }),
      signal: AbortSignal.timeout(
        Math.max(1, Math.min(timeoutMs, deadline - Date.now())),
      ),
    });
  }

  /** `deadline` (epoch ms) bounds the whole call, including waits on rate limits. */
  async generate(
    call: LlmCall,
    deadline = Date.now() + this.config.timeoutMs,
  ): Promise<unknown> {
    const { timeoutMs } = this.config;
    let content: unknown;
    try {
      let response = await this.post(call, deadline);
      // Free tiers answer 429 with retry-after: wait and repeat while the deadline allows (decision 2026-11-23, option A).
      while (response.status === 429) {
        await response.body?.cancel();
        const waitMs =
          (Number(response.headers.get('retry-after')) ||
            RATE_LIMIT_FALLBACK_S) * 1000;
        if (Date.now() + waitMs >= deadline)
          throw new LlmError('llm_unavailable', 'provider rate limit');
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        response = await this.post(call, deadline);
      }
      if (!response.ok) {
        // Groq answers 400 json_validate_failed when the model broke JSON mode: invalid output, so the caller retries.
        const error = (await response.json().catch(() => undefined)) as
          | { error?: { code?: unknown } }
          | undefined;
        if (error?.error?.code === 'json_validate_failed')
          throw new LlmError('llm_invalid', 'provider rejected model JSON');
        throw new LlmError(
          'llm_unavailable',
          `provider HTTP ${response.status}`,
        );
      }
      const body = (await response.json()) as {
        choices?: { message?: { content?: unknown } }[];
      };
      content = body.choices?.[0]?.message?.content;
    } catch (error) {
      if (error instanceof LlmError) throw error;
      if (error instanceof Error && error.name === 'TimeoutError')
        throw new LlmError(
          'llm_timeout',
          `model call exceeded ${timeoutMs} ms`,
        );
      // A non-JSON body or network failure: the provider is not usable right now.
      throw new LlmError('llm_unavailable', 'provider request failed');
    }
    if (typeof content !== 'string')
      throw new LlmError('llm_invalid', 'no message content');
    try {
      return JSON.parse(content);
    } catch {
      throw new LlmError('llm_invalid', 'message content is not JSON');
    }
  }
}
