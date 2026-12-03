import { NextResponse, type NextRequest } from "next/server";
import { unsubscribeLead, verifyUnsubscribe } from "@/lib/email/leads";

// One-click unsubscribe (RFC 8058) from mail apps, and the button on /unsubscribe.
export async function POST(req: NextRequest) {
  const u = req.nextUrl.searchParams;
  let l = u.get("l") ?? "";
  let s = u.get("s") ?? "";
  if (!l || !s) {
    const f = await req.formData().catch(() => null);
    l = String(f?.get("l") ?? "");
    s = String(f?.get("s") ?? "");
  }
  if (!/^[0-9a-f-]{36}$/i.test(l) || !verifyUnsubscribe(l, s)) return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  await unsubscribeLead(l);
  if ((req.headers.get("accept") ?? "").includes("text/html")) return NextResponse.redirect(new URL("/unsubscribe?done=1", req.url), 303);
  return NextResponse.json({ ok: true });
}
