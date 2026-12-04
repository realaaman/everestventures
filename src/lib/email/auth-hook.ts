import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Supabase "Send Email" auth hooks are signed with Standard Webhooks
// (https://www.standardwebhooks.com). The secret looks like "v1,whsec_<base64>".

export function verifyHook(body: string, headers: Headers, secret: string | undefined, now = Date.now()): boolean {
  if (!secret) return false;
  const id = headers.get("webhook-id");
  const ts = headers.get("webhook-timestamp");
  const sigs = headers.get("webhook-signature");
  if (!id || !ts || !sigs || !/^\d+$/.test(ts)) return false;
  if (Math.abs(now / 1000 - Number(ts)) > 5 * 60) return false; // replay window
  const key = Buffer.from(secret.replace(/^v1,/, "").replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest();
  return sigs.split(" ").some((s) => {
    const [v, b64] = s.split(",");
    if (v !== "v1" || !b64) return false;
    const got = Buffer.from(b64, "base64");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}
