import "server-only";
import { sendEmail } from "@/lib/email/postmark";
import { btn, esc, h1, layout, p } from "@/lib/email/templates";
import { siteUrl } from "@/lib/env";
import type { Settings } from "./time";

// Branded invitation, update and cancellation emails for strategy calls, each
// with a calendar file (.ics) so the call lands in the guest's calendar.

export type Booking = {
  id: string;
  token: string;
  name: string;
  email: string;
  website: string | null;
  phone: string | null;
  notes: string | null;
  guest_tz: string | null;
  starts_at: string;
  ends_at: string;
  status: "confirmed" | "cancelled";
  meet_url: string | null;
  internal_notes: string | null;
  sequence: number;
  created_at: string;
};

const fromAddress = () => (process.env.EMAIL_FROM ?? "").match(/<([^>]+)>/)?.[1] ?? (process.env.EMAIL_FROM ?? "").trim();

export const meetingLink = (b: Booking, s: Settings) => b.meet_url || s.meeting_url || null;

function when(b: Booking, tz: string) {
  const start = new Date(b.starts_at);
  const day = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(start);
  const t = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d);
  const zone = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "long" }).formatToParts(start).find((x) => x.type === "timeZoneName")?.value ?? tz;
  return { day, time: `${t(start)} – ${t(new Date(b.ends_at))}`, zone };
}

const icsDate = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// Lines over 75 octets are folded (RFC 5545).
const fold = (line: string) => {
  const out: string[] = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 74) {
    let n = 74;
    while (Buffer.byteLength(rest.slice(0, n)) > 74) n--;
    out.push(rest.slice(0, n));
    rest = " " + rest.slice(n);
  }
  out.push(rest);
  return out.join("\r\n");
};

export function ics(b: Booking, s: Settings, method: "REQUEST" | "CANCEL") {
  const link = meetingLink(b, s);
  const manage = `${siteUrl()}/book/${b.token}`;
  const desc = [s.description, link ? `Join: ${link}` : "We’ll email you the video link before the call.", `Reschedule or cancel: ${manage}`].join("\n\n");
  const org = fromAddress();
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Visibloom//Booking//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${method}`,
    "BEGIN:VEVENT",
    `UID:${b.id}@visibloom.ai`,
    `SEQUENCE:${b.sequence}`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(new Date(b.starts_at).toISOString())}`,
    `DTEND:${icsDate(new Date(b.ends_at).toISOString())}`,
    `SUMMARY:${icsText(s.title)}`,
    `DESCRIPTION:${icsText(desc)}`,
    link ? `LOCATION:${icsText(link)}` : "",
    link ? `URL:${icsText(link)}` : "",
    org ? `ORGANIZER;CN=${icsText(s.host_name)}:mailto:${org}` : "",
    `ATTENDEE;CN=${icsText(b.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${b.email}`,
    `STATUS:${method === "CANCEL" ? "CANCELLED" : "CONFIRMED"}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Reminder",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .map(fold)
    .join("\r\n");
}

/** Google Calendar "add event" link, so guests without a mail client that reads .ics still get it in their calendar. */
function googleCalLink(b: Booking, s: Settings) {
  const link = meetingLink(b, s);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: s.title,
    dates: `${icsDate(new Date(b.starts_at).toISOString())}/${icsDate(new Date(b.ends_at).toISOString())}`,
    details: `${s.description}${link ? `\n\nJoin: ${link}` : ""}\n\nReschedule or cancel: ${siteUrl()}/book/${b.token}`,
    ...(link ? { location: link } : {}),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const row = (k: string, v: string) => `<tr><td style="padding:6px 0;width:96px;font-size:13px;color:#8A867C;vertical-align:top">${k}</td><td style="padding:6px 0;font-size:15px;color:#15130F;font-weight:600">${v}</td></tr>`;

export async function sendGuestEmail(b: Booking, s: Settings, kind: "confirmed" | "updated" | "cancelled") {
  const site = siteUrl();
  const tz = b.guest_tz || s.timezone;
  const w = when(b, tz);
  const link = meetingLink(b, s);
  const manage = `${site}/book/${b.token}`;
  const first = esc(b.name.split(/\s+/)[0] || b.name);
  const head = kind === "cancelled" ? "Your call is cancelled" : kind === "updated" ? "Your call has been updated" : "You’re booked in";
  const intro =
    kind === "cancelled"
      ? `Hi ${first}, your ${esc(s.title)} on ${esc(w.day)} has been cancelled. If you’d like to talk another time, you can book a new time whenever suits you.`
      : kind === "updated"
        ? `Hi ${first}, here are the latest details for your ${esc(s.title)}. Your calendar invite is attached.`
        : `Hi ${first}, thanks for booking a ${esc(s.title)} with ${esc(s.host_name)}. Your calendar invite is attached.`;
  const details = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;background:#FBF7F2;border-radius:18px"><tr><td style="padding:18px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row("When", `${esc(w.day)}<br>${esc(w.time)} <span style="font-weight:400;color:#6C695F">(${esc(w.zone)})</span>`)}
${row("Where", link ? `<a href="${esc(link)}" style="color:#D4500F">${esc(link.replace(/^https?:\/\//, ""))}</a>` : "Video call. We’ll email you the link before the call.")}
${row("With", esc(s.host_name))}
</table></td></tr></table>`;
  const body =
    kind === "cancelled"
      ? `${h1(head)}${p(intro)}<div style="margin:22px 0 6px">${btn(`${site}/book`, "Book a new time")}</div>`
      : `${h1(head)}${p(intro)}${details}
${link ? `<div style="margin:0 0 14px">${btn(link, "Join the call")}</div>` : ""}
${p(`<a href="${esc(googleCalLink(b, s))}" style="color:#D4500F;font-weight:600">Add to Google Calendar</a> &nbsp;·&nbsp; <a href="${esc(manage)}" style="color:#D4500F;font-weight:600">Reschedule or cancel</a>`)}
${p(`<b>Before the call:</b> ${esc(s.description)} If you have your website and Google Business Profile handy, we’ll get more done.`)}`;
  const text =
    kind === "cancelled"
      ? `${head}\n\nHi ${b.name}, your ${s.title} on ${w.day} has been cancelled.\n\nBook a new time: ${site}/book\n`
      : `${head}\n\n${s.title} with ${s.host_name}\nWhen: ${w.day}, ${w.time} (${w.zone})\nWhere: ${link ?? "Video call. We'll email you the link before the call."}\n\nReschedule or cancel: ${manage}\n`;
  const subject = kind === "cancelled" ? `Cancelled: ${s.title} on ${w.day}` : `${kind === "updated" ? "Updated" : "Confirmed"}: ${s.title}, ${w.day} at ${w.time.split(" – ")[0]}`;
  return sendEmail({
    to: b.email,
    subject,
    html: layout({ site, preheader: `${w.day}, ${w.time} (${w.zone})`, body, footer: "You’re getting this because you booked a call with Visibloom." }),
    text,
    tag: `booking-${kind}`,
    attachments: [{ name: "invite.ics", content: ics(b, s, kind === "cancelled" ? "CANCEL" : "REQUEST"), contentType: `text/calendar; charset=utf-8; method=${kind === "cancelled" ? "CANCEL" : "REQUEST"}` }],
  });
}

export function hostEmails(s: Settings) {
  const list = [s.notify_email, ...(process.env.ADMIN_EMAILS ?? "").split(/[,;\s]+/)].map((x) => (x ?? "").replace(/^["'<]+|[">']+$/g, "").trim()).filter((x) => x.includes("@"));
  return s.notify_email ? [s.notify_email] : list.slice(0, 3);
}

export async function sendHostEmail(b: Booking, s: Settings, kind: "new" | "cancelled" | "rescheduled") {
  const site = siteUrl();
  const w = when(b, s.timezone);
  const head = kind === "new" ? `New call booked: ${esc(b.name)}` : kind === "cancelled" ? `Call cancelled: ${esc(b.name)}` : `Call rescheduled: ${esc(b.name)}`;
  const body = `${h1(head)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px">
${row("When", `${esc(w.day)}<br>${esc(w.time)} <span style="font-weight:400;color:#6C695F">(${esc(w.zone)})</span>`)}
${row("Email", `<a href="mailto:${esc(b.email)}" style="color:#D4500F">${esc(b.email)}</a>`)}
${b.website ? row("Website", esc(b.website)) : ""}
${b.phone ? row("Phone", esc(b.phone)) : ""}
${b.notes ? row("Notes", esc(b.notes).replace(/\n/g, "<br>")) : ""}
</table><div>${btn(`${site}/dashboard?view=calendar`, "Open the calendar")}</div>`;
  const text = `${head.replace(/&[a-z#0-9]+;/g, "")}\nWhen: ${w.day}, ${w.time} (${w.zone})\nEmail: ${b.email}\n${b.website ? `Website: ${b.website}\n` : ""}${b.notes ? `Notes: ${b.notes}\n` : ""}\n${site}/dashboard?view=calendar\n`;
  await Promise.all(
    hostEmails(s).map((to) =>
      sendEmail({
        to,
        subject: `${kind === "new" ? "New booking" : kind === "cancelled" ? "Cancelled" : "Rescheduled"}: ${b.name}, ${w.day} ${w.time.split(" – ")[0]}`,
        html: layout({ site, preheader: `${w.day}, ${w.time}`, body }),
        text,
        tag: `booking-host-${kind}`,
        attachments: kind === "cancelled" ? undefined : [{ name: "invite.ics", content: ics({ ...b, email: to }, s, "REQUEST"), contentType: "text/calendar; charset=utf-8; method=REQUEST" }],
      }),
    ),
  );
}
