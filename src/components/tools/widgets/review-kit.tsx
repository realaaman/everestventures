"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CopyButton, Err, Field, Results, Run, SmallButton, field } from "./kit";

// Review request kit: a direct Google review link, a QR code and ready-to-send
// messages. Runs entirely in the browser.

/** A direct "write a review" link from a Place ID, or a review link the owner pasted. */
export function reviewLink(input: string): string | null {
  const v = input.trim();
  if (!v) return null;
  if (/^https:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      return /(^|\.)(google\.[a-z.]+|g\.page|goo\.gl|maps\.app\.goo\.gl)$/i.test(u.hostname) ? u.toString() : null;
    } catch {
      return null;
    }
  }
  if (/^[A-Za-z0-9_-]{16,}$/.test(v)) return `https://search.google.com/local/writereview?placeid=${v}`;
  return null;
}

type Tone = "friendly" | "professional";

function messages(o: { business: string; link: string; first: string; service: string; sender: string; tone: Tone }) {
  const hi = o.first ? `Hi ${o.first}` : "Hi there";
  const what = o.service ? ` with your ${o.service}` : "";
  const sign = o.sender ? `${o.sender}, ${o.business}` : o.business;
  const warm = o.tone === "friendly";
  return [
    {
      id: "sms",
      name: "Text message (SMS)",
      note: "Send within a day of the visit. Keep it short; texts are read more than emails.",
      text: warm
        ? `${hi}, thanks for choosing ${o.business}! If you have a minute, we’d really appreciate a quick Google review: ${o.link} – ${o.sender || o.business}`
        : `${hi}, thank you for visiting ${o.business}. We’d value your feedback in a short Google review: ${o.link}`,
    },
    {
      id: "email",
      name: "Email",
      note: "Good for appointments and projects. Personalise the first line if you can.",
      text: `Subject: How did we do, ${o.first || "and could you tell others"}?

${hi},

Thank you for choosing ${o.business}${what}. ${warm ? "We hope everything went well!" : "We hope you were happy with the service."}

Reviews help other people in the area find a business they can trust, and they help us improve. If you have two minutes, we’d be grateful if you could share your experience on Google:

${o.link}

${warm ? "Thanks so much," : "Kind regards,"}
${sign}`,
    },
    {
      id: "whatsapp",
      name: "WhatsApp",
      note: "Only message customers who have opted in to hear from you this way.",
      text: `${hi} 👋 Thanks again for choosing ${o.business}${what}. Would you mind leaving us a quick Google review? It really helps a small business like ours: ${o.link}`,
    },
    {
      id: "in-person",
      name: "In person (what to say)",
      note: "Ask at the moment the customer is happiest, then hand over the QR code or text the link.",
      text: `“I’m glad you’re happy with it. We’re a local business and reviews really help people find us. Would you be open to leaving us a quick Google review? I can text you the link, or you can scan this code.”`,
    },
    {
      id: "reminder",
      name: "Gentle reminder (one only)",
      note: "Send once, 3–5 days later, only to people who didn’t respond. Never more than once.",
      text: `${hi}, just a quick follow-up from ${o.business}. If you have a moment, a short review would mean a lot to us: ${o.link} No worries if not, and thanks again!`,
    },
    {
      id: "receipt",
      name: "Receipt, invoice or card line",
      note: "Print it with the QR code on receipts, invoices, thank-you cards or the counter.",
      text: `Enjoyed your visit? Scan to review ${o.business} on Google, or visit ${o.link}`,
    },
  ];
}

export function ReviewKit() {
  const [business, setBusiness] = useState("");
  const [place, setPlace] = useState("");
  const [first, setFirst] = useState("");
  const [service, setService] = useState("");
  const [sender, setSender] = useState("");
  const [tone, setTone] = useState<Tone>("friendly");
  const [err, setErr] = useState("");
  const [kit, setKit] = useState<null | { link: string; business: string }>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setErr("");
        const link = reviewLink(place);
        if (!business.trim()) return setErr("Add your business name.");
        if (!link) return setErr("Paste your Google Place ID or a Google review link (it starts with https://).");
        setKit({ link, business: business.trim() });
      }}
      className="mt-5 grid gap-4"
    >
      <Field name="Business name">
        <input className={field} value={business} onChange={(e) => setBusiness(e.target.value)} placeholder="Northside Dental" maxLength={120} />
      </Field>
      <Field name="Google Place ID or review link" hint="Find your Place ID with Google’s Place ID Finder, or copy the review link from your Business Profile (“Ask for reviews”).">
        <input className={field} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="ChIJ… or https://g.page/r/…" maxLength={400} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="Customer’s first name (optional)">
          <input className={field} value={first} onChange={(e) => setFirst(e.target.value)} placeholder="Sam" maxLength={40} />
        </Field>
        <Field name="Your name (optional)">
          <input className={field} value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Dr. Lee" maxLength={60} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="Service (optional)">
          <input className={field} value={service} onChange={(e) => setService(e.target.value)} placeholder="cleaning" maxLength={60} />
        </Field>
        <Field name="Tone">
          <select className={field} value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
            <option value="friendly">Friendly</option>
            <option value="professional">Professional</option>
          </select>
        </Field>
      </div>
      <Err>{err}</Err>
      <Run>Make my review kit</Run>
      <p className="text-center text-xs text-muted">Runs in your browser. Nothing is sent to us.</p>
      {kit && <KitResults {...kit} first={first.trim()} service={service.trim()} sender={sender.trim()} tone={tone} />}
    </form>
  );
}

function KitResults(o: { link: string; business: string; first: string; service: string; sender: string; tone: Tone }) {
  const [png, setPng] = useState("");
  const [svg, setSvg] = useState("");
  useEffect(() => {
    const opts = { margin: 2, color: { dark: "#15130F", light: "#FFFFFF" }, errorCorrectionLevel: "M" as const };
    QRCode.toDataURL(o.link, { ...opts, width: 1024 }).then(setPng).catch(() => setPng(""));
    QRCode.toString(o.link, { ...opts, type: "svg" }).then(setSvg).catch(() => setSvg(""));
  }, [o.link]);
  const list = messages(o);
  const file = o.business.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "review";

  return (
    <Results title={`Your review kit for ${o.business}`} sub="Your direct review link, a QR code to print, and messages ready to send. Test the link once before you share it.">
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="rounded-[24px] bg-cream2 p-6">
          <p className="text-sm font-semibold">Direct review link</p>
          <p className="mt-2 rounded-xl bg-white px-3 py-2 font-mono text-xs break-all">{o.link}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton text={o.link}>Copy link</CopyButton>
            <a href={o.link} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
              Test it ↗
            </a>
          </div>
          <div className="mt-6 grid place-items-center rounded-2xl bg-white p-5">
            {png ? <img src={png} alt={`QR code linking to the Google review page for ${o.business}`} className="w-full max-w-[220px]" /> : <div className="aspect-square w-full max-w-[220px] animate-pulse rounded-xl bg-black/5" />}
            <p className="mt-3 text-center text-sm font-semibold">Scan to review us on Google</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <SmallButton
              primary
              onClick={() => {
                const a = document.createElement("a");
                a.href = png;
                a.download = `${file}-review-qr.png`;
                a.click();
              }}
            >
              Download PNG
            </SmallButton>
            {svg && (
              <SmallButton
                onClick={() => {
                  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${file}-review-qr.svg`;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
              >
                SVG for print
              </SmallButton>
            )}
          </div>
        </div>
        <div className="grid gap-4">
          {list.map((m) => (
            <div key={m.id} className="rounded-[20px] border border-black/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-bold">{m.name}</p>
                  <p className="text-xs text-muted">{m.note}</p>
                </div>
                <CopyButton text={m.text} />
              </div>
              <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap text-ink/85">{m.text}</p>
              {m.id === "sms" && <p className="mt-2 text-xs text-muted">{m.text.length} characters{m.text.length > 160 ? " · sent as 2 SMS parts" : ""}</p>}
            </div>
          ))}
          <p className="rounded-2xl bg-[#FFF1DC] px-4 py-3 text-sm text-warn">
            Ask every customer the same way. Google’s rules don’t allow offering anything in return for reviews, or only asking happy customers.
          </p>
        </div>
      </div>
    </Results>
  );
}
