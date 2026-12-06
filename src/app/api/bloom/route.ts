import { NextRequest, NextResponse } from "next/server";
import { esc } from "@/lib/email/templates";
import { isEmailConfigured, sendEmail } from "@/lib/email/postmark";
import { answer, type Turn } from "@/lib/bloom/brain";
import { teamOpen } from "@/lib/bloom/hours";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Per-IP limit: 20 messages per 10 minutes. In-memory, so it resets on each
// server instance; enough to stop casual abuse, not a hard guarantee.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

function parse(body: unknown): { turns: Turn[]; email: string; wantsHuman: boolean } | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.messages) || b.messages.length < 1 || b.messages.length > 20) return null;
  const turns: Turn[] = [];
  for (const m of b.messages) {
    if (!m || typeof m !== "object") return null;
    const r = m as Record<string, unknown>;
    if ((r.role !== "visitor" && r.role !== "bloom") || typeof r.text !== "string" || r.text.length > 600) return null;
    turns.push({ role: r.role, text: r.text.trim() });
  }
  if (turns[turns.length - 1].role !== "visitor" || !turns[turns.length - 1].text) return null;
  const email = typeof b.email === "string" && EMAIL.test(b.email.trim()) ? b.email.trim() : "";
  return { turns, email, wantsHuman: b.wantsHuman === true };
}

async function notifyTeam(turns: Turn[], email: string, reason: string, open: boolean) {
  const to = process.env.BLOOM_TEAM_EMAIL || process.env.EMAIL_FROM;
  if (!to || !isEmailConfigured()) return false;
  const transcript = turns.map((t) => `${t.role === "visitor" ? "Visitor" : "Bloom"}: ${t.text}`).join("\n");
  const subject = `Bloom handoff${email ? ` from ${email}` : ""}: ${open ? "team online" : "team away"}`;
  const html = `<p><b>Reason:</b> ${esc(reason || "visitor asked")}</p><p><b>Visitor email:</b> ${esc(email || "not given")}</p><pre style="white-space:pre-wrap;font-family:Arial,sans-serif">${esc(transcript)}</pre>`;
  const text = `Reason: ${reason || "visitor asked"}\nVisitor email: ${email || "not given"}\n\n${transcript}`;
  const r = await sendEmail({ to, subject, html, text, tag: "bloom-handoff" }).catch(() => ({ ok: false as const }));
  return r.ok === true;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ error: "You're sending messages quickly. Please wait a few minutes and try again." }, { status: 429 });

  const body = parse(await req.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "Invalid message." }, { status: 400 });

  let out;
  try {
    out = await answer(body.turns, body.wantsHuman);
  } catch (e) {
    console.error("bloom answer failed", e);
    out = { reply: "", handoff: true, reason: "assistant error" };
  }

  if (!out.handoff) return NextResponse.json({ reply: out.reply, handedOff: false });

  const open = teamOpen();
  const sent = await notifyTeam(body.turns, body.email, out.reason, open);
  if (!sent) {
    return NextResponse.json({
      reply: "Sorry, I couldn't reach our team just now. Please try again in a few minutes.",
      handedOff: false,
    });
  }
  const tail = open
    ? body.email
      ? `I've passed this to our team and they'll reply to ${body.email}.`
      : "I've passed this to our team. Leave your email below so they can reply."
    : body.email
      ? `Our team is away right now. They'll email you at ${body.email} within 24 business hours.`
      : "Our team is away right now. Leave your email below and they'll email you within 24 business hours.";
  return NextResponse.json({ reply: [out.reply, tail].filter(Boolean).join("\n\n"), handedOff: true, teamOpen: open });
}
