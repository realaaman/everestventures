"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fmtDay, fmtTime, localZone, zoneName } from "@/components/booking/slot-picker";
import { DAYS, type Day, type Settings } from "@/lib/booking/time";
import { card } from "./executive";

// The team's booking calendar: a week grid of calls and blocked time, call
// details you can edit, and the availability settings for /book.

type Booking = {
  id: string;
  name: string;
  email: string;
  website: string | null;
  phone: string | null;
  notes: string | null;
  starts_at: string;
  ends_at: string;
  status: "confirmed" | "cancelled";
  meet_url: string | null;
  internal_notes: string | null;
  guest_tz: string | null;
};
type Block = { id: string; starts_at: string; ends_at: string; label: string | null };
type Data = { bookings: Booking[]; blocks: Block[]; settings: Settings };

const post = (body: unknown) =>
  fetch("/api/admin/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then((r) => r.json() as Promise<{ error?: string }>)
    .catch(() => ({ error: "Network error." }));

const HOUR = 52; // px per hour in the grid
const startOfWeek = (d: Date) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
  return x;
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const toLocalInput = (ms: number) => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function CalendarView() {
  const [week, setWeek] = useState(() => startOfWeek(new Date()));
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<Booking | null>(null);
  const [tab, setTab] = useState<"week" | "availability">("week");
  const [blockForm, setBlockForm] = useState<{ start: string; end: string; label: string } | null>(null);
  const tz = useMemo(() => localZone(), []);

  const load = useCallback(() => {
    const from = week.getTime();
    const to = addDays(week, 7).getTime();
    fetch(`/api/admin/bookings?from=${new Date(from).toISOString()}&to=${new Date(to).toISOString()}`)
      .then((r) => r.json())
      .then((d: Data & { error?: string }) => {
        if (d.error) return setErr(d.error);
        setErr(null);
        setData(d);
        setOpen((o) => (o ? (d.bookings.find((b) => b.id === o.id) ?? null) : null));
      })
      .catch(() => setErr("Couldn’t load the calendar."));
  }, [week]);
  useEffect(load, [load]);

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const live = data?.bookings.filter((b) => b.status === "confirmed") ?? [];
  // Show 7am–8pm, widened to fit anything outside it.
  const hours = useMemo(() => {
    let lo = 7,
      hi = 20;
    for (const x of [...(data?.bookings ?? []), ...(data?.blocks ?? [])]) {
      const s = new Date(x.starts_at),
        e = new Date(x.ends_at);
      lo = Math.min(lo, s.getHours());
      hi = Math.max(hi, e.getHours() + (e.getMinutes() ? 1 : 0));
    }
    return [Math.max(0, lo), Math.min(24, hi)];
  }, [data]);
  const top = (iso: string) => {
    const d = new Date(iso);
    return (d.getHours() + d.getMinutes() / 60 - hours[0]) * HOUR;
  };
  const height = (a: string, b: string) => Math.max(18, ((Date.parse(b) - Date.parse(a)) / 3_600_000) * HOUR);
  const label = `${week.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${addDays(week, 6).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  return (
    <div className="grid gap-6">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
        <div className="flex items-center gap-2">
          <div className="flex rounded-full bg-cream2 p-1 text-sm font-semibold">
            {(["week", "availability"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`h-9 rounded-full px-4 ${tab === t ? "bg-white shadow-sm" : "text-muted"}`}>
                {t === "week" ? "Calendar" : "Availability"}
              </button>
            ))}
          </div>
          <a href="/book" target="_blank" rel="noopener" className="text-sm font-semibold text-accent hover:underline">
            Open booking page ↗
          </a>
        </div>
        {tab === "week" && (
          <div className="flex items-center gap-2">
            <button onClick={() => setWeek(addDays(week, -7))} className="grid size-9 place-items-center rounded-full border border-black/10 hover:border-accent" aria-label="Previous week">
              ‹
            </button>
            <button onClick={() => setWeek(startOfWeek(new Date()))} className="h-9 rounded-full border border-black/10 px-4 text-sm font-semibold hover:border-accent">
              Today
            </button>
            <button onClick={() => setWeek(addDays(week, 7))} className="grid size-9 place-items-center rounded-full border border-black/10 hover:border-accent" aria-label="Next week">
              ›
            </button>
            <span className="ml-2 text-sm font-semibold">{label}</span>
            <button onClick={() => setBlockForm({ start: toLocalInput(Date.now() + 3_600_000), end: toLocalInput(Date.now() + 7_200_000), label: "" })} className="ml-2 h-9 rounded-full bg-ink px-4 text-sm font-semibold text-white">
              Block time
            </button>
          </div>
        )}
      </div>

      {err && <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{err}</p>}

      {tab === "availability" ? (
        data ? <Availability settings={data.settings} onSaved={load} /> : !err && <div className={`${card} h-64 animate-pulse`} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className={`${card} overflow-x-auto p-0`}>
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-line">
                <span />
                {days.map((d) => (
                  <div key={d.toISOString()} className={`px-2 py-3 text-center ${sameDay(d, new Date()) ? "text-accent" : ""}`}>
                    <p className="text-[11px] font-bold tracking-wider text-faint uppercase">{d.toLocaleDateString("en-US", { weekday: "short" })}</p>
                    <p className="font-display text-xl font-bold">{d.getDate()}</p>
                  </div>
                ))}
              </div>
              <div className="relative grid grid-cols-[56px_repeat(7,minmax(0,1fr))]" style={{ height: (hours[1] - hours[0]) * HOUR }}>
                <div className="relative">
                  {Array.from({ length: hours[1] - hours[0] }, (_, i) => (
                    <span key={i} className="absolute right-2 -translate-y-1/2 text-[11px] text-faint" style={{ top: i * HOUR }}>
                      {i ? new Date(2000, 0, 1, hours[0] + i).toLocaleTimeString("en-US", { hour: "numeric" }) : ""}
                    </span>
                  ))}
                </div>
                {days.map((d) => (
                  <div key={d.toISOString()} className="relative border-l border-line" style={{ backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HOUR - 1}px, rgb(21 19 15 / .06) ${HOUR - 1}px ${HOUR}px)` }}>
                    {data?.blocks
                      .filter((k) => sameDay(new Date(k.starts_at), d) || (Date.parse(k.starts_at) < d.getTime() && Date.parse(k.ends_at) > d.getTime()))
                      .map((k) => {
                        const s = Math.max(Date.parse(k.starts_at), d.getTime());
                        const e = Math.min(Date.parse(k.ends_at), addDays(d, 1).getTime());
                        return (
                          <button
                            key={k.id}
                            title="Remove this block"
                            onClick={async () => {
                              if (!confirm(`Remove “${k.label || "Blocked"}”? People will be able to book this time again.`)) return;
                              const r = await post({ action: "unblock", id: k.id });
                              if (r.error) setErr(r.error);
                              load();
                            }}
                            className="absolute inset-x-1 overflow-hidden rounded-lg bg-[repeating-linear-gradient(135deg,rgb(21_19_15/.06)_0_6px,rgb(21_19_15/.1)_6px_12px)] px-2 py-1 text-left text-[11px] font-semibold text-muted"
                            style={{ top: top(new Date(s).toISOString()), height: height(new Date(s).toISOString(), new Date(e).toISOString()) }}
                          >
                            {k.label || "Blocked"}
                          </button>
                        );
                      })}
                    {data?.bookings
                      .filter((b) => sameDay(new Date(b.starts_at), d))
                      .map((b) => (
                        <button
                          key={b.id}
                          onClick={() => setOpen(b)}
                          className={`absolute inset-x-1 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs transition ${b.status === "cancelled" ? "border-faint bg-cream2 text-faint line-through" : "border-accent bg-accent/10 hover:bg-accent/20"} ${open?.id === b.id ? "ring-2 ring-accent" : ""}`}
                          style={{ top: top(b.starts_at), height: height(b.starts_at, b.ends_at) }}
                        >
                          <b className="block truncate">{b.name}</b>
                          <span className="text-[11px] text-muted">{fmtTime(Date.parse(b.starts_at), tz)}</span>
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            </div>
            <p className="border-t border-line px-4 py-2.5 text-xs text-faint">Times shown in {zoneName(tz, week.getTime())}. Click a striped block to remove it.</p>
          </div>

          <div className="grid content-start gap-6">
            {open ? (
              <Details key={open.id} b={open} tz={tz} onClose={() => setOpen(null)} onChanged={load} defaultLink={data?.settings.meeting_url ?? null} />
            ) : (
              <div className={`${card} p-5`}>
                <p className="font-display text-lg font-bold">This week</p>
                {!data ? (
                  <div className="mt-3 h-24 animate-pulse rounded-xl bg-cream2" />
                ) : live.length ? (
                  <ul className="mt-3 divide-y divide-line">
                    {live.map((b) => (
                      <li key={b.id}>
                        <button onClick={() => setOpen(b)} className="flex w-full items-center justify-between gap-3 py-3 text-left">
                          <span>
                            <b className="block text-sm">{b.name}</b>
                            <span className="text-xs text-muted">{fmtDay(Date.parse(b.starts_at), tz)}</span>
                          </span>
                          <span className="text-sm font-semibold text-accent">{fmtTime(Date.parse(b.starts_at), tz)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-muted">No calls booked this week.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {blockForm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" onClick={() => setBlockForm(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await post({ action: "block", start: new Date(blockForm.start).getTime(), end: new Date(blockForm.end).getTime(), label: blockForm.label });
              if (r.error) return setErr(r.error);
              setBlockForm(null);
              load();
            }}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <p className="font-display text-xl font-bold">Block time</p>
            <p className="mt-1 text-sm text-muted">Nobody can book a call in this time. Times in {zoneName(tz, week.getTime())}.</p>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1 text-sm font-semibold">
                From
                <input type="datetime-local" required value={blockForm.start} onChange={(e) => setBlockForm({ ...blockForm, start: e.target.value })} className={inp} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                To
                <input type="datetime-local" required value={blockForm.end} onChange={(e) => setBlockForm({ ...blockForm, end: e.target.value })} className={inp} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Label <span className="font-normal text-faint">(only you see it)</span>
                <input value={blockForm.label} maxLength={120} placeholder="Holiday, client meeting…" onChange={(e) => setBlockForm({ ...blockForm, label: e.target.value })} className={inp} />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setBlockForm(null)} className="h-10 rounded-full px-4 text-sm font-semibold">
                Cancel
              </button>
              <button className="h-10 rounded-full bg-accent px-5 text-sm font-bold text-white">Block time</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const inp = "h-10 w-full rounded-xl border border-black/10 bg-white px-3 text-sm font-normal outline-none focus:border-accent";

function Details({ b, tz, onClose, onChanged, defaultLink }: { b: Booking; tz: string; onClose: () => void; onChanged: () => void; defaultLink: string | null }) {
  const [meet, setMeet] = useState(b.meet_url ?? "");
  const [notes, setNotes] = useState(b.internal_notes ?? "");
  const [notify, setNotify] = useState(true);
  const [when, setWhen] = useState(toLocalInput(Date.parse(b.starts_at)));
  const [mins, setMins] = useState(String(Math.round((Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60_000)));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const cancelled = b.status === "cancelled";

  const run = async (key: string, body: Record<string, unknown>, ok: string) => {
    setBusy(key);
    const r = await post({ id: b.id, ...body });
    setBusy(null);
    setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: ok });
    if (!r.error) onChanged();
  };
  const start = Date.parse(b.starts_at);

  return (
    <div className={`${card} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-xl font-bold">{b.name}</p>
          <p className="text-sm text-muted">
            {fmtDay(start, tz)} · {fmtTime(start, tz)}–{fmtTime(Date.parse(b.ends_at), tz)}
          </p>
          {b.guest_tz && b.guest_tz !== tz && (
            <p className="text-xs text-faint">
              Their time: {fmtTime(start, b.guest_tz)} ({b.guest_tz.replace(/_/g, " ")})
            </p>
          )}
        </div>
        <button onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-full hover:bg-cream2">
          ✕
        </button>
      </div>
      {cancelled && <p className="mt-3 inline-block rounded-full bg-bad/10 px-3 py-1 text-xs font-bold text-bad">Cancelled</p>}
      <dl className="mt-4 grid gap-2 text-sm">
        <Row k="Email">
          <a href={`mailto:${b.email}`} className="text-accent hover:underline">
            {b.email}
          </a>
        </Row>
        {b.website && <Row k="Website">{b.website}</Row>}
        {b.phone && <Row k="Phone">{b.phone}</Row>}
        {b.notes && <Row k="Notes">{b.notes}</Row>}
      </dl>
      {msg && <p className={`mt-4 rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>{msg.text}</p>}

      {!cancelled && (
        <>
          <div className="mt-5 grid gap-2 border-t border-line pt-4">
            <label className="grid gap-1 text-sm font-semibold">
              Meeting link
              <input value={meet} placeholder={defaultLink ?? "https://meet.google.com/…"} onChange={(e) => setMeet(e.target.value)} className={inp} />
            </label>
            {!meet && defaultLink && <p className="text-xs text-faint">Empty uses your default link.</p>}
            <label className="grid gap-1 text-sm font-semibold">
              Private notes
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inp} h-auto py-2`} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="accent-[var(--color-accent)]" /> Email them the updated invite if the link changed
            </label>
            <button
              disabled={busy !== null}
              onClick={() => run("save", { action: "update", meet_url: meet, internal_notes: notes, notify: notify && meet !== (b.meet_url ?? "") }, "Saved.")}
              className="h-10 rounded-full bg-ink text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy === "save" ? "Saving…" : "Save"}
            </button>
          </div>

          <div className="mt-5 grid gap-2 border-t border-line pt-4">
            <p className="text-sm font-semibold">Reschedule</p>
            <div className="grid grid-cols-[1fr_90px] gap-2">
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={inp} />
              <select value={mins} onChange={(e) => setMins(e.target.value)} className={inp} aria-label="Length">
                {["15", "30", "45", "60", "90", "120"].concat([mins]).filter((v, i, a) => a.indexOf(v) === i).map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </div>
            <button
              disabled={busy !== null}
              onClick={() => run("move", { action: "move", start: new Date(when).getTime(), minutes: Number(mins) }, "Moved. They’ve been emailed the new time.")}
              className="h-10 rounded-full border border-black/10 text-sm font-semibold hover:border-accent disabled:opacity-60"
            >
              {busy === "move" ? "Moving…" : "Move call & email them"}
            </button>
            <p className="text-xs text-faint">You can move a call to any time, even outside your booking hours.</p>
          </div>

          <button
            disabled={busy !== null}
            onClick={() => confirm(`Cancel the call with ${b.name}? They’ll get a cancellation email.`) && run("cancel", { action: "cancel" }, "Cancelled. They’ve been emailed.")}
            className="mt-5 h-10 w-full rounded-full text-sm font-semibold text-bad hover:bg-bad/5 disabled:opacity-60"
          >
            {busy === "cancel" ? "Cancelling…" : "Cancel call"}
          </button>
        </>
      )}
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
      <dt className="text-faint">{k}</dt>
      <dd className="break-words whitespace-pre-wrap">{children}</dd>
    </div>
  );
}

const DAY_LABEL: Record<Day, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const ORDER: Day[] = [...DAYS.slice(1), "sun"];
const ZONES = (() => {
  try {
    return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
  } catch {
    return [];
  }
})();

function Availability({ settings, onSaved }: { settings: Settings; onSaved: () => void }) {
  const [s, setS] = useState<Settings>(settings);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((x) => ({ ...x, [k]: v }));
  const setDay = (d: Day, list: [string, string][]) => setS((x) => ({ ...x, weekly: { ...x.weekly, [d]: list } }));

  const save = async () => {
    setBusy(true);
    const r = await post({ action: "settings", settings: s });
    setBusy(false);
    setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: "Saved. Your booking page now uses these hours." });
    if (!r.error) onSaved();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className={`${card} p-6`}>
        <p className="font-display text-lg font-bold">Weekly hours</p>
        <p className="mt-1 text-sm text-muted">When people can book, in your time zone.</p>
        <label className="mt-4 grid max-w-sm gap-1 text-sm font-semibold">
          Time zone
          <select value={s.timezone} onChange={(e) => set("timezone", e.target.value)} className={inp}>
            {(ZONES.includes(s.timezone) ? ZONES : [s.timezone, ...ZONES]).map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-5 divide-y divide-line">
          {ORDER.map((d) => {
            const list = s.weekly[d] ?? [];
            return (
              <div key={d} className="flex flex-wrap items-start gap-3 py-3">
                <label className="flex w-32 items-center gap-2 pt-2 text-sm font-semibold">
                  <input type="checkbox" checked={list.length > 0} onChange={(e) => setDay(d, e.target.checked ? [["09:00", "17:00"]] : [])} className="accent-[var(--color-accent)]" />
                  {DAY_LABEL[d]}
                </label>
                {list.length ? (
                  <div className="grid gap-2">
                    {list.map(([a, z], i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input type="time" value={a} onChange={(e) => setDay(d, list.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))} className={`${inp} w-[120px]`} />
                        <span className="text-faint">–</span>
                        <input type="time" value={z} onChange={(e) => setDay(d, list.map((r, j) => (j === i ? [r[0], e.target.value] : r)))} className={`${inp} w-[120px]`} />
                        <button type="button" aria-label="Remove hours" onClick={() => setDay(d, list.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-full text-faint hover:bg-cream2">
                          ✕
                        </button>
                        {i === list.length - 1 && list.length < 6 && (
                          <button type="button" aria-label="Add hours" onClick={() => setDay(d, [...list, [z < "17:00" ? "17:00" : z, "18:00"]])} className="grid size-8 place-items-center rounded-full text-accent hover:bg-accent/10">
                            +
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="pt-2 text-sm text-faint">Unavailable</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className={`${card} grid content-start gap-4 p-6`}>
        <p className="font-display text-lg font-bold">Call settings</p>
        <div className="grid grid-cols-2 gap-3">
          <Num label="Call length (min)" v={s.slot_minutes} on={(v) => set("slot_minutes", v)} />
          <Num label="Gap between calls (min)" v={s.buffer_minutes} on={(v) => set("buffer_minutes", v)} />
          <Num label="Minimum notice (hours)" v={s.min_notice_hours} on={(v) => set("min_notice_hours", v)} />
          <Num label="Book up to (days ahead)" v={s.days_ahead} on={(v) => set("days_ahead", v)} />
        </div>
        <label className="grid gap-1 text-sm font-semibold">
          Default meeting link
          <input value={s.meeting_url ?? ""} placeholder="https://meet.google.com/abc-defg-hij" onChange={(e) => set("meeting_url", e.target.value || null)} className={inp} />
          <span className="text-xs font-normal text-faint">Used in every invite until you set a link on a call. Automatic Google Meet links are coming.</span>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Call title
          <input value={s.title} onChange={(e) => set("title", e.target.value)} className={inp} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Description
          <textarea rows={3} value={s.description} onChange={(e) => set("description", e.target.value)} className={`${inp} h-auto py-2`} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Host name
          <input value={s.host_name} onChange={(e) => set("host_name", e.target.value)} className={inp} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Send new-booking emails to
          <input type="email" value={s.notify_email ?? ""} placeholder="Admin emails if empty" onChange={(e) => set("notify_email", e.target.value || null)} className={inp} />
        </label>
        {msg && <p className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>{msg.text}</p>}
        <button disabled={busy} onClick={save} className="h-11 rounded-full bg-accent font-bold text-white hover:bg-accent2 disabled:opacity-60">
          {busy ? "Saving…" : "Save availability"}
        </button>
      </div>
    </div>
  );
}

function Num({ label, v, on }: { label: string; v: number; on: (n: number) => void }) {
  return (
    <label className="grid gap-1 text-sm font-semibold">
      {label}
      <input type="number" min={0} value={v} onChange={(e) => on(Number(e.target.value))} className={inp} />
    </label>
  );
}
