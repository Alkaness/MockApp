import type { ChatMessage } from '@/server/llm/openai-compatible';
import type { LlmCall } from '@/server/llm/provider';

// shortcut: placeholder prompt so the T010 transport can be exercised; T011 replaces it with versioned prompts per call kind.
export function toMessages(call: LlmCall): ChatMessage[] {
  return [
    { role: 'system', content: 'Respond with a single JSON object only.' },
    { role: 'user', content: JSON.stringify(call) },
  ];
}
