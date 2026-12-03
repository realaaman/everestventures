import { NextResponse, type NextRequest } from "next/server";
import { runOnboarding } from "@/lib/email/leads";

export const maxDuration = 60;

// Called daily by Vercel Cron (vercel.json). Vercel sends `Authorization: Bearer $CRON_SECRET`.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await runOnboarding());
}
