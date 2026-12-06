import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { dispatchScan } from "@/lib/scan/dispatch";
import { planScan } from "@/lib/scan/pipeline";
import { previousPrompts } from "@/lib/scan/ai-prompts";
import { aiConfigured } from "@/lib/sites/ai";
import { InsufficientCredits, spendCredits } from "@/lib/billing/credits";
import { applyOrgPlans } from "@/lib/billing/org-plan";
import { noCredits, overDailyLimit, requester, scanCharge, scanCost } from "@/lib/scan/access";
import { MAX_QUESTIONS, readDraft, type Draft } from "@/lib/scan/draft";
import { ResolveError, businessInput, clean, resolveBusiness } from "@/lib/scan/resolve";
import { cleanDomain } from "@/lib/scan/research";
import { attachLeadToScan, createScan, failScan, recentScanFor } from "@/lib/scan/store";
import type { Business, Prompt, Rival } from "@/lib/scan/types";

// The scan itself may run in this function after the response (see dispatch),
// so give it the time a real scan needs.
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Scans aren't switched on yet (the server is missing its Supabase secret key)." }, { status: 503 });
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const r = await requester(req);
  const limited = await overDailyLimit(r);
  if (limited) return limited;

  // From onboarding: the business the server already resolved and researched,
  // plus the competitors and questions the owner reviewed.
  const draft = body.draft ? readDraft<Draft>(body.draft) : null;
  if (body.draft && !draft) return NextResponse.json({ error: "This setup expired. Please start again." }, { status: 410 });

  const input = businessInput(body);
  let business: Business;
  let chosen: Prompt[] | undefined;
  if (draft) {
    business = draft.business;
    business.competitors = rivalsFrom(body.competitors);
    const qs = questionsFrom(body.questions, business);
    if (qs.length) {
      chosen = qs.map(({ text, intent, weight }) => ({ text, intent, weight }));
      business.research = {
        status: "done",
        by: draft.research.by,
        summary: clean(body.summary, 600),
        sources: draft.research.sources.slice(0, 12),
        basis: qs.map((q) => q.basis),
        topics: qs.map((q) => q.topic),
      };
    }
  } else {
    if (!input.placeId && !input.website && !input.name) return NextResponse.json({ error: "Type your business name, or pick it from the list." }, { status: 400 });
    // Reuse a fresh scan of the same place rather than re-asking every AI.
    if (input.placeId && !r.paying) {
      const cached = await recentScanFor(input.placeId, r.sample);
      if (cached) {
        const { scanByToken } = await import("@/lib/scan/store");
        const found = await scanByToken(cached);
        if (found) await attachLeadToScan(req.cookies.get("vb_lead")?.value, found.scan.id as string).catch(() => {});
        return NextResponse.json({ token: cached, reused: true });
      }
    }
    try {
      business = await resolveBusiness(input);
    } catch (e) {
      if (e instanceof ResolveError) return NextResponse.json({ error: e.message }, { status: e.status });
      throw e;
    }
  }

  const charge = await scanCharge(r, business, input.placeId);
  if ("response" in charge) return charge.response;
  const { locationId, tier } = charge;

  // Questions the owner just reviewed in setup come first: running setup again
  // ("Redo setup") is how a tracked business replaces poor questions. Otherwise
  // re-scans keep their questions so results compare over time. A business with
  // neither goes through setup first: we never ask AI template questions built
  // on facts nobody confirmed. Nothing has been charged at this point.
  const prompts = chosen ?? (locationId ? (await previousPrompts(locationId)) ?? undefined : undefined);
  if (!prompts && !r.sample && aiConfigured()) {
    return NextResponse.json(
      { error: "Let’s confirm a few facts about this business before we scan it.", setup: `/scan?q=${encodeURIComponent(business.website ?? business.name)}` },
      { status: 409 },
    );
  }
  const plan = planScan(business, { runs: 1, maxPrompts: MAX_QUESTIONS, prompts, engines: charge.engines });
  // Paid plans: one credit per question per AI (each is asked twice; you pay once).
  const cost = scanCost(r, tier, plan.prompts.length, plan.engines.length);
  const reason = locationId ? "rescan" : "scan";
  if (cost > (r.balance ?? 0)) return noCredits(cost, r.balance ?? 0);
  try {
    const { scanId, token } = await createScan({ business, plan, requesterHash: r.hash, userId: r.userId, orgId: r.orgId, locationId });
    if (r.orgId && !locationId) await applyOrgPlans(r.orgId); // a new business joins the account's plan
    if (cost > 0 && r.orgId) {
      try {
        await spendCredits(r.orgId, cost, reason, `scan:${scanId}`);
      } catch (e) {
        if (e instanceof InsufficientCredits) {
          await failScan(scanId, "Not enough credits.");
          return noCredits(e.need, e.have);
        }
        throw e;
      }
    }
    // Came from the free audit page: email them this report when it's done.
    await attachLeadToScan(req.cookies.get("vb_lead")?.value, scanId).catch((e) => console.error("attach lead failed", e));
    await dispatchScan(scanId);
    return NextResponse.json({ token });
  } catch (e) {
    console.error("create scan failed", e);
    return NextResponse.json({ error: "We couldn't start the scan. Please try again." }, { status: 500 });
  }
}

const INTENTS = new Set(["best", "recommend", "near", "urgent", "price", "service", "trust", "compare", "how"]);

/** The owner's reviewed questions: their own wording, checked for size only. */
function questionsFrom(v: unknown, b: Business) {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const name = b.name.toLowerCase();
  return v
    .map((q) => {
      const o = (q ?? {}) as Record<string, unknown>;
      const text = clean(o.text, 260)?.replace(/\s+/g, " ");
      return {
        text: text ?? "",
        intent: typeof o.intent === "string" && INTENTS.has(o.intent) ? o.intent : "recommend",
        weight: Math.min(1, Math.max(0.3, Number(o.weight) || 0.6)),
        basis: clean(o.basis, 90) ?? "",
        topic: clean(o.topic, 60) ?? "",
      };
    })
    .filter((q) => {
      const k = q.text.toLowerCase();
      // A question naming the business itself would always "find" it.
      if (q.text.length < 8 || k.includes(name) || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, MAX_QUESTIONS);
}

function rivalsFrom(v: unknown): Rival[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((c) => {
      const o = (c ?? {}) as Record<string, unknown>;
      const website = cleanDomain(clean(o.website, 200));
      return { name: clean(o.name, 80) ?? website ?? "", website, why: clean(o.why, 120), source: o.source === "ai" ? ("ai" as const) : ("you" as const) };
    })
    .filter((c) => c.name)
    .slice(0, 10);
}
