import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { aiConfigured } from "@/lib/sites/ai";
import { overDailyLimit, requester, researchThrottled, scanCharge, scanCost } from "@/lib/scan/access";
import { previousPrompts } from "@/lib/scan/ai-prompts";
import { signDraft } from "@/lib/scan/draft";
import { enginesForScan } from "@/lib/scan/engines";
import { ResolveError, businessInput, resolveBusiness } from "@/lib/scan/resolve";
import { findCompetitors, researchMarket, type Research } from "@/lib/scan/research";
import type { Business } from "@/lib/scan/types";

// Onboarding step 2: resolve the business, read its website, research its
// market on the live web and find who competes with it. Nothing is saved yet.
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Scans aren't switched on yet." }, { status: 503 });
  }
  const input = businessInput((await req.json().catch(() => ({}))) as Record<string, unknown>);
  if (!input.placeId && !input.website && !input.name) return NextResponse.json({ error: "Type your business name, or pick it from the list." }, { status: 400 });
  // Questions are only ever written from facts the owner confirmed.
  if (!input.reach || !input.category) return NextResponse.json({ error: "Please confirm what you sell and where your customers are first." }, { status: 400 });
  if (input.reach === "local" && !input.city?.trim()) return NextResponse.json({ error: "Tell us which city or area you serve." }, { status: 400 });

  const r = await requester(req);
  const limited = await overDailyLimit(r);
  if (limited) return limited;
  if (researchThrottled(r)) return NextResponse.json({ error: "Too many setups from this network in the last hour. Please try again later." }, { status: 429 });

  let business: Business;
  try {
    business = await resolveBusiness(input, { deadlineMs: 14_000 });
  } catch (e) {
    if (e instanceof ResolveError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
  // Before spending on research: can this account scan this business at all?
  const charge = await scanCharge(r, business, input.placeId);
  if ("response" in charge) return charge.response;

  const engines = r.sample ? [] : enginesForScan().engines.map((e) => e.id).filter((e) => !charge.engines || charge.engines.includes(e));
  const card = {
    name: business.name,
    category: business.category,
    website: business.website,
    city: business.city,
    reach: business.reach,
    market: business.market,
    services: business.services ?? [],
    rating: business.rating,
    reviewCount: business.reviewCount,
  };

  // Already tracked: re-scans keep their questions so scores compare over time.
  const kept = charge.locationId ? await previousPrompts(charge.locationId) : null;
  if (kept) {
    const research: Research = { by: [], notes: "", sources: [] };
    return NextResponse.json({ existing: true, draft: signDraft({ business, research }), business: card, questions: kept, engines, cost: scanCost(r, charge.tier, kept.length, engines.length), plan: charge.tier });
  }

  // No guessing: if the live web research doesn't come back, try once more,
  // then stop and say so. Nothing is charged before the scan starts.
  let research: Research = { by: [], notes: "", sources: [] };
  if (!r.sample && aiConfigured()) {
    research = await researchMarket(business);
    if (!research.by.length) research = await researchMarket(business);
    if (!research.by.length) {
      return NextResponse.json({ error: "We couldn't research your market on the web just now, so we stopped rather than guess. Nothing was charged. Please try again in a minute." }, { status: 503 });
    }
  }
  const found = await findCompetitors(business, research).catch((e) => {
    console.error("competitor finder failed", e);
    return { summary: "", competitors: [] };
  });
  return NextResponse.json({
    draft: signDraft({ business, research }),
    business: card,
    competitors: found.competitors,
    summary: found.summary,
    sources: research.sources,
    by: research.by,
    engines,
    // Per question, so the setup screen can show what the chosen questions cost.
    creditsPerQuestion: scanCost(r, charge.tier, 1, engines.length),
    cost: 0,
    plan: charge.tier,
  });
}
