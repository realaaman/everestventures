"use client";

// Calls to Visibloom's Shopify API from the embedded app, with the App Bridge session token.

export class NeedsInstall extends Error {}

async function sessionToken(): Promise<string> {
  const start = Date.now();
  while (!window.shopify) {
    if (Date.now() - start > 8000) throw new Error("Shopify didn’t load. Refresh the page.");
    await new Promise((r) => setTimeout(r, 100));
  }
  return await Promise.race([
    window.shopify.idToken(),
    new Promise<string>((_, reject) => setTimeout(() => reject(new Error("Shopify didn’t return a session in time. Refresh the page.")), 10000)),
  ]);
}

/** The store's domain, from the URL or the session token. */
export async function currentShop(): Promise<string | null> {
  const fromUrl = new URLSearchParams(window.location.search).get("shop");
  if (fromUrl) return fromUrl;
  try {
    const part = (await sessionToken()).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const dest = (JSON.parse(atob(part)) as { dest?: string }).dest;
    return dest ? new URL(dest).hostname : null;
  } catch {
    return null;
  }
}

/** Send the merchant through Shopify's approval page (install, or new permissions). */
export async function reinstall() {
  const shop = await currentShop();
  if (shop) window.open(`${window.location.origin}/api/shopify/install?shop=${encodeURIComponent(shop)}`, "_top");
}

/** JSON call. Throws with the server's message; on a missing install or new permissions, starts the approval. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await sessionToken();
  const r = await fetch(path, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (r.status === 401) {
    await reinstall();
    throw new NeedsInstall("Opening Shopify to approve Visibloom’s permissions…");
  }
  const data = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}

/** HTML call (the page preview). */
export async function apiHtml(path: string, body: unknown): Promise<string> {
  const token = await sessionToken();
  const r = await fetch(path, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Preview failed.");
  return r.text();
}
