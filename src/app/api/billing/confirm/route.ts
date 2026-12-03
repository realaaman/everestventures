import { NextResponse, type NextRequest } from "next/server";
import { completeCheckout } from "@/lib/billing/service";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";

// Back from the hosted payment page: check the payment and start the subscription.
export async function POST(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { invoice } = (await req.json().catch(() => ({}))) as { invoice?: string };
  if (!invoice || !/^VB[0-9A-F]{16}$/.test(invoice)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { data: co } = await supabaseAdmin().from("billing_checkouts").select("location_id").eq("invoice", invoice).maybeSingle();
  // Only members of the location's org may confirm (RLS on locations).
  const { data: loc } = co ? await supabase.from("locations").select("id").eq("id", co.location_id).maybeSingle() : { data: null };
  if (!loc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    return NextResponse.json(await completeCheckout({ invoice }));
  } catch (e) {
    console.error("confirm failed", e);
    return NextResponse.json({ status: "waiting" });
  }
}
