import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { STARTER_CREDITS } from "./plans";

export class InsufficientCredits extends Error {
  constructor(public need: number, public have: number) {
    super("You’ve reached this month’s AI usage on your plan. Upgrade your plan to keep going.");
  }
}

const missingTable = (e: { code?: string; message?: string } | null) => Boolean(e && /42P01|42883|PGRST20[25]|does not exist|could not find/i.test(`${e.code} ${e.message}`));

export async function creditBalance(orgId: string) {
  const { data, error } = await supabaseAdmin().rpc("credit_balance", { p_org: orgId });
  if (error) {
    if (missingTable(error)) return null; // credits migration not run yet
    throw error;
  }
  return data as number;
}

export async function grantCredits(orgId: string, amount: number, reason: string, ref: string) {
  const { data, error } = await supabaseAdmin().rpc("grant_credits", { p_org: orgId, p_amount: amount, p_reason: reason, p_ref: ref });
  if (error) throw error;
  return data as number;
}

/** Spend, or throw InsufficientCredits. If credits aren't set up yet, it's free. */
export async function spendCredits(orgId: string, amount: number, reason: string, ref: string) {
  const { data, error } = await supabaseAdmin().rpc("spend_credits", { p_org: orgId, p_amount: amount, p_reason: reason, p_ref: ref });
  if (error) {
    if (missingTable(error)) return null;
    if (/insufficient_credits/.test(error.message)) throw new InsufficientCredits(amount, (await creditBalance(orgId)) ?? 0);
    throw error;
  }
  return data as number;
}

/** Give back what a failed scan cost. */
export async function refundScan(scanId: string) {
  const db = supabaseAdmin();
  const { data } = await db.from("credit_ledger").select("org_id, delta").eq("ref", `scan:${scanId}`).maybeSingle();
  if (data && data.delta < 0) await grantCredits(data.org_id as string, -data.delta, "refund", `refund:${scanId}`);
}

/** Every org gets starter credits once. */
export async function ensureStarterCredits(orgId: string) {
  if (!STARTER_CREDITS) return;
  try {
    await grantCredits(orgId, STARTER_CREDITS, "starter", `starter:${orgId}`);
  } catch (e) {
    if (!missingTable(e as { code?: string; message?: string })) console.error("starter credits failed", e);
  }
}

export async function creditHistory(orgId: string, limit = 12) {
  const { data } = await supabaseAdmin().from("credit_ledger").select("delta, reason, created_at").eq("org_id", orgId).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as { delta: number; reason: string; created_at: string }[];
}
