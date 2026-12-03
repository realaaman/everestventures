import { NextResponse, type NextRequest } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { orgForEmail } from "@/lib/admin-users";
import { applyOrgPlans } from "@/lib/billing/org-plan";
import { supabaseAdmin } from "@/lib/supabase/server";

// Give an account a plan without payment (trials, partners), or take a comped plan away.
export async function POST(req: NextRequest) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { email, plan } = (await req.json().catch(() => ({}))) as { email?: string; plan?: string };
  if (!email || !["free", "starter", "pro", "growth", "agency"].includes(String(plan))) return NextResponse.json({ error: "Pick an account and a plan." }, { status: 400 });
  const target = await orgForEmail(email);
  if (!target) return NextResponse.json({ error: "No account with that email." }, { status: 404 });
  const db = supabaseAdmin();
  // Comped plans are subscriptions with provider 'comp' (no card, no charges).
  await db.from("subscriptions").update({ status: "ended", updated_at: new Date().toISOString() }).eq("org_id", target.orgId).eq("provider", "comp").neq("status", "ended");
  if (plan !== "free") {
    const { error } = await db.from("subscriptions").insert({ org_id: target.orgId, provider: "comp", plan, status: "active", amount: 0, billing_interval: "month" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  await applyOrgPlans(target.orgId);
  return NextResponse.json({ ok: true });
}
