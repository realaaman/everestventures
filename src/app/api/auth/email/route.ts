import { NextResponse, type NextRequest } from "next/server";
import { verifyHook } from "@/lib/email/auth-hook";
import { isEmailConfigured, sendEmail } from "@/lib/email/postmark";
import { authEmail, type AuthAction } from "@/lib/email/templates";
import { siteUrl } from "@/lib/env";

// Supabase Auth → "Send Email" hook. Supabase calls this instead of sending its
// own plain emails; we send Visibloom-branded ones through Postmark.
// Set up in Supabase: Authentication → Hooks → Send Email → HTTPS → this URL.

type Payload = {
  user: { email?: string; new_email?: string };
  email_data: { token?: string; token_hash?: string; token_hash_new?: string; redirect_to?: string; email_action_type: string };
};

const fail = (status: number, message: string) => NextResponse.json({ error: { http_code: status, message } }, { status });
const LINK_TYPES: Record<string, string> = { magiclink: "email", signup: "email", invite: "invite", recovery: "recovery", email_change: "email_change" };

export async function POST(req: NextRequest) {
  const body = await req.text();
  if (!verifyHook(body, req.headers, process.env.SEND_EMAIL_HOOK_SECRET)) return fail(401, "Bad signature");
  if (!isEmailConfigured()) return fail(500, "Email isn't set up yet (Postmark).");

  let p: Payload;
  try {
    p = JSON.parse(body);
  } catch {
    return fail(400, "Bad payload");
  }
  const action = p.email_data?.email_action_type as AuthAction;
  const site = siteUrl();

  // Where to land afterwards: the `next` the login page asked for.
  let next = "/dashboard";
  try {
    const n = new URL(p.email_data.redirect_to ?? "").searchParams.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) next = n;
  } catch {}
  const link = (hash: string | undefined, type: string) =>
    hash ? `${site}/auth/confirm?token_hash=${encodeURIComponent(hash)}&type=${type}&next=${encodeURIComponent(next)}` : undefined;

  const sends: { to: string; url?: string; code?: string }[] = [];
  if (action === "reauthentication") {
    if (p.user.email && p.email_data.token) sends.push({ to: p.user.email, code: p.email_data.token });
  } else if (action === "email_change") {
    // Secure email change: one link to each address. Supabase pairs token_hash_new with the current address.
    if (p.user.email && p.email_data.token_hash_new) sends.push({ to: p.user.email, url: link(p.email_data.token_hash_new, "email_change") });
    if (p.user.new_email && p.email_data.token_hash) sends.push({ to: p.user.new_email, url: link(p.email_data.token_hash, "email_change") });
  } else if (LINK_TYPES[action]) {
    if (p.user.email) sends.push({ to: p.user.email, url: link(p.email_data.token_hash, LINK_TYPES[action]) });
  } else {
    return fail(400, `Unsupported email type: ${action}`);
  }
  if (!sends.length) return fail(400, "Nothing to send");

  for (const s of sends) {
    const m = authEmail({ site, action, url: s.url, code: s.code });
    const r = await sendEmail({ to: s.to, subject: m.subject, html: m.html, text: m.text, tag: `auth-${action}` });
    if (!r.ok) return fail(502, r.error ?? "Couldn't send the email");
  }
  return NextResponse.json({});
}
