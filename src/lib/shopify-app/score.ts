import "server-only";
import { planScan } from "@/lib/scan/pipeline";
import { enginesForScan } from "@/lib/scan/engines";
import { dispatchScan } from "@/lib/scan/dispatch";
import { requesterHash, createScan, scanByToken } from "@/lib/scan/store";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { Business } from "@/lib/scan/types";
import { IntegrationError } from "@/lib/integrations/http";

// One free scan per store every 30 days. Each scan calls the AI engines, so the limit keeps cost bounded.
const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_PROMPTS = 5;

export type ScoreInput = { name: string; category: string; city: string; country: string };

function clean(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function readScoreInput(body: unknown): ScoreInput | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const input = {
    name: clean(b.name, 80),
    category: clean(b.category, 60),
    city: clean(b.city, 60),
    country: clean(b.country, 2).toUpperCase(),
  };
  if (!input.name || !input.category || !input.city || !/^[A-Z]{2}$/.test(input.country)) return null;
  return input;
}

/** Start the store's scan. Returns the share token of the new scan. */
export async function startScore(shop: string, input: ScoreInput): Promise<{ token: string }> {
  // Real engine answers only. In sample mode the scores are made up, so never show them to a merchant.
  if (enginesForScan().sample) throw new IntegrationError("Scores aren’t switched on yet. Please try again later.");

  const db = supabaseAdmin();
  const { data: row } = await db.from("shopify_shops").select("last_scan_at").eq("shop", shop).maybeSingle();
  const last = row?.last_scan_at ? Date.parse(row.last_scan_at as string) : 0;
  if (last && Date.now() - last < COOLDOWN_MS) {
    throw new IntegrationError("You’ve already run a free scan this month. You can run another in 30 days.");
  }

  const business: Business = { name: input.name, category: input.category, city: input.city, country: input.country };
  const plan = planScan(business, { runs: 1, maxPrompts: MAX_PROMPTS });
  const { scanId, token } = await createScan({
    business,
    plan,
    requesterHash: requesterHash(`shopify:${shop}`),
  });
  await db
    .from("shopify_shops")
    .update({ last_scan_token: token, last_scan_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("shop", shop);
  await dispatchScan(scanId);
  return { token };
}

/** The store's latest scan, as the app shows it. */
export async function readScore(shop: string) {
  const { data: row } = await supabaseAdmin().from("shopify_shops").select("last_scan_token").eq("shop", shop).maybeSingle();
  const token = row?.last_scan_token as string | undefined;
  if (!token) return null;
  const found = await scanByToken(token);
  if (!found) return null;
  const s = found.scan;
  const report = s.report as { score?: number; namedCount?: number; answeredCount?: number; engineScores?: Record<string, number> } | null;
  return {
    token,
    status: s.status as string,
    error: (s.error as string | null) ?? null,
    score: s.status === "done" ? (report?.score ?? null) : null,
    namedCount: report?.namedCount ?? 0,
    answeredCount: report?.answeredCount ?? 0,
    engineScores: report?.engineScores ?? {},
    business: (s.business as { name?: string })?.name ?? "",
  };
}
