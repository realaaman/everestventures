import { NextResponse, type NextRequest } from "next/server";
import { AnetError, isBillingConfigured } from "@/lib/billing/authorize-net";
import { CREDIT_PACKS, isAddonId, isSalePlan, type PackId } from "@/lib/billing/plans";
import { startAddonCheckout, startCheckout, startPackCheckout } from "@/lib/billing/service";
import { supabaseServer } from "@/lib/supabase/server";

// Returns { token, url }: the browser POSTs the token to Authorize.net's hosted payment page.
export async function POST(req: NextRequest) {
  if (!isBillingConfigured()) return NextResponse.json({ error: "Payments aren’t switched on yet." }, { status: 503 });
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { locationId?: string; plan?: string; interval?: string; pack?: string; addon?: string; embedded?: boolean; trial?: boolean };
  const embedded = body.embedded === true;
  const email = (auth.claims.email as string | undefined) ?? null;

  // Monthly add-on on top of the plan.
  if (body.addon !== undefined) {
    if (!isAddonId(body.addon)) return NextResponse.json({ error: "Unknown add-on." }, { status: 400 });
    const { data: m } = await supabase.from("org_members").select("org_id").eq("user_id", userId).eq("role", "owner").limit(1).maybeSingle();
    if (!m) return NextResponse.json({ error: "Only the account owner can change billing." }, { status: 403 });
    try {
      const r = await startAddonCheckout({ orgId: m.org_id as string, userId, email, addon: body.addon, embedded });
      return "error" in r ? NextResponse.json(r, { status: 409 }) : NextResponse.json(r);
    } catch (e) {
      console.error("add-on checkout failed", e instanceof AnetError ? `${e.code} ${e.message}` : e);
      return NextResponse.json({ error: "Couldn’t open the payment page. Please try again." }, { status: 500 });
    }
  }

  // Credit pack: tied to the buyer's org, not a location.
  if (body.pack) {
    if (!CREDIT_PACKS.some((p) => p.id === body.pack)) return NextResponse.json({ error: "Unknown pack." }, { status: 400 });
    const { data: m } = await supabase.from("org_members").select("org_id").eq("user_id", userId).limit(1).maybeSingle();
    if (!m) return NextResponse.json({ error: "Run your first scan to set up your account." }, { status: 404 });
    try {
      const r = await startPackCheckout({ orgId: m.org_id as string, userId, email, pack: body.pack as PackId, embedded });
      return "error" in r ? NextResponse.json(r, { status: 400 }) : NextResponse.json(r);
    } catch (e) {
      console.error("pack checkout failed", e instanceof AnetError ? `${e.code} ${e.message}` : e);
      return NextResponse.json({ error: "Couldn’t open the payment page. Please try again." }, { status: 500 });
    }
  }

  if (!isSalePlan(body.plan)) return NextResponse.json({ error: "Pick a plan." }, { status: 400 });
  const plan = body.plan;
  // RLS: only the user's own org comes back.
  const { data: m } = await supabase.from("org_members").select("org_id").eq("user_id", userId).limit(1).maybeSingle();
  if (!m) return NextResponse.json({ error: "Run your first scan to set up your account." }, { status: 404 });
  try {
    const r = await startCheckout({
      orgId: m.org_id as string,
      userId,
      email,
      plan,
      interval: body.interval === "year" ? "year" : "month",
      trial: body.trial === true,
      embedded,
    });
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: 409 });
    return NextResponse.json(r);
  } catch (e) {
    console.error("checkout failed", e instanceof AnetError ? `${e.code} ${e.message}` : e);
    return NextResponse.json({ error: "Couldn’t open the payment page. Please try again." }, { status: 500 });
  }
}
