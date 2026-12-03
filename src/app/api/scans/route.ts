import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { clientIp } from "@/lib/request";
import { businessProvider } from "@/lib/scan/business";
import { dispatchScan } from "@/lib/scan/dispatch";
import { planScan } from "@/lib/scan/pipeline";
import { InsufficientCredits, creditBalance, spendCredits } from "@/lib/billing/credits";
import { CREDIT_COSTS } from "@/lib/billing/plans";
import { createScan, failScan, findOrgLocation, orgLocationCount, recentScanCount, recentScanFor, requesterHash } from "@/lib/scan/store";
import type { Business } from "@/lib/scan/types";
import { readIdentity, scanWebsite } from "@/lib/scan/website";

// The scan itself may run in this function after the response (see dispatch),
// so give it the time a real scan needs.
export const maxDuration = 300;

const LIMIT_PER_DAY = { real: 3, sample: 25 };

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Scans aren't switched on yet (the server is missing its Supabase secret key)." }, { status: 503 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    placeId?: string;
    website?: string;
    // Website-only scans (no Google profile): what the visitor confirmed.
    name?: string;
    category?: string;
    city?: string;
    region?: string;
  };
  const str = (v: unknown, max = 200) => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : undefined);
  const placeId = str(body.placeId, 300);
  const websiteIn = str(body.website, 300);
  if (!placeId && !websiteIn) {
    return NextResponse.json({ error: "Pick your business from the list first." }, { status: 400 });
  }

  const hash = requesterHash(clientIp(req));
  const plan0 = planScan({ name: "x", category: "x", city: "x", country: "US" });
  const limit = plan0.sample ? LIMIT_PER_DAY.sample : LIMIT_PER_DAY.real;

  // Signed-in visitors' scans go straight into their own org and are paid with credits.
  let userId: string | undefined;
  let orgId: string | undefined;
  const { data } = await (await supabaseServer()).auth.getClaims();
  if (data?.claims?.sub) {
    userId = data.claims.sub;
    const { data: m } = await supabaseAdmin().from("org_members").select("org_id").eq("user_id", userId).eq("role", "owner").limit(1).maybeSingle();
    orgId = m?.org_id;
  }
  const balance = orgId ? await creditBalance(orgId) : null;
  const paying = balance !== null; // members with credits set up: credits are the limit, not the daily cap
  if (paying && balance < CREDIT_COSTS.rescan) return noCredits(CREDIT_COSTS.rescan, balance);

  if (!paying && (await recentScanCount(hash)) >= limit) {
    return NextResponse.json({ error: "You've reached today's free scan limit. Create an account or try again tomorrow." }, { status: 429 });
  }

  let business: Business;
  if (placeId) {
    // Reuse a fresh scan of the same place rather than re-asking every AI.
    const cached = paying ? null : await recentScanFor(placeId, plan0.sample);
    if (cached) return NextResponse.json({ token: cached, reused: true });
    try {
      business = await businessProvider().details(placeId);
    } catch (e) {
      console.error("place details failed", e);
      return NextResponse.json({ error: "We couldn't load that business from Google. Please try again." }, { status: 502 });
    }
  } else {
    // No Google profile: the business as its website (and the visitor) describe it.
    const id = await readIdentity(websiteIn!);
    const name = str(body.name, 120) ?? id?.identity.name;
    const city = str(body.city, 80) ?? id?.identity.city;
    if (!name || !city) {
      return NextResponse.json({ error: "Tell us your business name and city so we can ask local questions." }, { status: 422 });
    }
    business = {
      name,
      category: str(body.category, 80) ?? id?.identity.category ?? "Local business",
      city,
      region: str(body.region, 40) ?? id?.identity.region,
      country: (id?.identity.country && id.identity.country.length === 2 ? id.identity.country : "US").toUpperCase(),
      address: [id?.identity.street, city, id?.identity.region, id?.identity.postalCode].filter(Boolean).join(", ") || undefined,
      phone: id?.identity.phone,
      website: id?.origin ?? websiteIn,
    };
  }
  if (!business.city) {
    return NextResponse.json({ error: "This listing has no city, so we can't ask local questions about it." }, { status: 422 });
  }

  // Read their whole website (bounded in time): services, crawler access and the full audit.
  const site = websiteIn || business.website;
  if (site) {
    const w = await scanWebsite(site, 15, { googlePhone: placeId ? business.phone : undefined, googleStreet: placeId ? business.address : undefined, deadlineMs: 18_000 }).catch(() => null);
    if (w) {
      business.website ??= w.origin;
      const seen = new Set<string>();
      business.services = [...(business.services ?? []), ...w.services]
        .filter((x) => {
          const k = x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
          return k && !seen.has(k) && (seen.add(k), true);
        })
        .slice(0, 6);
      business.site = {
        origin: w.origin,
        pagesRead: w.pages.length,
        pages: w.pages.map((p) => new URL(p.url).pathname),
        blockedBots: w.blockedBots,
        schemaTypes: [...new Set(w.pages.flatMap((p) => p.schemaTypes))],
        checks: w.checks,
        error: w.error,
      };
    }
  }

  // What this scan costs: re-scanning a tracked business, adding another one, or free for the first.
  let locationId: string | undefined;
  let cost = 0;
  let reason = "scan";
  if (orgId && paying) {
    locationId = await findOrgLocation(orgId, { placeId: business.placeId ?? placeId, name: business.name, city: business.city });
    if (locationId) [cost, reason] = [CREDIT_COSTS.rescan, "rescan"];
    else if ((await orgLocationCount(orgId)) > 0) [cost, reason] = [CREDIT_COSTS.newBusiness, "new_business"];
    if (cost > balance!) return noCredits(cost, balance!);
  }

  const plan = planScan(business, { runs: 2, maxPrompts: 10 });
  try {
    const { scanId, token } = await createScan({ business, plan, requesterHash: hash, userId, orgId, locationId });
    if (cost > 0 && orgId) {
      try {
        await spendCredits(orgId, cost, reason, `scan:${scanId}`);
      } catch (e) {
        if (e instanceof InsufficientCredits) {
          await failScan(scanId, "Not enough credits.");
          return noCredits(e.need, e.have);
        }
        throw e;
      }
    }
    await dispatchScan(scanId);
    return NextResponse.json({ token });
  } catch (e) {
    console.error("create scan failed", e);
    return NextResponse.json({ error: "We couldn't start the scan. Please try again." }, { status: 500 });
  }
}

function noCredits(need: number, have: number) {
  return NextResponse.json(
    { error: `This scan needs ${need} credits and you have ${have}. Top up in Billing to keep scanning.`, needCredits: true, buyUrl: "/dashboard?view=billing" },
    { status: 402 },
  );
}
