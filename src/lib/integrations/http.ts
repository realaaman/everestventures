import "server-only";
import { isSafeHost } from "@/lib/geo/safe-url";

export class IntegrationError extends Error {}

/**
 * Fetch an address a customer typed in. HTTPS only; every hop (redirects
 * included) must be a public host, so this can't reach internal services.
 */
export async function safeFetch(url: string, init: RequestInit = {}, hops = 3): Promise<Response> {
  return (await follow(url, init, hops)).res;
}

/** Like safeFetch, and also says where the redirects ended up. */
export async function follow(url: string, init: RequestInit = {}, hops = 3): Promise<{ res: Response; url: URL }> {
  let target = new URL(url);
  for (let i = 0; i <= hops; i++) {
    if (target.protocol !== "https:") throw new IntegrationError("The website must use https://.");
    if (!(await isSafeHost(target.hostname))) throw new IntegrationError("We couldn’t reach that website. Check the address.");
    let res: Response;
    try {
      res = await fetch(target, { ...init, redirect: "manual", signal: AbortSignal.timeout(20000), cache: "no-store" });
    } catch {
      throw new IntegrationError(`We couldn’t reach ${target.hostname}. Check the address and try again.`);
    }
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) {
      // A redirect after a POST would drop the body: only follow reads.
      if (init.method && init.method !== "GET") throw new IntegrationError(`${target.hostname} redirected the request. Use the site’s exact address, e.g. ${new URL(next, target).origin}.`);
      target = new URL(next, target);
      continue;
    }
    return { res, url: target };
  }
  throw new IntegrationError("That website redirected too many times.");
}

export async function readJson<T>(res: Response): Promise<T | null> {
  const text = await res.text().catch(() => "");
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
