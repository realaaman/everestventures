// Time-zone math for the booking calendar, with Intl only (no date library).
// All stored times are UTC; "wall" times are a date + clock in some IANA zone.

export const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type Day = (typeof DAYS)[number];
export type Weekly = Partial<Record<Day, [string, string][]>>;

export type Settings = {
  timezone: string;
  slot_minutes: number;
  buffer_minutes: number;
  min_notice_hours: number;
  days_ahead: number;
  weekly: Weekly;
  meeting_url: string | null;
  host_name: string;
  notify_email: string | null;
  title: string;
  description: string;
};

export const DEFAULT_SETTINGS: Settings = {
  timezone: "America/New_York",
  slot_minutes: 30,
  buffer_minutes: 0,
  min_notice_hours: 12,
  days_ahead: 30,
  weekly: { mon: [["09:00", "17:00"]], tue: [["09:00", "17:00"]], wed: [["09:00", "17:00"]], thu: [["09:00", "17:00"]], fri: [["09:00", "17:00"]] },
  meeting_url: null,
  host_name: "The Visibloom team",
  notify_email: null,
  title: "Visibloom strategy call",
  description: "A 30-minute call to look at how your business shows up on Google and in AI answers, and what to fix first.",
};

export function validZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function parts(ms: number, tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    fmtCache.set(tz, f);
  }
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(new Date(ms))) if (p.type !== "literal") o[p.type] = Number(p.value);
  return { y: o.year, m: o.month, d: o.day, h: o.hour % 24, min: o.minute, s: o.second };
}

/** Offset of `tz` from UTC at instant `ms`, in ms (New York in winter: -5h). */
export function offsetAt(ms: number, tz: string) {
  const p = parts(ms, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ms / 1000) * 1000;
}

/** The UTC instant of wall time `date` ("2026-12-07") `time` ("09:30") in `tz`. */
export function wallToUtc(date: string, time: string, tz: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  let t = guess - offsetAt(guess, tz);
  const o2 = offsetAt(t, tz);
  if (guess - o2 !== t) t = guess - o2; // across a DST change
  return t;
}

/** "2026-12-07" for instant `ms` in `tz`. */
export function dateIn(ms: number, tz: string) {
  const p = parts(ms, tz);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

export const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
export const weekday = (date: string): Day => {
  const [y, m, d] = date.split("-").map(Number);
  return DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
};

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const validHHMM = (s: string) => HHMM.test(s) || s === "24:00";

/** Keep only well-formed, increasing ranges. */
export function cleanWeekly(raw: unknown): Weekly {
  const out: Weekly = {};
  if (!raw || typeof raw !== "object") return out;
  for (const day of DAYS) {
    const list = (raw as Record<string, unknown>)[day];
    if (!Array.isArray(list)) continue;
    const ok = list
      .filter((r): r is [string, string] => Array.isArray(r) && typeof r[0] === "string" && typeof r[1] === "string" && validHHMM(r[0]) && validHHMM(r[1]) && r[0] < r[1])
      .slice(0, 6)
      .map((r) => [r[0], r[1]] as [string, string]);
    if (ok.length) out[day] = ok;
  }
  return out;
}

type Busy = { start: number; end: number };

/** Every bookable start (UTC ms) from now until `days_ahead`, minus busy time. */
export function openSlots(s: Settings, busy: Busy[], now = Date.now()) {
  const len = s.slot_minutes * 60_000;
  const buf = s.buffer_minutes * 60_000;
  const earliest = now + s.min_notice_hours * 3_600_000;
  const out: number[] = [];
  const first = dateIn(now, s.timezone);
  for (let i = 0; i <= s.days_ahead; i++) {
    const date = addDays(first, i);
    for (const [from, to] of s.weekly[weekday(date)] ?? []) {
      const end = to === "24:00" ? wallToUtc(addDays(date, 1), "00:00", s.timezone) : wallToUtc(date, to, s.timezone);
      for (let t = wallToUtc(date, from, s.timezone); t + len <= end; t += len + buf) {
        if (t < earliest) continue;
        if (busy.some((b) => t < b.end + buf && t + len > b.start - buf)) continue;
        out.push(t);
      }
    }
  }
  return out;
}
