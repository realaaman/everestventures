import { NextResponse, type NextRequest } from "next/server";
import { AnetError, isBillingConfigured } from "@/lib/billing/authorize-net";
import { startCheckout } from "@/lib/billing/service";
import { supabaseServer } from "@/lib/supabase/server";

// Returns { token, url }: the browser POSTs the token to Authorize.net's hosted payment page.
export async function POST(req: NextRequest) {
  if (!isBillingConfigured()) return NextResponse.json({ error: "Payments aren’t switched on yet." }, { status: 503 });
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { locationId?: string; plan?: string; interval?: string };
  const plan = body.plan === "growth" ? "growth" : body.plan === "pro" ? "pro" : null;
  if (!plan || !body.locationId) return NextResponse.json({ error: "Pick a plan and a business." }, { status: 400 });
  // RLS: the location is only returned to members of its org.
  const { data: loc } = await supabase.from("locations").select("id, org_id, name").eq("id", body.locationId).maybeSingle();
  if (!loc) return NextResponse.json({ error: "Business not found." }, { status: 404 });
  try {
    const r = await startCheckout({
      orgId: loc.org_id as string,
      locationId: loc.id as string,
      locationName: loc.name as string,
      userId,
      email: (auth.claims.email as string | undefined) ?? null,
      plan,
      interval: body.interval === "year" ? "year" : "month",
    });
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: 409 });
    return NextResponse.json(r);
  } catch (e) {
    console.error("checkout failed", e instanceof AnetError ? `${e.code} ${e.message}` : e);
    return NextResponse.json({ error: "Couldn’t open the payment page. Please try again." }, { status: 500 });
  }
}
