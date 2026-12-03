/**
 * POST JSON with a timeout and a readable error (status + first part of the body).
 * Rate limits (429) and provider hiccups (5xx) are retried with backoff,
 * honouring Retry-After; quota errors (no credit) are not, since waiting won't help.
 */
export async function postJson<T>(url: string, body: unknown, headers: Record<string, string>, timeoutMs = 60_000, retries = 4): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) return (await res.json()) as T;
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    const retryable = (res.status === 429 && !/insufficient_quota|billing/i.test(detail)) || res.status >= 500;
    if (!retryable || attempt >= retries) throw new Error(`${new URL(url).hostname} ${res.status}: ${detail}`);
    await new Promise((r) => setTimeout(r, retryDelay(res.headers, attempt)));
  }
}

function retryDelay(h: Headers, attempt: number) {
  const ms = Number(h.get("retry-after-ms"));
  if (ms > 0) return Math.min(ms, 30_000);
  const s = Number(h.get("retry-after"));
  if (s > 0) return Math.min(s * 1000, 30_000);
  return Math.min(2 ** attempt * 1500, 20_000) + Math.random() * 1000;
}
