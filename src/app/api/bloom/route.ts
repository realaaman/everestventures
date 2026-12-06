import { NextRequest, NextResponse } from "next/server";
import { esc } from "@/lib/email/templates";
import { isEmailConfigured, sendEmail } from "@/lib/email/postmark";
import { answer, type Turn } from "@/lib/bloom/brain";
import { supabaseAdmin } from "@/lib/supabase/server";
import { addMessage, createConversation, messagesAfter, ownConversation, recentMessages, setEmail, setStatus, teamAvailability, type Msg } from "@/lib/bloom/store";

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

async function notifyTeam(history: Msg[], email: string, reason: string, online: boolean) {
  const to = process.env.BLOOM_TEAM_EMAIL || process.env.EMAIL_FROM;
  if (!to || !isEmailConfigured()) return false;
  const transcript = history.map((m) => `${m.role === "visitor" ? "Visitor" : m.role === "staff" ? "Team" : "Bloom"}: ${m.text}`).join("\n");
  const subject = `Bloom handoff${email ? ` from ${email}` : ""}: ${online ? "team online" : "team away"}`;
  const html = `<p><b>Reason:</b> ${esc(reason || "visitor asked")}</p><p><b>Visitor email:</b> ${esc(email || "not given")}</p><p>Open the team console to reply live.</p><pre style="white-space:pre-wrap;font-family:Arial,sans-serif">${esc(transcript)}</pre>`;
  const text = `Reason: ${reason || "visitor asked"}\nVisitor email: ${email || "not given"}\nOpen the team console to reply live.\n\n${transcript}`;
  const r = await sendEmail({ to, subject, html, text, tag: "bloom-handoff" }).catch(() => ({ ok: false as const }));
  return r.ok === true;
}

/** Send a visitor message. Bloom answers while no person has joined; after a handoff, the team answers. */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ error: "You're sending messages quickly. Please wait a few minutes and try again." }, { status: 429 });

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!body || !text || text.length > 600) return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  const email = typeof body.email === "string" && EMAIL.test(body.email.trim()) ? body.email.trim() : "";
  const wantsHuman = body.wantsHuman === true;

  // Continue an open conversation, or start a new one.
  let conv = typeof body.conversationId === "string" && typeof body.token === "string" ? await ownConversation(body.conversationId, body.token) : null;
  if (!conv || conv.status === "closed") {
    const created = await createConversation();
    conv = await ownConversation(created.id, created.token);
    if (!conv) return NextResponse.json({ error: "Couldn't start the chat. Please try again." }, { status: 500 });
    return handle(conv, created.token, text, email, wantsHuman);
  }
  return handle(conv, String(body.token), text, email, wantsHuman);
}

async function handle(conv: { id: string; status: string }, token: string, text: string, email: string, wantsHuman: boolean) {
  if (email) await setEmail(conv.id, email);
  const visitorMsg = await addMessage(conv.id, "visitor", text);
  const out: Msg[] = [visitorMsg];
  const respond = async () => NextResponse.json({ conversationId: conv.id, token, status: (await ownStatus(conv.id)), messages: out });

  // A person is in the conversation: Bloom stays quiet.
  if (conv.status === "waiting" || conv.status === "live") return respond();

  // Bloom answers from the conversation so far.
  const history = await recentMessages(conv.id);
  const turns: Turn[] = history.map((m) => ({ role: m.role === "visitor" ? "visitor" : "bloom", text: m.text }));
  let res;
  try {
    res = await answer(turns, wantsHuman);
  } catch (e) {
    console.error("bloom answer failed", e);
    res = { reply: "", handoff: true, reason: "assistant error" };
  }

  if (!res.handoff) {
    out.push(await addMessage(conv.id, "bloom", res.reply));
    return respond();
  }

  // Hand over to the team. The console shows it; an email goes out too.
  const { online } = await teamAvailability();
  await setStatus(conv.id, "waiting");
  const sent = await notifyTeam([...history, visitorMsg], email, res.reason, online);
  const tail = online
    ? email
      ? `I've passed this to our team. A person will join this chat shortly, and can reply to ${email}.`
      : "I've passed this to our team. A person will join this chat shortly."
    : email
      ? `Our team is away right now. They'll email you at ${email} within 24 business hours.`
      : "Our team is away right now. Leave your email and they'll reply within 24 business hours.";
  out.push(await addMessage(conv.id, "bloom", [res.reply, tail].filter(Boolean).join("\n\n") + (sent ? "" : "\n\n(Our team alert couldn't be sent just now, but your message is saved.)")));
  return respond();
}

async function ownStatus(id: string) {
  const { data } = await supabaseAdmin().from("bloom_conversations").select("status").eq("id", id).maybeSingle();
  return (data?.status as string) ?? "bot";
}

/** Poll for new messages (Bloom, the team). Needs the conversation id and its token. */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const conv = await ownConversation(url.searchParams.get("conversationId") ?? "", url.searchParams.get("token") ?? "");
  if (!conv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const after = Number(url.searchParams.get("after") ?? 0) || 0;
  const [messages, avail] = await Promise.all([messagesAfter(conv.id, after), teamAvailability()]);
  return NextResponse.json({ status: conv.status, online: avail.online, messages });
}
