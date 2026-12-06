import { NextRequest, NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { addMessage, messagesAfter, openConversations, setAvailability, setStatus, teamAvailability, type Status } from "@/lib/bloom/store";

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
    return NextResponse.json({ ok: true, message: msg });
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

