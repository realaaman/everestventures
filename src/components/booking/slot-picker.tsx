"use client";

import { useMemo, useState } from "react";

// Month calendar + time list, shown in the visitor's own time zone.

export const localZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

const dayKey = (ms: number, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
export const fmtTime = (ms: number, tz: string) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(ms);
export const fmtDay = (ms: number, tz: string) => new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric" }).format(ms);
export const zoneName = (tz: string, at: number) =>
  new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "long" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? tz;

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SlotPicker({ slots, tz, value, onPick }: { slots: number[]; tz: string; value: number | null; onPick: (ms: number) => void }) {
  const byDay = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const s of slots) {
      const k = dayKey(s, tz);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [slots, tz]);
  const days = [...byDay.keys()].sort();
  const [day, setDay] = useState<string | null>(value ? dayKey(value, tz) : (days[0] ?? null));
  const [month, setMonth] = useState(() => (day ?? dayKey(Date.now(), tz)).slice(0, 7));

  const [y, m] = month.split("-").map(Number);
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const minMonth = (days[0] ?? month).slice(0, 7);
  const maxMonth = (days.at(-1) ?? minMonth).slice(0, 7);
  const title = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(y, m - 1, 1));
  const times = day ? (byDay.get(day) ?? []) : [];

  if (!slots.length) return <p className="rounded-2xl bg-cream2 p-5 text-sm text-muted">There are no open times right now. Please check back soon or email us.</p>;

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_200px]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="font-display text-lg font-bold">{title}</p>
          <div className="flex gap-1">
            <button type="button" aria-label="Previous month" disabled={month <= minMonth} onClick={() => shift(-1)} className="grid size-9 place-items-center rounded-full hover:bg-cream2 disabled:opacity-30">
              ‹
            </button>
            <button type="button" aria-label="Next month" disabled={month >= maxMonth} onClick={() => shift(1)} className="grid size-9 place-items-center rounded-full hover:bg-cream2 disabled:opacity-30">
              ›
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEK.map((w) => (
            <span key={w} className="pb-1 text-[11px] font-bold tracking-wider text-faint uppercase">
              {w}
            </span>
          ))}
          {cells.map((c, i) =>
            c ? (
              <button
                key={c}
                type="button"
                disabled={!byDay.has(c)}
                onClick={() => setDay(c)}
                aria-pressed={day === c}
                className={`aspect-square rounded-full text-sm font-semibold transition ${day === c ? "bg-accent text-white" : byDay.has(c) ? "bg-accent/10 text-accent hover:bg-accent/20" : "text-faint/60"}`}
              >
                {Number(c.slice(8))}
              </button>
            ) : (
              <span key={`e${i}`} />
            ),
          )}
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm font-semibold">{day ? fmtDay(byDay.get(day)![0], tz) : "Pick a day"}</p>
        <div className="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1">
          {times.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onPick(t)}
              className={`h-11 shrink-0 rounded-xl border text-sm font-bold transition ${value === t ? "border-accent bg-accent text-white" : "border-accent/40 text-accent hover:border-accent hover:bg-accent/5"}`}
            >
              {fmtTime(t, tz)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
