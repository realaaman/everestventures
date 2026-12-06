// When the team is at their desks. Mon–Fri, 9:00–17:00 in BLOOM_TZ.
// Set BLOOM_TZ on Vercel to the team's time zone (default: Central, Austin).
const TZ = process.env.BLOOM_TZ || "America/Chicago";
const WORK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export function teamOpen(now: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? -1);
  return WORK_DAYS.includes(weekday) && hour >= 9 && hour < 17;
}
