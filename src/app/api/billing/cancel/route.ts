import { NextResponse, type NextRequest } from "next/server";
import { cancelAddon, cancelPlan } from "@/lib/billing/service";
import { supabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { addon?: unknown };
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  // Only an owner can cancel the account's plan (RLS returns only their own membership).
  const { data: m } = await supabase.from("org_members").select("org_id, role").eq("user_id", auth.claims.sub).eq("role", "owner").limit(1).maybeSingle();
  if (!m) return NextResponse.json({ error: "Only the account owner can cancel." }, { status: 403 });
  try {
    const r = typeof body.addon === "string" && /^[0-9a-f-]{36}$/.test(body.addon) ? await cancelAddon(m.org_id as string, body.addon) : await cancelPlan(m.org_id as string);
    return "error" in r ? NextResponse.json(r, { status: 409 }) : NextResponse.json(r);
  } catch (e) {
    console.error("cancel failed", e);
    return NextResponse.json({ error: "Couldn’t cancel just now. Please try again." }, { status: 500 });
  }
}
