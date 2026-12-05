import { NextResponse, type NextRequest } from "next/server";
import { COUNTRIES } from "@/lib/audit/countries";
import { isSupabaseConfigured } from "@/lib/env";
import { clientIp } from "@/lib/request";
import { cleanDomain } from "@/lib/scan/research";
import { TRACKER_SOURCES } from "@/lib/tools/trackers";
import { requesterHash, saveAuditLead } from "@/lib/scan/store";

/** Which page the email came from, for counting what works. */
const SOURCES = ["free-audit", ...TRACKER_SOURCES];
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

// The free audit page: save the email first, then hand over to the guided scan.
// The report is emailed when that scan finishes (see attachLeadToScan).
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Audits aren't switched on yet." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  const raw = typeof body.website === "string" ? body.website.trim().slice(0, 300) : "";
  const domain = cleanDomain(raw);
  if (!domain || !domain.includes(".")) return NextResponse.json({ error: "Please enter your website, like yourbusiness.com." }, { status: 400 });
  const country = typeof body.country === "string" && COUNTRIES.includes(body.country) ? body.country : "United States";
  const source = typeof body.source === "string" && SOURCES.includes(body.source) ? body.source : "free-audit";
  try {
    const id = await saveAuditLead({ email, website: domain, country, consent: body.consent === true, requesterHash: requesterHash(clientIp(req)), source });
    const res = NextResponse.json({ next: `/scan?q=${encodeURIComponent(domain)}` });
    res.cookies.set("vb_lead", id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
    return res;
  } catch (e) {
    console.error("audit lead failed", e);
    return NextResponse.json({ error: "We couldn’t save that just now. Please try again." }, { status: 500 });
  }
}
