import { NextRequest, NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { addMessage, messagesAfter, openConversations, setAvailability, setStatus, teamAvailability, visitorEmail, type Status } from "@/lib/bloom/store";
import { isEmailConfigured, sendEmail } from "@/lib/email/postmark";
import { esc } from "@/lib/email/templates";

// Team console API. Only signed-in admins (ADMIN_EMAILS) get through.

const UUID = /^[0-9a-f-]{36}$/i;

export async function GET(req: NextRequest) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0) || 0;
  const [conversations, avail] = await Promise.all([openConversations(), teamAvailability()]);
  const messages = UUID.test(id) ? await messagesAfter(id, after) : [];
  return NextResponse.json({ conversations, messages, ...avail });
}

export async function POST(req: NextRequest) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  if (b.action === "availability") {
    const v = b.online === true ? true : b.online === false ? false : null;
    await setAvailability(v);
    return NextResponse.json({ ok: true, ...(await teamAvailability()) });
  }

  const id = typeof b.conversationId === "string" ? b.conversationId : "";
  if (!UUID.test(id)) return NextResponse.json({ error: "Unknown conversation" }, { status: 400 });

  if (b.action === "reply") {
    const text = typeof b.text === "string" ? b.text.trim() : "";
    if (!text || text.length > 2000) return NextResponse.json({ error: "Write a reply first (2000 characters at most)." }, { status: 400 });
    const msg = await addMessage(id, "staff", text);
    await setStatus(id, "live");
    // Visitors who left an email get the reply by email too, so they see it even after closing the chat.
    const to = await visitorEmail(id);
    let emailed = false;
    if (to && isEmailConfigured()) {
      const r = await sendEmail({
        to,
        subject: "A reply from the Visibloom team",
        html: `<p>Hi, a person from the Visibloom team replied to your question:</p><blockquote style="border-left:3px solid #F2641E;padding-left:12px;margin-left:0;white-space:pre-wrap">${esc(text)}</blockquote><p>You can keep the conversation going in the chat on <a href="https://visibloom.ai">visibloom.ai</a>, or just reply to this email.</p>`,
        text: `Hi, a person from the Visibloom team replied to your question:\n\n${text}\n\nKeep the conversation going in the chat on visibloom.ai, or reply to this email.`,
        tag: "bloom-reply",
      }).catch(() => ({ ok: false }));
      emailed = r.ok === true;
    }
    return NextResponse.json({ ok: true, message: msg, emailed });
  }

  const next: Record<string, Status> = { handback: "bot", close: "closed" };
  const status = typeof b.action === "string" ? next[b.action] : undefined;
  if (!status) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  if (status === "bot") {
    await addMessage(id, "bloom", "The team has finished for now. I'm back if you have more questions.");
  }
  await setStatus(id, status);
  return NextResponse.json({ ok: true });
}

