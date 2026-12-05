import { NextResponse, type NextRequest } from "next/server";
import { loadByToken } from "@/lib/geo/store";

// Progress for the live view. The finished report is rendered on the page itself.
export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const row = await loadByToken(token);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { status: row.status, stage: row.stage, progress: row.progress, error: row.error, brand: row.business?.brand ?? null },
    { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  );
}
