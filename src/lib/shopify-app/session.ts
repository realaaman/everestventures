import "server-only";
import { shopifyKeys } from "./config";
import { verifySessionToken } from "./security";

/** The store the request is from, if it carries a valid App Bridge session token. */
export function shopFromRequest(req: Request): string | null {
  const m = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "");
  const keys = shopifyKeys();
  if (!m || !keys) return null;
  try {
    return verifySessionToken(m[1], keys.apiKey, keys.apiSecret).shop;
  } catch {
    return null;
  }
}
