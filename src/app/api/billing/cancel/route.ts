import { NextResponse, type NextRequest } from "next/server";
import { cancelPlan } from "@/lib/billing/service";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { locationId } = (await req.json().catch(() => ({}))) as { locationId?: string };
  const { data: loc } = locationId ? await supabase.from("locations").select("id").eq("id", locationId).maybeSingle() : { data: null };
  if (!loc) return NextResponse.json({ error: "Business not found." }, { status: 404 });
  try {
    const r = await cancelPlan(loc.id as string);
    return "error" in r ? NextResponse.json(r, { status: 409 }) : NextResponse.json(r);
  } catch (e) {
    console.error("cancel failed", e);
    return NextResponse.json({ error: "Couldn’t cancel just now. Please try again." }, { status: 500 });
  }
}
