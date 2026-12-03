import { NextResponse, after, type NextRequest } from "next/server";
import { sendReportToLeads } from "@/lib/email/leads";
import { clientIp } from "@/lib/request";
import { requesterHash, saveLead, scanByToken } from "@/lib/scan/store";
import type { Business } from "@/lib/scan/types";

const LEAD_COOKIE = "vb_lead";
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

// The visitor's email unlocks their free report (and, if they opt in, onboarding emails).
export async function POST(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { email?: unknown; consent?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const found = await scanByToken(token);
  if (!found) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = found.scan.business as Business;
  try {
    const id = await saveLead({
      email,
      scanId: found.scan.id as string,
      business: { name: b?.name, city: b?.city },
      consent: body.consent === true,
      requesterHash: requesterHash(clientIp(req)),
    });
    // Email them the report now if it's ready (otherwise it goes out when the scan finishes).
    after(() => sendReportToLeads(found.scan.id as string).catch((e) => console.error("report email failed", e)));
    const res = NextResponse.json({ ok: true });
    res.cookies.set(LEAD_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
    return res;
  } catch (e) {
    console.error("save lead failed", e);
    return NextResponse.json({ error: "We couldn’t save that just now. Please try again." }, { status: 500 });
  }
}
