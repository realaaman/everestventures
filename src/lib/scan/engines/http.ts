/** fetch with a timeout and a readable error (status + first part of the body). */
export async function postJson<T>(url: string, body: unknown, headers: Record<string, string>, timeoutMs = 60_000): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`${new URL(url).hostname} ${res.status}: ${detail}`);
  }
  return (await res.json()) as T;
}
