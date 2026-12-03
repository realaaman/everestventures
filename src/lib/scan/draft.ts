import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// A signed, short-lived bundle that carries what the server worked out during
// onboarding (the resolved business, the research notes) through the browser
// to the next step, so nothing is redone and nothing can be forged.

import type { Research } from "./research";
import type { Business } from "./types";

/** What onboarding carries between steps. */
export type Draft = { business: Business; research: Research };

/** Most questions one scan asks (each goes to every AI, twice). */
export const MAX_QUESTIONS = 12;

const TTL_MS = 3 * 60 * 60_000;

function key() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.CRON_SECRET;
  if (!secret) throw new Error("No server secret to sign onboarding drafts");
  return createHmac("sha256", secret).update("visibloom:onboarding-draft:v1").digest();
}

export function signDraft<T>(data: T): string {
  const body = Buffer.from(JSON.stringify({ at: Date.now(), data })).toString("base64url");
  const sig = createHmac("sha256", key()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readDraft<T>(token: unknown): T | null {
  if (typeof token !== "string" || token.length > 400_000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const want = createHmac("sha256", key()).update(body).digest();
  const got = Buffer.from(sig, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const { at, data } = JSON.parse(Buffer.from(body, "base64url").toString()) as { at: number; data: T };
    return Date.now() - at < TTL_MS ? data : null;
  } catch {
    return null;
  }
}
