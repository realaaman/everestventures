import { NextResponse, type NextRequest } from "next/server";

// Authorize.net's hosted page returns here. A plain path (no ? or &) because their
// page breaks on query strings in return URLs; we forward to the billing page.
export async function GET(req: NextRequest, ctx: { params: Promise<{ invoice: string }> }) {
  const { invoice } = await ctx.params;
  const ok = /^VB[0-9A-F]{10,16}$/.test(invoice);
  return NextResponse.redirect(new URL(ok ? `/dashboard?view=billing&checkout=${invoice}` : "/dashboard?view=billing", req.url), 303);
}
