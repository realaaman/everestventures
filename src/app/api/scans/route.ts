import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { clientIp } from "@/lib/request";
import { businessProvider } from "@/lib/scan/business";
import { dispatchScan } from "@/lib/scan/dispatch";
import { planScan } from "@/lib/scan/pipeline";
import { createScan, recentScanCount, recentScanFor, requesterHash } from "@/lib/scan/store";
import { scanWebsite } from "@/lib/scan/website";

// The scan itself may run in this function after the response (see dispatch),
// so give it the time a real scan needs.
export const maxDuration = 300;

const LIMIT_PER_DAY = { real: 3, sample: 25 };

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Scans aren't switched on yet (the server is missing its Supabase secret key)." }, { status: 503 });
  }
  const body = (await req.json().catch(() => ({}))) as { placeId?: string; website?: string };
  if (!body.placeId || typeof body.placeId !== "string" || body.placeId.length > 300) {
    return NextResponse.json({ error: "Pick your business from the list first." }, { status: 400 });
  }

  const hash = requesterHash(clientIp(req));
  const plan0 = planScan({ name: "x", category: "x", city: "x", country: "US" });
  const limit = plan0.sample ? LIMIT_PER_DAY.sample : LIMIT_PER_DAY.real;
  if ((await recentScanCount(hash)) >= limit) {
    return NextResponse.json({ error: "You've reached today's free scan limit. Create an account or try again tomorrow." }, { status: 429 });
  }

  // Reuse a fresh scan of the same place rather than re-asking every AI.
  const cached = await recentScanFor(body.placeId, plan0.sample);
  if (cached) return NextResponse.json({ token: cached, reused: true });

  let business;
  try {
    business = await businessProvider().details(body.placeId);
  } catch (e) {
    console.error("place details failed", e);
    return NextResponse.json({ error: "We couldn't load that business from Google. Please try again." }, { status: 502 });
  }
  if (!business.city) {
    return NextResponse.json({ error: "This listing has no city, so we can't ask local questions about it." }, { status: 422 });
  }

  // Read their website (bounded in time) for services and AI-crawler access.
  const site = body.website || business.website;
  if (site) {
    const w = await Promise.race([
      scanWebsite(site, 4),
      new Promise<null>((r) => setTimeout(() => r(null), 15_000)),
    ]).catch(() => null);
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
        blockedBots: w.blockedBots,
        schemaTypes: [...new Set(w.pages.flatMap((p) => p.schemaTypes))],
        error: w.error,
      };
    }
  }

  // Signed-in visitors' scans go straight into their own org.
  let userId: string | undefined;
  let orgId: string | undefined;
  const { data } = await (await supabaseServer()).auth.getClaims();
  if (data?.claims?.sub) {
    userId = data.claims.sub;
    const { data: m } = await supabaseAdmin().from("org_members").select("org_id").eq("user_id", userId).eq("role", "owner").limit(1).maybeSingle();
    orgId = m?.org_id;
  }

  const plan = planScan(business, { runs: 2, maxPrompts: 10 });
  try {
    const { scanId, token } = await createScan({ business, plan, requesterHash: hash, userId, orgId });
    await dispatchScan(scanId);
    return NextResponse.json({ token });
  } catch (e) {
    console.error("create scan failed", e);
    return NextResponse.json({ error: "We couldn't start the scan. Please try again." }, { status: 500 });
  }
}
