"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SlotPicker, fmtDay, fmtTime, localZone, zoneName } from "@/components/booking/slot-picker";

type Info = { slots: number[]; minutes: number; title: string; description: string; host: string };

const input = "h-11 w-full rounded-xl border border-black/10 bg-white px-3.5 text-[15px] outline-none focus:border-accent";

export function BookingFlow() {
  const [info, setInfo] = useState<Info | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tz, setTz] = useState("UTC");
  const [now, setNow] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [f, setF] = useState({ name: "", email: "", website: "", phone: "", notes: "", company_fax: "" });

  const load = () =>
    fetch("/api/book")
      .then((r) => r.json())
      .then((d: Info & { error?: string }) => (d.error ? setErr(d.error) : setInfo(d)))
      .catch(() => setErr("We couldn’t load the calendar. Please refresh the page."));
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's zone is only known in the browser
    setTz(localZone());
    setNow(Date.now());
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pick) return;
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/book", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, start: pick, tz }) })
      .then((x) => x.json())
      .catch(() => ({ error: "Something went wrong. Please try again." }));
    setBusy(false);
    if (r.error) {
      setErr(r.error);
      if (/taken|available/.test(r.error)) {
        setPick(null);
        load();
      }
      return;
    }
    setDone(r.token ?? "");
  };

  if (done !== null && pick)
    return (
      <div className="rounded-[28px] border border-line bg-white p-8 text-center shadow-[0_30px_80px_-40px_rgba(21,19,15,.35)] sm:p-12">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-good/10 text-2xl text-good">✓</div>
        <h2 className="mt-5 font-display text-3xl font-bold">You’re booked in</h2>
        <p className="mt-3 text-lg">
          {fmtDay(pick, tz)}, {fmtTime(pick, tz)}
        </p>
        <p className="text-sm text-muted">{zoneName(tz, pick)}</p>
        <p className="mx-auto mt-5 max-w-[46ch] text-muted">
          We’ve emailed a calendar invite to <b className="text-ink">{f.email}</b>. Can’t see it? Check your spam folder.
        </p>
        {done && (
          <Link href={`/book/${done}`} className="mt-6 inline-flex h-11 items-center rounded-full border border-black/10 px-5 text-sm font-semibold hover:border-accent">
            Reschedule or cancel
          </Link>
        )}
      </div>
    );

  return (
    <div className="grid overflow-hidden rounded-[28px] border border-line bg-white shadow-[0_30px_80px_-40px_rgba(21,19,15,.35)] lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-cream2/60 p-7 lg:border-r lg:border-b-0">
        <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">{info?.host ?? "Visibloom"}</p>
        <h1 className="mt-3 font-display text-[28px] leading-tight font-bold">{info?.title ?? "Strategy call"}</h1>
        <ul className="mt-5 space-y-2.5 text-sm text-muted">
          <li className="flex items-center gap-2.5">
            <IconClock /> {info?.minutes ?? 30} minutes
          </li>
          <li className="flex items-center gap-2.5">
            <IconVideo /> Video call, link in your invite
          </li>
          <li className="flex items-center gap-2.5">
            <IconGlobe /> {now ? zoneName(tz, now) : "Your time zone"}
          </li>
        </ul>
        <p className="mt-5 text-[15px] leading-relaxed text-muted">{info?.description}</p>
        {pick && (
          <div className="mt-6 rounded-2xl bg-white p-4 text-sm">
            <p className="font-bold">{fmtDay(pick, tz)}</p>
            <p className="text-muted">{fmtTime(pick, tz)}</p>
          </div>
        )}
      </aside>

      <section className="p-6 sm:p-8">
        {err && <p className="mb-4 rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{err}</p>}
        {!info ? (
          !err && <div className="h-[360px] animate-pulse rounded-2xl bg-cream2" />
        ) : !pick ? (
          <>
            <h2 className="mb-5 font-display text-xl font-bold">Pick a day and time</h2>
            <SlotPicker slots={info.slots} tz={tz} value={pick} onPick={setPick} />
          </>
        ) : (
          <form onSubmit={submit} className="max-w-[520px]">
            <button type="button" onClick={() => setPick(null)} className="mb-4 text-sm font-semibold text-accent">
              ← Change time
            </button>
            <h2 className="mb-5 font-display text-xl font-bold">Your details</h2>
            <div className="grid gap-4">
              <Field label="Name">
                <input required autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} />
              </Field>
              <Field label="Email">
                <input required type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={input} />
              </Field>
              <Field label="Website" hint="optional">
                <input value={f.website} placeholder="yourbusiness.com" onChange={(e) => setF({ ...f, website: e.target.value })} className={input} />
              </Field>
              <Field label="Phone" hint="optional">
                <input type="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={input} />
              </Field>
              <Field label="What would you like to cover?" hint="optional">
                <textarea rows={3} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className={`${input} h-auto py-2.5`} />
              </Field>
              <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.company_fax} onChange={(e) => setF({ ...f, company_fax: e.target.value })} />
            </div>
            <button disabled={busy} className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-7 font-bold text-white transition hover:bg-accent2 disabled:opacity-60">
              {busy ? "Booking…" : "Confirm booking"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold">
      <span>
        {label} {hint && <span className="font-normal text-faint">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

const ic = { className: "size-4 shrink-0 text-accent", fill: "none", stroke: "currentColor", strokeWidth: 2, viewBox: "0 0 24 24", "aria-hidden": true } as const;
const IconClock = () => (
  <svg {...ic}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const IconVideo = () => (
  <svg {...ic}>
    <rect x="3" y="6" width="13" height="12" rx="2" />
    <path d="m16 10 5-3v10l-5-3z" />
  </svg>
);
const IconGlobe = () => (
  <svg {...ic}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);
