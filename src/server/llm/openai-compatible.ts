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

export class OpenAiCompatibleProvider implements LlmProvider {
  constructor(
    private readonly config: OpenAiCompatibleConfig,
    private readonly toMessages: (call: LlmCall) => ChatMessage[],
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async generate(call: LlmCall): Promise<unknown> {
    const { baseUrl, apiKey, model, maxTokens, timeoutMs } = this.config;
    let content: unknown;
    try {
      const response = await this.fetchFn(
        `${baseUrl.replace(/\/+$/, '')}/chat/completions`,
        {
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
          signal: AbortSignal.timeout(timeoutMs),
        },
      );
      if (!response.ok)
        throw new LlmError(
          'llm_unavailable',
          `provider HTTP ${response.status}`,
        );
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
