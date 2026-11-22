import { copy } from '@/ui/copy.uk';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

/** POSTs JSON to one of our routes; errors become the Ukrainian message from the server (plan.md, «Шляхи помилок»). */
export async function postJson<T>(
  url: string,
  body: unknown,
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: copy.errors.network };
  }
  const json: unknown = await response.json().catch(() => null);
  if (response.ok && json !== null) return { ok: true, data: json as T };
  const message = (json as { error?: { message?: unknown } } | null)?.error
    ?.message;
  return {
    ok: false,
    message:
      typeof message === 'string' ? message : copy.errors.llm_unavailable,
  };
}
