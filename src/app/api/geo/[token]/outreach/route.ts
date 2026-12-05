import { NextResponse, type NextRequest } from "next/server";
import { requester, researchThrottled } from "@/lib/scan/access";
import { KIND_LABEL } from "@/lib/report/metrics";
import { aiConfigured, outreachDraft } from "@/lib/geo/ai";
import { polish } from "@/lib/geo/build";
import { loadByToken } from "@/lib/geo/store";

// A draft outreach email for one of the report's authority opportunities. A draft only: nothing is sent.
export async function POST(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const row = await loadByToken(token);
  if (!row?.result) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!aiConfigured()) return NextResponse.json({ error: "Drafts aren’t available right now." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { index?: number };
  const item = polish(row.result).authority[Number(body.index)];
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const r = await requester(req);
  if (researchThrottled(r, 10)) return NextResponse.json({ error: "Too many drafts. Please wait a little and try again." }, { status: 429 });
  try {
    const d = await outreachDraft({ brand: row.result.brand, domain: row.result.domain, site: item.domain, url: item.url, topic: row.result.config.prompts[0], kind: KIND_LABEL[item.kind].toLowerCase() });
    return NextResponse.json(d);
  } catch (e) {
    console.error("geo outreach failed", e);
    return NextResponse.json({ error: "We couldn’t write a draft just now." }, { status: 502 });
  }
}
