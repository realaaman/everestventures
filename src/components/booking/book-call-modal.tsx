"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fmtDay, localZone, zoneName } from "./slot-picker";
import "./book-call.css";

// "Book a strategy call" as a pop-up: four short questions, then a calendar.
// Any link to /book opens it (the /book page itself still works without
// JavaScript). Bookings go through the same API as /book, so they land in the
// admin Calendar tab and send the usual invite emails.

type Info = { slots: number[]; minutes: number; title: string; description: string; host: string };

const COUNTRIES: [string, string, string][] = [
  ["US", "🇺🇸", "+1"],
  ["CA", "🇨🇦", "+1"],
  ["GB", "🇬🇧", "+44"],
  ["AU", "🇦🇺", "+61"],
  ["NZ", "🇳🇿", "+64"],
  ["IE", "🇮🇪", "+353"],
  ["DE", "🇩🇪", "+49"],
  ["FR", "🇫🇷", "+33"],
  ["ES", "🇪🇸", "+34"],
  ["IT", "🇮🇹", "+39"],
  ["NL", "🇳🇱", "+31"],
  ["AE", "🇦🇪", "+971"],
  ["IN", "🇮🇳", "+91"],
  ["NP", "🇳🇵", "+977"],
  ["SG", "🇸🇬", "+65"],
  ["ZA", "🇿🇦", "+27"],
  ["MX", "🇲🇽", "+52"],
  ["BR", "🇧🇷", "+55"],
];
const TEAM = ["Just me", "2 to 10 people", "11 to 50 people", "More than 50 people"];
const REVENUE = ["Under $10k a month", "$10k to $30k a month", "$30k to $100k a month", "More than $100k a month"];
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const dayKey = (ms: number, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
const timeOf = (ms: number, tz: string, h24: boolean) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: !h24 }).format(ms).replace(" AM", "am").replace(" PM", "pm");

export function BookCallModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", email: "", website: "", cc: "US", phone: "", team: "", revenue: "", company_fax: "" });
  const [err, setErr] = useState("");
  const [info, setInfo] = useState<Info | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [tz, setTz] = useState("UTC");
  const [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const loaded = useRef(false);

  const load = useCallback(() => {
    setLoadErr("");
    fetch("/api/book")
      .then((r) => r.json())
      .then((d: Info & { error?: string }) => (d.error ? setLoadErr(d.error) : setInfo(d)))
      .catch(() => {
        loaded.current = false;
        setLoadErr("We couldn’t load the calendar. Please try again.");
      });
  }, []);

  // Any link to /book opens the pop-up instead (not on the /book pages themselves).
  useEffect(() => {
    if (location.pathname.startsWith("/book")) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== "/book") return;
      e.preventDefault();
      setTz(localZone());
      setOpen(true);
      if (!loaded.current) {
        loaded.current = true;
        load();
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    if (done !== null) {
      setStep(0);
      setPick(null);
      setDone(null);
    }
  };

  const next = () => {
    setErr("");
    if (step === 0) {
      if (f.name.trim().length < 2) return setErr("Please enter your name.");
      if (!EMAIL.test(f.email.trim())) return setErr("Please enter a valid email address.");
    }
    if (step === 1 && f.website.trim() && !/\.[a-z]{2,}/i.test(f.website)) return setErr("That doesn’t look like a website. Leave it empty if you don’t have one.");
    if (step === 2 && f.phone.replace(/\D/g, "").length < 6) return setErr("Please enter a phone number.");
    if (step === 3 && (!f.team || !f.revenue)) return setErr("Please pick one answer for each question.");
    setStep((s) => s + 1);
  };

  const book = async () => {
    if (!pick) return;
    setBusy(true);
    setErr("");
    const dial = COUNTRIES.find((c) => c[0] === f.cc)?.[2] ?? "";
    const r = await fetch("/api/book", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: f.name,
        email: f.email,
        website: f.website,
        phone: `${dial} ${f.phone}`.trim(),
        notes: `Team size: ${f.team}\nMonthly revenue: ${f.revenue}`,
        company_fax: f.company_fax,
        start: pick,
        tz,
      }),
    })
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

  if (!open) return null;
  return (
    <div className="bk-overlay" role="dialog" aria-modal="true" aria-label="Book a strategy call" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`bk-modal${step === 4 && done === null ? " bk-wide" : ""}`}>
        <button className="bk-x" onClick={close} aria-label="Close">
          ×
        </button>
        {done !== null && pick ? (
          <div className="bk-body bk-done">
            <div className="bk-tick">✓</div>
            <h2>You’re booked in</h2>
            <p className="bk-big">
              {fmtDay(pick, tz)}, {timeOf(pick, tz, false)}
            </p>
            <p className="bk-sub">{zoneName(tz, pick)}</p>
            <p className="bk-sub">
              We’ve emailed a calendar invite to <b>{f.email}</b>. Can’t see it? Check your spam folder.
            </p>
            {done && (
              <a className="bk-btn bk-ghost" href={`/book/${done}`}>
                Reschedule or cancel
              </a>
            )}
          </div>
        ) : step < 4 ? (
          <div className="bk-body">
            <div className="bk-head">
              <span className="bk-av" aria-hidden>
                V
              </span>
              <b>Book a strategy call</b>
            </div>
            <div className="bk-progress">
              {[0, 1, 2, 3].map((i) => (
                <i key={i} className={i <= step ? "on" : ""} />
              ))}
              <span>Step {step + 1} of 4</span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              {step === 0 && (
                <>
                  <h2>Let’s start with you</h2>
                  <p className="bk-sub">A few quick questions so we can prepare for your call. It takes under a minute.</p>
                  <label>
                    Full name
                    <input autoFocus autoComplete="name" placeholder="Jane Smith" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                  </label>
                  <label>
                    Work email
                    <input type="email" autoComplete="email" placeholder="jane@yourcompany.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
                  </label>
                  <input tabIndex={-1} autoComplete="off" aria-hidden className="bk-hp" value={f.company_fax} onChange={(e) => setF({ ...f, company_fax: e.target.value })} />
                </>
              )}
              {step === 1 && (
                <>
                  <h2>What’s your website?</h2>
                  <p className="bk-sub">We look at it before the call, so the time goes on your growth.</p>
                  <label>
                    Website <small>(optional)</small>
                    <input autoFocus placeholder="yourwebsite.com" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
                  </label>
                </>
              )}
              {step === 2 && (
                <>
                  <h2>What’s the best number to reach you?</h2>
                  <p className="bk-sub">Only for this call, in case the video link fails or we need to reach you.</p>
                  <label>
                    Phone number
                    <span className="bk-phone">
                      <select aria-label="Country code" value={f.cc} onChange={(e) => setF({ ...f, cc: e.target.value })}>
                        {COUNTRIES.map(([c, flag, dial]) => (
                          <option key={c} value={c}>
                            {flag} {dial}
                          </option>
                        ))}
                      </select>
                      <input autoFocus type="tel" autoComplete="tel-national" placeholder="555 123 4567" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
                    </span>
                  </label>
                </>
              )}
              {step === 3 && (
                <>
                  <h2>Tell us about your business</h2>
                  <p className="bk-sub">This helps us prepare the right plan for you. Then you pick a time.</p>
                  <p className="bk-q">How many people work in your company?</p>
                  <div className="bk-chips">
                    {TEAM.map((t) => (
                      <button type="button" key={t} aria-pressed={f.team === t} className={f.team === t ? "on" : ""} onClick={() => setF({ ...f, team: t })}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <p className="bk-q">What is your monthly revenue?</p>
                  <div className="bk-chips">
                    {REVENUE.map((t) => (
                      <button type="button" key={t} aria-pressed={f.revenue === t} className={f.revenue === t ? "on" : ""} onClick={() => setF({ ...f, revenue: t })}>
                        {t}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {err && <p className="bk-err">{err}</p>}
              <div className="bk-nav">
                {step > 0 && (
                  <button type="button" className="bk-btn bk-ghost" onClick={() => (setErr(""), setStep((s) => s - 1))}>
                    ‹ Back
                  </button>
                )}
                <button type="submit" className="bk-btn">
                  Next ›
                </button>
              </div>
            </form>
          </div>
        ) : (
          <Calendar info={info} loadErr={loadErr} tz={tz} setTz={setTz} pick={pick} setPick={setPick} busy={busy} err={err} onBook={book} onBack={() => setStep(3)} />
        )}
      </div>
    </div>
  );
}

const ZONES = ["America/Los_Angeles", "America/Denver", "America/Chicago", "America/New_York", "Europe/London", "Europe/Paris", "Asia/Dubai", "Asia/Kolkata", "Asia/Kathmandu", "Asia/Singapore", "Australia/Sydney"];

function Calendar(o: { info: Info | null; loadErr: string; tz: string; setTz: (t: string) => void; pick: number | null; setPick: (n: number | null) => void; busy: boolean; err: string; onBook: () => void; onBack: () => void }) {
  const { info, tz } = o;
  const [h24, setH24] = useState(false);
  const byDay = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const s of info?.slots ?? []) {
      const k = dayKey(s, tz);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [info, tz]);
  const days = [...byDay.keys()].sort();
  const [day, setDay] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const activeDay = day && byDay.has(day) ? day : (days[0] ?? null);
  const activeMonth = month ?? (activeDay ?? "2026-01-01").slice(0, 7);
  const [y, m] = activeMonth.split("-").map(Number);
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: count }, (_, i) => `${activeMonth}-${String(i + 1).padStart(2, "0")}`)];
  const shift = (n: number) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const minMonth = (days[0] ?? activeMonth).slice(0, 7);
  const maxMonth = (days.at(-1) ?? minMonth).slice(0, 7);
  const title = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(y, m - 1, 1));
  const times = activeDay ? (byDay.get(activeDay) ?? []) : [];
  const zones = ZONES.includes(tz) ? ZONES : [tz, ...ZONES];

  return (
    <div className="bk-cal">
      <aside className="bk-cal-info">
        <span className="bk-av bk-av-lg" aria-hidden>
          V
        </span>
        <p className="bk-host">{info?.host ?? "Visibloom"}</p>
        <h2>{info?.title ?? "Strategy call"}</h2>
        <p className="bk-sub">{info?.description ?? "A free call about your business. We show you where your growth is and agree a plan that fits."}</p>
        <p className="bk-meta">⏱ {info?.minutes ?? 30} min</p>
        <p className="bk-meta">🎥 Video call, link in your invite</p>
        <label className="bk-meta">
          🌐
          <select value={tz} onChange={(e) => o.setTz(e.target.value)} aria-label="Time zone">
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <button className="bk-link" onClick={o.onBack}>
          ‹ Back to your details
        </button>
      </aside>
      <section className="bk-cal-month">
        {!info ? (
          o.loadErr ? <p className="bk-err">{o.loadErr}</p> : <div className="bk-skel" />
        ) : !info.slots.length ? (
          <p className="bk-sub">There are no open times right now. Please check back soon or email us.</p>
        ) : (
          <>
            <div className="bk-month-h">
              <b>{title}</b>
              <span>
                <button aria-label="Previous month" disabled={activeMonth <= minMonth} onClick={() => shift(-1)}>
                  ‹
                </button>
                <button aria-label="Next month" disabled={activeMonth >= maxMonth} onClick={() => shift(1)}>
                  ›
                </button>
              </span>
            </div>
            <div className="bk-grid">
              {WEEK.map((w) => (
                <span key={w} className="bk-dow">
                  {w}
                </span>
              ))}
              {cells.map((c, i) =>
                c ? (
                  <button key={c} disabled={!byDay.has(c)} className={activeDay === c ? "sel" : byDay.has(c) ? "open" : ""} onClick={() => (setDay(c), o.setPick(null))}>
                    {Number(c.slice(8))}
                  </button>
                ) : (
                  <span key={`e${i}`} />
                ),
              )}
            </div>
          </>
        )}
      </section>
      <section className="bk-cal-times">
        <div className="bk-times-h">
          <b>{activeDay && times[0] ? new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", day: "numeric" }).format(times[0]) : "Pick a day"}</b>
          <span className="bk-seg">
            <button className={!h24 ? "on" : ""} onClick={() => setH24(false)}>
              12h
            </button>
            <button className={h24 ? "on" : ""} onClick={() => setH24(true)}>
              24h
            </button>
          </span>
        </div>
        <div className="bk-times">
          {times.map((t) =>
            o.pick === t ? (
              <div key={t} className="bk-confirm">
                <span>{timeOf(t, tz, h24)}</span>
                <button className="bk-btn" disabled={o.busy} onClick={o.onBook}>
                  {o.busy ? "Booking…" : "Confirm"}
                </button>
              </div>
            ) : (
              <button key={t} className="bk-time" onClick={() => o.setPick(t)}>
                <i />
                {timeOf(t, tz, h24)}
              </button>
            ),
          )}
        </div>
        {o.err && <p className="bk-err">{o.err}</p>}
        <p className="bk-zone">Times are in {zoneName(tz, times[0] ?? info?.slots[0] ?? 0)}.</p>
      </section>
    </div>
  );
}
