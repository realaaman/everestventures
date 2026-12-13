import "server-only";
import { IntegrationError } from "@/lib/integrations/http";
import { supabaseAdmin } from "@/lib/supabase/server";
import { AI_LIMITS } from "./config";

type Kind = keyof typeof AI_LIMITS;
const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export async function usedThisMonth(shop: string, kind: Kind): Promise<number> {
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const { count } = await supabaseAdmin().from("shopify_ai_usage").select("id", { count: "exact", head: true }).eq("shop", shop).eq("kind", kind).gte("created_at", since);
  return count ?? 0;
}

/** Throws when the store has used this month's AI allowance. */
export async function assertUnderLimit(shop: string, kind: Kind) {
  if ((await usedThisMonth(shop, kind)) >= AI_LIMITS[kind]) {
    const what = kind === "page" ? "landing pages" : kind === "seo" ? "SEO fixes" : "page edits";
    throw new IntegrationError(`You’ve used this month’s ${AI_LIMITS[kind]} AI ${what}. More become available as the 30 days roll over.`);
  }
}

export async function recordUse(shop: string, kind: Kind) {
  await supabaseAdmin().from("shopify_ai_usage").insert({ shop, kind });
}
