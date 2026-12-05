import { NextResponse, type NextRequest } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { DEFAULT_PRICING, getOverrides, getPricing, savePricing } from "@/lib/billing/pricing";

// The team edits prices, allowances and plan features here. Changes apply to
// new checkouts and allowances everywhere; existing subscriptions keep the
// price they signed up at (Authorize.net charges the amount set at signup).

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [live, overrides] = await Promise.all([getPricing(), getOverrides()]);
  return NextResponse.json({ live, defaults: DEFAULT_PRICING, overrides });
}

export async function POST(req: NextRequest) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  const r = await savePricing(body ?? {}, admin.email ?? "admin");
  return "error" in r ? NextResponse.json(r, { status: 400 }) : NextResponse.json(r);
}
