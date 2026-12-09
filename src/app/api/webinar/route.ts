import { NextResponse, type NextRequest } from "next/server";
import { isEmailConfigured, sendEmail } from "@/lib/email/postmark";
import { esc } from "@/lib/email/templates";

// Webinar sign-ups: emails the team the registrant's details and a confirmation to the registrant.
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const name = clean(b?.name, 80);
  const email = clean(b?.email, 120);
  const business = clean(b?.business, 120);
  const city = clean(b?.city, 80);
  if (!name || !EMAIL.test(email)) return NextResponse.json({ error: "Add your name and a valid email." }, { status: 400 });
  if (!isEmailConfigured()) return NextResponse.json({ error: "Sign-up is unavailable right now. Please try again later." }, { status: 503 });

  const team = process.env.BLOOM_TEAM_EMAIL || process.env.EMAIL_FROM;
  const sent = team
    ? await sendEmail({
        to: team,
        subject: `Webinar sign-up: ${name}${business ? `, ${business}` : ""}`,
        html: `<p><b>Name:</b> ${esc(name)}</p><p><b>Email:</b> ${esc(email)}</p><p><b>Business:</b> ${esc(business || "not given")}</p><p><b>City:</b> ${esc(city || "not given")}</p>`,
        text: `Name: ${name}\nEmail: ${email}\nBusiness: ${business || "not given"}\nCity: ${city || "not given"}`,
        tag: "webinar-signup",
      }).catch(() => ({ ok: false }))
    : { ok: false };
  if (!sent.ok) return NextResponse.json({ error: "Couldn’t sign you up. Please try again." }, { status: 502 });

  await sendEmail({
    to: email,
    subject: "You're registered for the Visibloom webinar",
    html: `<p>Hi ${esc(name)},</p><p>You're registered for the free webinar on how local businesses get recommended by AI. We'll email you the joining link and a reminder before the session.</p><p>Visibloom</p>`,
    text: `Hi ${name},\n\nYou're registered for the free webinar on how local businesses get recommended by AI. We'll email you the joining link and a reminder before the session.\n\nVisibloom`,
    tag: "webinar-confirm",
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
