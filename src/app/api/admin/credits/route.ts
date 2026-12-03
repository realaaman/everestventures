import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { orgForEmail } from "@/lib/admin-users";
import { creditBalance, grantCredits } from "@/lib/billing/credits";

// Send credits to a user so they can try things (shows as "gift" in their history).
export async function POST(req: NextRequest) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { email, amount } = (await req.json().catch(() => ({}))) as { email?: string; amount?: number };
  const n = Math.trunc(Number(amount));
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter the user's email." }, { status: 400 });
  if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 100_000) return NextResponse.json({ error: "Amount must be between 1 and 100,000 (negative to take back)." }, { status: 400 });
  const target = await orgForEmail(email);
  if (!target) return NextResponse.json({ error: "No account with that email. They need to sign up first." }, { status: 404 });
  if (n < 0 && ((await creditBalance(target.orgId)) ?? 0) < -n) return NextResponse.json({ error: "They don't have that many credits." }, { status: 400 });
  const balance = await grantCredits(target.orgId, n, n > 0 ? "gift" : "adjustment", `gift:${randomUUID()}`);
  console.info(`admin ${admin.id} sent ${n} credits to org ${target.orgId}`);
  return NextResponse.json({ ok: true, balance });
}
