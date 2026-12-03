import { NextResponse, type NextRequest } from "next/server";
import { claimScan } from "@/lib/scan/store";
import { supabaseServer } from "@/lib/supabase/server";

// After signing up from a report: attach that scanned business to the user's account.
export async function GET(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const back = new URL(`/scan/${token}`, req.url);
  const { data } = await (await supabaseServer()).auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/scan/${token}/claim`)}`, req.url));
  }
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.redirect(back);
  const result = await claimScan(token, userId);
  return NextResponse.redirect(result.ok ? new URL("/dashboard", req.url) : back);
}
