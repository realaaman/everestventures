import { createHmac, timingSafeEqual } from "node:crypto";

// Checks for Shopify's requests: install (OAuth) redirects, webhooks and the
// session tokens the embedded app sends. Pure functions, no secrets stored here.

const SHOP_RE = /^[a-z0-9][a-z0-9-]{0,60}\.myshopify\.com$/;

export function isShopDomain(s: string | null | undefined): s is string {
  return !!s && SHOP_RE.test(s);
}

function same(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The `hmac` on install and callback redirects: HMAC-SHA256 over the other query params, sorted. */
export function verifyOAuthParams(params: URLSearchParams, secret: string): boolean {
  const given = params.get("hmac");
  if (!given) return false;
  const message = [...params.entries()]
    .filter(([k]) => k !== "hmac" && k !== "signature")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v.replace(/%/g, "%25").replace(/&/g, "%26")}`)
    .join("&");
  const expected = createHmac("sha256", secret).update(message).digest();
  return same(Buffer.from(given, "hex"), expected);
}

/** The X-Shopify-Hmac-Sha256 header on webhooks: base64 HMAC-SHA256 of the raw body. */
export function verifyWebhookHmac(rawBody: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  return same(Buffer.from(header, "base64"), expected);
}

export type SessionClaims = { shop: string; userId: string };

/** Verifies the HS256 session token App Bridge gives the embedded app. Throws if it isn't valid for this app. */
export function verifySessionToken(token: string, apiKey: string, secret: string, now = Math.floor(Date.now() / 1000)): SessionClaims {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("malformed token");
  const [h, p, s] = parts;
  const header = JSON.parse(Buffer.from(h, "base64url").toString("utf8")) as { alg?: string };
  if (header.alg !== "HS256") throw new Error("unexpected algorithm");
  const expected = createHmac("sha256", secret).update(`${h}.${p}`).digest();
  if (!same(Buffer.from(s, "base64url"), expected)) throw new Error("bad signature");
  const claims = JSON.parse(Buffer.from(p, "base64url").toString("utf8")) as { aud?: string; exp?: number; nbf?: number; dest?: string; sub?: string };
  if (!apiKey || claims.aud !== apiKey) throw new Error("token is for another app");
  if (typeof claims.exp !== "number" || claims.exp < now) throw new Error("token expired");
  if (typeof claims.nbf === "number" && claims.nbf > now + 5) throw new Error("token not yet valid");
  let dest: URL;
  try {
    dest = new URL(claims.dest ?? "");
  } catch {
    throw new Error("missing shop");
  }
  if (dest.protocol !== "https:" || !isShopDomain(dest.hostname)) throw new Error("not a Shopify store");
  return { shop: dest.hostname, userId: claims.sub ?? "" };
}

/**
 * App proxy requests (storefront → /apps/visibloom/...): `signature` is hex HMAC-SHA256 of the other
 * query params, each "key=value" (repeated keys joined by ","), sorted and concatenated with no separator.
 */
export function verifyProxySignature(params: URLSearchParams, secret: string, now = Date.now(), maxAgeSec = 3600): boolean {
  const given = params.get("signature");
  if (!given || !/^[0-9a-f]{64}$/i.test(given)) return false;
  const grouped = new Map<string, string[]>();
  for (const [k, v] of params.entries()) {
    if (k === "signature") continue;
    grouped.set(k, [...(grouped.get(k) ?? []), v]);
  }
  const message = [...grouped.entries()]
    .map(([k, vs]) => `${k}=${vs.join(",")}`)
    .sort()
    .join("");
  const expected = createHmac("sha256", secret).update(message).digest();
  if (!same(Buffer.from(given, "hex"), expected)) return false;
  const ts = Number(params.get("timestamp"));
  return Number.isFinite(ts) && Math.abs(now / 1000 - ts) <= maxAgeSec;
}

/** True when the granted scopes cover every needed one (a write scope covers its read scope). */
export function hasScopes(granted: string, needed: string): boolean {
  const have = new Set(granted.split(",").map((x) => x.trim()).filter(Boolean));
  return needed
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .every((n) => have.has(n) || (n.startsWith("read_") && have.has(`write_${n.slice(5)}`)));
}
