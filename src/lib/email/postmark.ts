import "server-only";

// Minimal Postmark client (https://postmarkapp.com/developer/api/email-api).
// Needs POSTMARK_SERVER_TOKEN and EMAIL_FROM (a verified sender signature or domain).

export type Stream = "outbound" | "broadcast";

export const isEmailConfigured = () => Boolean(process.env.POSTMARK_SERVER_TOKEN && process.env.EMAIL_FROM);

export async function sendEmail(msg: {
  to: string;
  subject: string;
  html: string;
  text: string;
  tag: string;
  stream?: Stream;
  unsubscribeUrl?: string;
  attachments?: { name: string; content: string; contentType: string }[]; // content is plain text; encoded here
}): Promise<{ ok: true; id: string } | { ok: false; skipped?: true; error?: string }> {
  if (!isEmailConfigured()) return { ok: false, skipped: true };
  const stream = msg.stream === "broadcast" ? (process.env.POSTMARK_BROADCAST_STREAM ?? "broadcast") : (process.env.POSTMARK_TRANSACTIONAL_STREAM ?? "outbound");
  const headers = msg.unsubscribeUrl
    ? [
        { Name: "List-Unsubscribe", Value: `<${msg.unsubscribeUrl}>` },
        { Name: "List-Unsubscribe-Post", Value: "List-Unsubscribe=One-Click" },
      ]
    : undefined;
  try {
    const res = await fetch("https://api.postmarkapp.com/email", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "X-Postmark-Server-Token": process.env.POSTMARK_SERVER_TOKEN! },
      body: JSON.stringify({
        From: process.env.EMAIL_FROM,
        ReplyTo: process.env.EMAIL_REPLY_TO || undefined,
        To: msg.to,
        Subject: msg.subject,
        HtmlBody: msg.html,
        TextBody: msg.text,
        Tag: msg.tag,
        MessageStream: stream,
        TrackOpens: true,
        Headers: headers,
        Attachments: msg.attachments?.map((a) => ({ Name: a.name, Content: Buffer.from(a.content, "utf8").toString("base64"), ContentType: a.contentType })),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const d = (await res.json().catch(() => ({}))) as { ErrorCode?: number; Message?: string; MessageID?: string };
    if (!res.ok || d.ErrorCode) {
      console.error(`postmark ${res.status} ${d.ErrorCode}: ${d.Message}`);
      return { ok: false, error: d.Message ?? `HTTP ${res.status}` };
    }
    return { ok: true, id: d.MessageID ?? "" };
  } catch (e) {
    console.error("postmark send failed", e);
    return { ok: false, error: String(e) };
  }
}
