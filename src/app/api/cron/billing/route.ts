import { NextResponse, type NextRequest } from "next/server";
import { expirePlans, remindTrials } from "@/lib/billing/service";

// Daily (vercel.json): plans that were cancelled and whose paid period ended drop to Free,
// and trials ending in about two days get a reminder email.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const expired = await expirePlans();
  const trials = await remindTrials().catch((e) => ({ error: String(e) }));
  return NextResponse.json({ ...expired, trials });
}
