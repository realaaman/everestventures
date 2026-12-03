import { NextResponse, type NextRequest } from "next/server";
import { expirePlans } from "@/lib/billing/service";

// Daily (vercel.json): plans that were cancelled and whose paid period ended drop to Free.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await expirePlans());
}
