"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { Reveal } from "@/components/app/motion";
import { ENGINE_SHORT, type EngineId } from "@/lib/scan/types";
import { deleteClient } from "./actions";
import type { Client, DashScan } from "./types";

// Agency-style overview across every client (location) in the org, built only
// from real scans and fixes. Nothing here is invented: empty data shows as empty.

const DAY = 86_400_000;
export const RANGES = [
  { id: "7", label: "Last 7 days", days: 7 },
  { id: "30", label: "Last 30 days", days: 30 },
  { id: "90", label: "Last 90 days", days: 90 },
  { id: "365", label: "Last 12 months", days: 365 },
] as const;
export type RangeId = (typeof RANGES)[number]["id"];

export const card = "rounded-[22px] border border-white/80 bg-white/85 shadow-[0_24px_50px_-36px_rgba(21,19,15,.45)] backdrop-blur";

const doneScans = (c: Client) => c.scans.filter((s) => s.status === "done" && s.score !== null && !s.is_sample);
const latestDone = (c: Client) => doneScans(c)[0];
const prevDone = (c: Client) => doneScans(c)[1];
const when = (s: DashScan) => Date.parse(s.finished_at ?? s.created_at);

/* ------------------------------------------------------------- overview */

export function ExecutiveOverview({ clients, members, range }: { clients: Client[]; members: number; range: RangeId }) {
  const days = RANGES.find((r) => r.id === range)!.days;
  const [now] = useState(Date.now);
  const from = now - days * DAY;
  const prevFrom = from - days * DAY;

  const allScans = clients.flatMap((c) => c.scans.map((s) => ({ ...s, client: c })));
  const reports = allScans.filter((s) => s.status === "done");
  const inRange = (t: number) => t >= from;
  const inPrev = (t: number) => t >= prevFrom && t < from;
  const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : a ? 100 : 0);

  const openFixes = clients.flatMap((c) => c.fixes).filter((f) => f.status === "todo" || f.status === "in_progress");
  const doneInRange = clients.flatMap((c) => c.fixes).filter((f) => (f.status === "done" || f.status === "verified") && f.done_at && inRange(Date.parse(f.done_at))).length;

  // Daily cumulative series for the sparklines.
  const series = (times: number[]) => {
    const n = 14;
    const step = (days * DAY) / n;
    return Array.from({ length: n + 1 }, (_, i) => times.filter((t) => t <= from + i * step).length);
  };

  const kpis = [
    {
      icon: <IconStack />,
      label: clients.length === 1 ? "Business" : "Total clients",
      value: clients.length,
      delta: clients.filter((c) => inRange(Date.parse(c.createdAt))).length,
      deltaText: "added",
      series: series(clients.map((c) => Date.parse(c.createdAt))),
    },
    {
      icon: <IconBolt />,
      label: "Reports generated",
      value: reports.length,
      deltaPct: pct(reports.filter((s) => inRange(when(s))).length, reports.filter((s) => inPrev(when(s))).length),
      series: series(reports.map(when)),
    },
    {
      icon: <IconTasks />,
      label: "Open tasks",
      value: openFixes.length,
      delta: doneInRange,
      deltaText: "completed",
      series: series(clients.flatMap((c) => c.fixes).map((f) => Date.parse(f.created_at))),
    },
    { icon: <IconPeople />, label: "Team members", value: members, series: [members, members] },
  ];

  // Average latest score across clients, and its change from each client's previous scan.
  const scored = clients.filter((c) => latestDone(c));
  const avg = scored.length ? Math.round(scored.reduce((s, c) => s + (latestDone(c)!.score ?? 0), 0) / scored.length) : null;
  const withPrev = scored.filter((c) => prevDone(c));
  const avgDelta = withPrev.length ? Math.round(withPrev.reduce((s, c) => s + ((latestDone(c)!.score ?? 0) - (prevDone(c)!.score ?? 0)), 0) / withPrev.length) : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <KpiTile key={k.label} i={i} {...k} periodLabel={RANGES.find((r) => r.id === range)!.label.toLowerCase()} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)]">
        <GaugeCard score={avg} delta={avgDelta} clients={scored.length} />
        <TrendCard clients={clients} from={from} days={days} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)]">
        <PlatformPerformance clients={clients} />
        <RecentReports clients={clients} limit={5} />
      </div>
    </>
  );
}

function KpiTile({
  icon,
  label,
  value,
  delta,
  deltaText,
  deltaPct,
  series,
  periodLabel,
  i,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  delta?: number;
  deltaText?: string;
  deltaPct?: number;
  series: number[];
  periodLabel: string;
  i: number;
}) {
  const max = Math.max(1, ...series);
  const min = Math.min(...series);
  const pts = series.map((v, j) => [(j / (series.length - 1)) * 120, 44 - ((v - min) / Math.max(1, max - min)) * 34]);
  const line = pts.map(([x, y], j) => `${j ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <Reveal delay={i * 80} className={`${card} relative overflow-hidden p-5`}>
      <svg viewBox="0 0 120 48" preserveAspectRatio="none" className="absolute right-0 bottom-0 h-16 w-1/2 opacity-90" aria-hidden>
        <defs>
          <linearGradient id={`kpi${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FF9A57" stopOpacity=".45" />
            <stop offset="1" stopColor="#FF9A57" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L120,48 L0,48 Z`} fill={`url(#kpi${i})`} />
        <path d={line} fill="none" stroke="#FFB27D" strokeWidth="1.6" pathLength={1} className="vb-draw" />
      </svg>
      <div className="relative">
        <p className="flex items-center gap-3 text-[15px] font-medium text-ink/80">
          <span className="text-accent">{icon}</span>
          {label}
        </p>
        <p className="mt-2 font-display text-[34px] leading-none font-bold tabular-nums">
          <CountUp value={value} />
        </p>
        <p className="mt-3 text-xs text-muted">
          {deltaPct !== undefined ? (
            <>
              <b className={deltaPct >= 0 ? "text-good" : "text-bad"}>
                {deltaPct >= 0 ? "↑" : "↓"} {deltaPct >= 0 ? "+" : ""}
                {deltaPct}%
              </b>{" "}
              vs previous period
            </>
          ) : delta !== undefined ? (
            <>
              <b className={delta > 0 ? "text-good" : "text-muted"}>
                {delta > 0 ? "↑ +" : ""}
                {delta}
              </b>{" "}
              {deltaText} in the {periodLabel}
            </>
          ) : (
            <span>&nbsp;</span>
          )}
        </p>
      </div>
    </Reveal>
  );
}

function CountUp({ value }: { value: number }) {
  // CSS-free count-up: renders the final number; the tile's pop-in carries the motion.
  return <>{value.toLocaleString("en-US")}</>;
}

function GaugeCard({ score, delta, clients }: { score: number | null; delta: number | null; clients: number }) {
  const s = score ?? 0;
  const r = 78;
  const len = Math.PI * r;
  const label = score === null ? null : s >= 70 ? { t: "Strong visibility", c: "bg-good/10 text-good", d: "bg-good" } : s >= 40 ? { t: "Needs improvement", c: "bg-accent/10 text-accent", d: "bg-accent" } : { t: "Mostly invisible", c: "bg-bad/10 text-bad", d: "bg-bad" };
  return (
    <Reveal className={`${card} p-6 sm:p-7`}>
      <h2 className="font-display text-[22px] font-bold">AI visibility performance</h2>
      <div className="mt-4 flex flex-wrap items-center gap-6">
        <div className="relative mx-auto w-[230px]">
          <svg viewBox="0 0 200 118" className="w-full" role="img" aria-label={score === null ? "No score yet" : `Average AI visibility ${score} out of 100`}>
            <defs>
              <linearGradient id="gauge" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#FF8A3D" />
                <stop offset="1" stopColor="#F2641E" />
              </linearGradient>
            </defs>
            <path d="M22 100 A78 78 0 0 1 178 100" fill="none" stroke="#F1E7DD" strokeWidth="18" strokeLinecap="round" />
            <path d="M22 100 A78 78 0 0 1 178 100" fill="none" stroke="url(#gauge)" strokeWidth="18" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len - (len * s) / 100} className="transition-[stroke-dashoffset] duration-[1400ms] ease-out" />
          </svg>
          <div className="absolute inset-x-0 top-[38%] text-center">
            <p className="font-display text-[46px] leading-none font-bold">{score ?? "—"}</p>
            <p className="text-muted">/100</p>
          </div>
          {delta !== null && (
            <p className={`mx-auto -mt-2 w-fit rounded-full px-3 py-1 text-sm font-semibold ${delta >= 0 ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>
              {delta >= 0 ? "↑ +" : "↓ "}
              {delta} pts
            </p>
          )}
        </div>
        <div className="min-w-[200px] flex-1 border-line sm:border-l sm:pl-6">
          {label ? (
            <>
              <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${label.c}`}>
                <span className={`size-2 rounded-full ${label.d}`} />
                {label.t}
              </span>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {clients > 1 ? `Average across your ${clients} clients' latest scans.` : "From your latest scan."}{" "}
                {delta === null ? "Re-scan to see how it moves." : delta > 0 ? "Visibility is growing since the previous scans." : delta < 0 ? "Visibility dipped since the previous scans; check the fix list." : "Holding steady since the previous scans."}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">Run your first scan to see your AI visibility here.</p>
          )}
        </div>
      </div>
    </Reveal>
  );
}

function TrendCard({ clients, from, days }: { clients: Client[]; from: number; days: number }) {
  const [mode, setMode] = useState<"score" | "mentions">("score");
  // One point per scan day: the average across scans finished that day.
  const pts = useMemo(() => {
    const byDay = new Map<string, { score: number[]; m: number[] }>();
    for (const c of clients)
      for (const s of c.scans) {
        if (s.status !== "done" || s.score === null || s.is_sample) continue;
        const t = when(s);
        if (t < from) continue;
        const k = new Date(t).toISOString().slice(0, 10);
        const e = byDay.get(k) ?? { score: [], m: [] };
        e.score.push(s.score);
        if (s.answered) e.m.push(Math.round(((s.named ?? 0) / s.answered) * 100));
        byDay.set(k, e);
      }
    return [...byDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, e]) => ({ d, v: Math.round((mode === "score" ? e.score : e.m).reduce((a, b) => a + b, 0) / Math.max(1, (mode === "score" ? e.score : e.m).length)) }));
  }, [clients, from, mode]);

  const W = 560, H = 210, L = 36, R = 18, T = 18, B = 30;
  const x = (t: number) => L + ((t - from) / (days * DAY)) * (W - L - R);
  const y = (v: number) => T + ((100 - v) * (H - T - B)) / 100;
  const xy = pts.map((p) => [x(Date.parse(p.d)), y(p.v)] as const);
  const line = xy.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  const ticks = Array.from({ length: 6 }, (_, i) => from + (i * days * DAY) / 5);
  return (
    <Reveal delay={80} className={`${card} p-6 sm:p-7`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[22px] font-bold">Visibility trend</h2>
        <div className="flex rounded-full bg-cream2 p-1 text-sm">
          {(["score", "mentions"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 font-semibold capitalize transition ${mode === m ? "bg-accent/15 text-accent" : "text-muted hover:text-ink"}`}>
              {m}
            </button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`Visibility ${mode} over time`}>
        <defs>
          <linearGradient id="trend-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2641E" stopOpacity=".2" />
            <stop offset="1" stopColor="#F2641E" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 20, 40, 60, 80, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#F0E8DE" />
            <text x={L - 10} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6C695F">
              {v}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - 8} textAnchor="middle" fontSize="11" fill="#6C695F">
            {new Date(t).toLocaleDateString("en-US", days > 120 ? { month: "short" } : { month: "short", day: "numeric" })}
          </text>
        ))}
        {xy.length > 1 && <path key={mode} d={`${line} L${xy[xy.length - 1][0]},${H - B} L${xy[0][0]},${H - B} Z`} fill="url(#trend-a)" className="vb-fade" />}
        {xy.length > 1 && <path key={`l${mode}`} d={line} fill="none" stroke="#F2641E" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="vb-draw" />}
        {xy.map(([a, b], i) => (
          <circle key={`${mode}${i}`} cx={a} cy={b} r={i === xy.length - 1 ? 6 : 3} fill={i === xy.length - 1 ? "#F2641E" : "#fff"} stroke="#F2641E" strokeWidth="2" />
        ))}
        {last && (
          <g>
            <rect x={Math.min(W - R - 44, xy[xy.length - 1][0] - 22)} y={xy[xy.length - 1][1] - 38} width="44" height="26" rx="10" fill="#FDEBDD" />
            <text x={Math.min(W - R - 22, xy[xy.length - 1][0])} y={xy[xy.length - 1][1] - 20} textAnchor="middle" fontSize="13" fontWeight="700" fill="#15130F">
              {last.v}
              {mode === "mentions" ? "%" : ""}
            </text>
          </g>
        )}
        {pts.length === 0 && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="14" fill="#6C695F">
            No finished scans in this period yet
          </text>
        )}
      </svg>
    </Reveal>
  );
}

function PlatformPerformance({ clients }: { clients: Client[] }) {
  const rows = useMemo(() => {
    const acc = new Map<EngineId, { now: number[]; delta: number[] }>();
    for (const c of clients) {
      const a = latestDone(c);
      const b = prevDone(c);
      for (const [e, v] of Object.entries(a?.engine_scores ?? {}) as [EngineId, number][]) {
        const r = acc.get(e) ?? { now: [], delta: [] };
        r.now.push(v);
        const pv = b?.engine_scores?.[e];
        if (typeof pv === "number") r.delta.push(v - pv);
        acc.set(e, r);
      }
    }
    return [...acc.entries()]
      .map(([e, r]) => ({ e, v: Math.round(r.now.reduce((x, y) => x + y, 0) / r.now.length), d: r.delta.length ? Math.round(r.delta.reduce((x, y) => x + y, 0) / r.delta.length) : null }))
      .sort((a, b) => b.v - a.v);
  }, [clients]);
  return (
    <Reveal className={`${card} p-6 sm:p-7`}>
      <h2 className="font-display text-[22px] font-bold">Platform performance</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Per-AI scores appear after your first real scan.</p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {rows.map((r, i) => (
            <li key={r.e} className="grid grid-cols-[22px_78px_minmax(0,1fr)_38px_52px] items-center gap-2 text-sm sm:grid-cols-[28px_minmax(84px,120px)_minmax(0,1fr)_48px_64px] sm:gap-3 sm:text-[15px]">
              <EngineLogo engine={r.e} className="size-6" />
              <span className="truncate font-semibold">{ENGINE_SHORT[r.e]}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-[#F1E7DD]">
                <span className="bar-grow in block h-full rounded-full bg-gradient-to-r from-[#FF9A57] to-accent" style={{ width: `${Math.max(3, r.v)}%`, ["--d" as string]: `${150 + i * 90}ms` }} />
              </span>
              <b className="text-right tabular-nums">{r.v}%</b>
              <span className={`text-right text-xs font-semibold whitespace-nowrap tabular-nums sm:text-sm ${r.d === null ? "text-faint" : r.d >= 0 ? "text-good" : "text-bad"}`}>
                {r.d === null ? "new" : `${r.d >= 0 ? "↑ +" : "↓ "}${r.d}%`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  );
}

/* ------------------------------------------------------------- reports */

export function RecentReports({ clients, limit, title = "Recent reports" }: { clients: Client[]; limit?: number; title?: string }) {
  const rows = clients
    .flatMap((c) => c.scans.map((s, i) => ({ s, c, prev: c.scans.slice(i + 1).find((p) => p.status === "done" && p.score !== null && !p.is_sample) })))
    .sort((a, b) => b.s.created_at.localeCompare(a.s.created_at))
    .slice(0, limit ?? 1000);
  const [menu, setMenu] = useState<string | null>(null);
  return (
    <Reveal delay={80} className={`${card} p-6 sm:p-7`}>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[22px] font-bold">{title}</h2>
        {limit && (
          <Link href="/dashboard?view=reports" className="text-sm font-semibold text-accent hover:underline">
            View all →
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No reports yet.</p>
      ) : (
        <div className="-mx-2 mt-3 overflow-x-auto px-2">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-left text-[11px] font-bold tracking-wider text-muted uppercase">
                <th className="py-2 font-bold">Client</th>
                <th className="py-2 text-center font-bold">Score</th>
                <th className="py-2 font-bold">Change</th>
                <th className="py-2 font-bold">Status</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ s, c, prev }) => {
                const ch = s.status === "done" && s.score !== null && prev?.score != null ? s.score - prev.score : null;
                const tone = s.score === null ? "bg-cream2 text-muted" : s.score >= 70 ? "bg-good/10 text-good" : s.score >= 40 ? "bg-[#FFF1C9] text-[#8A6100]" : "bg-bad/10 text-bad";
                return (
                  <tr key={s.id} className="border-t border-line/70">
                    <td className="py-3">
                      <Link href={`/scan/${s.share_token}`} className="flex items-center gap-3 font-semibold hover:text-accent">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cream2 text-muted">
                          <ClientIcon category={c.category} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate">{c.name}</span>
                          <span className="block text-xs font-normal text-faint">{new Date(s.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="text-center">
                      <span className={`inline-block min-w-11 rounded-lg px-2 py-1 font-display font-bold ${tone}`}>{s.score ?? "—"}</span>
                    </td>
                    <td className={ch === null ? "text-faint" : ch >= 0 ? "font-semibold text-good" : "font-semibold text-bad"}>{ch === null ? "—" : `${ch >= 0 ? "↑ +" : "↓ "}${ch} pts`}</td>
                    <td>
                      <StatusPill status={s.status} sample={s.is_sample} />
                    </td>
                    <td className="relative">
                      <button onClick={() => setMenu(menu === s.id ? null : s.id)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-cream2" aria-label="More">
                        •••
                      </button>
                      {menu === s.id && (
                        <div className="pop absolute top-9 right-0 z-10 w-44 overflow-hidden rounded-xl border border-line bg-white p-1 text-sm shadow-xl">
                          <Link href={`/scan/${s.share_token}`} className="block rounded-lg px-3 py-2 hover:bg-cream2">
                            Open report
                          </Link>
                          <Link href={`/dashboard?view=visibility&loc=${c.id}`} className="block rounded-lg px-3 py-2 hover:bg-cream2">
                            Client details
                          </Link>
                          <Link href={`/dashboard?view=recommendations&loc=${c.id}`} className="block rounded-lg px-3 py-2 hover:bg-cream2">
                            Fix list
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Reveal>
  );
}

function StatusPill({ status, sample }: { status: string; sample: boolean }) {
  const m: Record<string, [string, string]> = {
    done: ["Completed", "bg-good/10 text-good"],
    running: ["Running", "bg-accent/10 text-accent"],
    queued: ["Queued", "bg-accent/10 text-accent"],
    failed: ["Failed", "bg-bad/10 text-bad"],
  };
  const [t, c] = m[status] ?? [status, "bg-cream2 text-muted"];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>
      {(status === "running" || status === "queued") && <span className="size-1.5 rounded-full bg-accent pulse-ring" />}
      {t}
      {sample ? " · demo" : ""}
    </span>
  );
}

/* ------------------------------------------------------------- clients */

export function ClientsView({ clients, canDelete = false }: { clients: Client[]; canDelete?: boolean }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  const remove = async (c: Client) => {
    if (
      !confirm(
        `Delete “${c.name}”?\n\nThis permanently removes its scans, reports, tasks and website. It can’t be undone.`,
      )
    )
      return;
    setDeleting(c.id);
    const r = await deleteClient(c.id);
    setDeleting(null);
    if (r.ok) router.refresh();
    else alert(r.error ?? "Couldn’t delete it.");
  };
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {clients.map((c, i) => {
        const a = latestDone(c);
        const b = prevDone(c);
        const ch = a && b ? (a.score ?? 0) - (b.score ?? 0) : null;
        const open = c.fixes.filter((f) => f.status === "todo" || f.status === "in_progress").length;
        const s = a?.score ?? null;
        const C = 2 * Math.PI * 22;
        return (
          <Reveal key={c.id} delay={(i % 6) * 60} className={`${card} group p-5 transition hover:-translate-y-0.5 hover:shadow-xl`}>
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-black text-white">
                <ClientIcon category={c.category} />
              </span>
              <div className="min-w-0 flex-1">
                <b className="block truncate font-display text-lg">{c.name}</b>
                <span className="block truncate text-sm text-muted">{[c.category, c.city].filter(Boolean).join(" · ") || "—"}</span>
              </div>
              <div className="relative size-14 shrink-0">
                <svg viewBox="0 0 52 52" className="size-full -rotate-90" aria-hidden>
                  <circle cx="26" cy="26" r="22" fill="none" stroke="#F1E7DD" strokeWidth="5" />
                  <circle cx="26" cy="26" r="22" fill="none" stroke={s === null ? "#F1E7DD" : s >= 70 ? "#2E9E6B" : s >= 40 ? "#F2641E" : "#C0392B"} strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - (C * (s ?? 0)) / 100} />
                </svg>
                <span className="absolute inset-0 grid place-items-center font-display text-base font-bold">{s ?? "—"}</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-cream2 py-2">
                <b className={`block font-display text-base ${ch === null ? "" : ch >= 0 ? "text-good" : "text-bad"}`}>{ch === null ? "—" : `${ch >= 0 ? "+" : ""}${ch}`}</b>
                <span className="text-muted">change</span>
              </div>
              <div className="rounded-xl bg-cream2 py-2">
                <b className="block font-display text-base">{open}</b>
                <span className="text-muted">open tasks</span>
              </div>
              <div className="rounded-xl bg-cream2 py-2">
                <b className="block font-display text-base">{doneScans(c).length}</b>
                <span className="text-muted">reports</span>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Link href={`/dashboard?view=visibility&loc=${c.id}`} className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-black text-sm font-semibold text-white hover:bg-accent">
                Open
              </Link>
              {c.scans[0] && (
                <Link href={`/scan/${c.scans[0].share_token}`} className="inline-flex h-9 flex-1 items-center justify-center rounded-full border border-line bg-white text-sm font-semibold hover:border-accent/50">
                  Latest report
                </Link>
              )}
              {canDelete && (
                <button
                  onClick={() => remove(c)}
                  disabled={deleting === c.id}
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-white text-muted hover:border-bad/40 hover:text-bad disabled:opacity-50"
                  aria-label={`Delete ${c.name}`}
                  title="Delete client"
                >
                  <svg viewBox="0 0 24 24" className={`size-4 ${deleting === c.id ? "animate-pulse" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                  </svg>
                </button>
              )}
            </div>
          </Reveal>
        );
      })}
      <Link href="/scan" className={`${card} grid min-h-[200px] place-items-center border-2 border-dashed border-accent/30 bg-white/50 text-center hover:border-accent`}>
        <span>
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-accent/10 text-2xl text-accent">+</span>
          <b className="mt-3 block">Add a client</b>
          <span className="text-sm text-muted">Scan a business to add it</span>
        </span>
      </Link>
    </div>
  );
}

/* --------------------------------------------------------- competitors */

export function CompetitorsView({ clients }: { clients: Client[] }) {
  const rows = useMemo(() => {
    const m = new Map<string, { name: string; mentions: number; answered: number; clients: Set<string> }>();
    for (const c of clients) {
      const a = latestDone(c);
      for (const x of a?.competitors ?? []) {
        const k = x.name.toLowerCase();
        const r = m.get(k) ?? { name: x.name, mentions: 0, answered: 0, clients: new Set<string>() };
        r.mentions += x.mentions;
        r.answered += a?.answered ?? 0;
        r.clients.add(c.name);
        m.set(k, r);
      }
    }
    return [...m.values()].sort((a, b) => b.mentions - a.mentions).slice(0, 25);
  }, [clients]);
  const max = Math.max(1, ...rows.map((r) => r.mentions));
  return (
    <Reveal className={`${card} p-6 sm:p-7`}>
      <h2 className="font-display text-[22px] font-bold">Who AI recommends instead</h2>
      <p className="mt-1 text-sm text-muted">Businesses AI named in your latest scans, most mentioned first.</p>
      {rows.length === 0 ? (
        <p className="mt-5 text-sm text-muted">No competitors yet. They appear after a real scan.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((r, i) => (
            <li key={r.name} className="grid grid-cols-[28px_minmax(0,1fr)_minmax(80px,1.2fr)_70px] items-center gap-3 text-sm">
              <span className="font-display font-bold text-faint">{i + 1}</span>
              <span className="min-w-0">
                <b className="block truncate">{r.name}</b>
                <span className="block truncate text-xs text-muted">vs {[...r.clients].join(", ")}</span>
              </span>
              <span className="h-2.5 overflow-hidden rounded-full bg-[#F1E7DD]">
                <span className="bar-grow in block h-full rounded-full bg-gradient-to-r from-ink/60 to-ink" style={{ width: `${(r.mentions / max) * 100}%`, ["--d" as string]: `${100 + i * 40}ms` }} />
              </span>
              <span className="text-right font-semibold tabular-nums">{r.mentions} named</span>
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  );
}

/* --------------------------------------------------------------- tasks */

export function TasksView({ clients }: { clients: Client[] }) {
  const rows = clients
    .flatMap((c) => c.fixes.map((f) => ({ f, c })))
    .filter(({ f }) => f.status === "todo" || f.status === "in_progress")
    .sort((a, b) => (b.f.impact ?? 0) - (a.f.impact ?? 0));
  return (
    <Reveal className={`${card} p-6 sm:p-7`}>
      <h2 className="font-display text-[22px] font-bold">Open tasks</h2>
      <p className="mt-1 text-sm text-muted">Every open fix across your clients, highest impact first.</p>
      {rows.length === 0 ? (
        <p className="mt-5 text-sm text-muted">Nothing open. 🎉</p>
      ) : (
        <ul className="mt-4 divide-y divide-line/70">
          {rows.map(({ f, c }) => (
            <li key={f.id}>
              <Link href={`/dashboard?view=recommendations&loc=${c.id}`} className="flex items-center gap-4 py-3 hover:text-accent">
                <span className={`size-2.5 shrink-0 rounded-full ${f.status === "in_progress" ? "bg-accent" : "bg-line"}`} />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[15px]">{f.title}</b>
                  <span className="text-xs text-muted">
                    {c.name}
                    {f.status === "in_progress" ? " · in progress" : ""}
                    {f.effort === "low" ? " · quick win" : ""}
                  </span>
                </span>
                <span className="font-display font-bold">{f.impact ?? "—"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  );
}

/* --------------------------------------------------------------- icons */

export function ClientIcon({ category }: { category: string | null }) {
  const c = (category ?? "").toLowerCase();
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (/dent|orthodon/.test(c))
    return (
      <svg viewBox="0 0 24 24" className="size-5" {...p} aria-hidden>
        <path d="M7.5 3.5c-2.6 0-4 2-4 4.6 0 2.4 1.2 3.6 1.7 6 .5 2.6.9 6.4 2.6 6.4 1.6 0 1.6-4.8 4.2-4.8s2.6 4.8 4.2 4.8c1.7 0 2.1-3.8 2.6-6.4.5-2.4 1.7-3.6 1.7-6 0-2.6-1.4-4.6-4-4.6-2 0-2.6 1.2-4.5 1.2S9.5 3.5 7.5 3.5Z" />
      </svg>
    );
  if (/clinic|medical|health|doctor|hospital/.test(c))
    return (
      <svg viewBox="0 0 24 24" className="size-5" {...p} aria-hidden>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="size-5" {...p} aria-hidden>
      <path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6M8 10h.01M12 10h.01M16 10h.01" />
    </svg>
  );
}

const ico = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function IconStack() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" {...ico} aria-hidden>
      <path d="m12 3 9 5-9 5-9-5Z" />
      <path d="m3 13 9 5 9-5" />
      <path d="m3 17.5 9 5 9-5" />
    </svg>
  );
}
function IconBolt() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" {...ico} aria-hidden>
      <path d="M13 3 5 13.5h6L10 21l8-10.5h-6Z" />
    </svg>
  );
}
function IconTasks() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" {...ico} aria-hidden>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5Z" />
      <path d="M8 8h8M8 11.5h5" />
    </svg>
  );
}
function IconPeople() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" {...ico} aria-hidden>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.8a3.3 3.3 0 0 1 0 6.4M18.5 14.8c1.8.8 2.8 2.6 3 5.2" />
    </svg>
  );
}
