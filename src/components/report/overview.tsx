"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { Reveal } from "@/components/app/motion";
import type { Fix } from "@/lib/scan/fixes";
import { ENGINE_LABELS, ENGINE_SHORT, type Business, type EngineId, type ScanReport } from "@/lib/scan/types";

// The top of the report: a one-screen summary (hero, score, per-AI scores,
// competitors, insights, top recommendations, call to action). The detail
// sections (every question, the full fix list, the website audit) follow it.

export const BloomMascot = dynamic(() => import("@/components/app/bloom-mascot").then((m) => m.BloomMascot), {
  ssr: false,
  loading: () => <div className="mx-auto size-40 animate-pulse rounded-full bg-white/40" />,
});

export type Mood = "scanning" | "low" | "mid" | "high";

export function scoreLabel(s: number) {
  if (s >= 70) return { word: "Strong visibility", cls: "bg-good/10 text-good", bar: "from-good to-[#5cc48f]" };
  if (s >= 40) return { word: "Needs improvement", cls: "bg-accent/10 text-accent", bar: "from-accent to-accent2" };
  return { word: "Mostly invisible", cls: "bg-bad/10 text-bad", bar: "from-bad to-[#e0675a]" };
}

/* ------------------------------------------------------------------ header */

export function ReportBar({ date, full }: { date?: string; full: boolean }) {
  const d = date ? new Date(date) : null;
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/80 pb-4">
      <p className="text-sm font-semibold sm:text-[15px]">AI Visibility Report</p>
      <div className="flex items-center gap-3 text-sm text-muted">
        {d && !Number.isNaN(d.getTime()) && (
          <span className="hidden sm:inline">Generated {d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
        )}
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-accent/10 px-3 py-1.5 text-xs font-semibold text-ink sm:text-sm">
          <GiftIcon />
          {full ? "Full report" : "Free report"}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- hero */

// Where the AI tiles float around Bloom (percent of the art box).
const TILE_SPOTS = [
  { l: 30, t: 6, r: -8 },
  { l: 55, t: -2, r: 4 },
  { l: 82, t: 14, r: 10 },
  { l: 88, t: 50, r: -6 },
  { l: 14, t: 42, r: 6 },
  { l: 80, t: 70, r: -4 },
  { l: 10, t: 66, r: -10 },
];

export function ReportHero({
  business: b,
  engines,
  mood,
  openness,
  celebrate,
  bubble,
  scanning,
}: {
  business: Business;
  engines: EngineId[];
  mood: Mood;
  openness: number;
  celebrate: number;
  bubble: string;
  scanning: boolean;
}) {
  const where = [b.neighborhood, b.city, b.region, b.country === "US" ? "USA" : b.country].filter(Boolean).join(", ");
  const list = engines.map((e) => ENGINE_SHORT[e]);
  const enginesText = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0] ?? "AI";
  return (
    <section className="reveal in grid items-center gap-6 md:grid-cols-[1.05fr_1fr]">
      <div className="min-w-0">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-xs font-bold tracking-wide uppercase">
          <span className={`size-2 rounded-full bg-accent ${scanning ? "pulse-ring" : ""}`} />
          {scanning ? "Live AI scan" : "AI visibility report"}
        </span>
        <h1 className="mt-4 text-[clamp(34px,5.4vw,60px)] leading-[1.02] font-bold tracking-tight text-balance">
          Your business&rsquo;s visibility across <span className="text-accent">AI</span>
        </h1>
        <p className="mt-4 max-w-[34em] text-[clamp(15px,1.6vw,18px)] leading-relaxed text-muted">
          A personalised analysis of how {b.name} appears across {enginesText}, with clear opportunities to grow.
        </p>
        <div className="mt-5 inline-flex max-w-full items-center gap-3 rounded-2xl bg-white/70 py-3 pr-6 pl-3 shadow-[0_10px_30px_-20px_rgba(21,19,15,.35)]">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-black text-white">
            <CategoryIcon category={b.category} />
          </span>
          <span className="min-w-0">
            <b className="block truncate font-display text-lg">{b.name}</b>
            <span className="block truncate text-sm text-muted">
              {b.category}
              {where ? ` · ${where}` : ""}
              {b.rating ? ` · ${b.rating.toFixed(1)}★ (${b.reviewCount ?? 0})` : ""}
            </span>
          </span>
        </div>
      </div>

      <div className="relative mx-auto aspect-[1.25] w-full max-w-[560px]">
        <div aria-hidden className="absolute inset-[6%_10%_0_10%] rounded-full bg-[radial-gradient(circle_at_50%_45%,#FFB47E_0%,#FF9A57_35%,rgba(255,154,87,.35)_62%,rgba(255,154,87,0)_72%)] glow" />
        {engines.slice(0, TILE_SPOTS.length).map((e, i) => {
          const s = TILE_SPOTS[i];
          return (
            <span
              key={e}
              title={ENGINE_LABELS[e]}
              className="pop absolute z-10 -translate-x-1/2"
              style={{ left: `${s.l}%`, top: `${s.t}%`, ["--d" as string]: `${300 + i * 110}ms` }}
            >
              <span
                className="float grid size-12 place-items-center rounded-2xl border border-white/80 bg-white/85 shadow-[0_14px_30px_-12px_rgba(21,19,15,.35)] backdrop-blur sm:size-16 sm:rounded-[20px]"
                style={{ rotate: `${s.r}deg`, animationDelay: `${-i * 0.45}s`, animationDuration: `${3 + (i % 3) * 0.6}s` }}
              >
                <EngineLogo engine={e} className="size-6 sm:size-8" />
              </span>
            </span>
          );
        })}
        <div className="absolute inset-x-[12%] top-[10%] bottom-[12%] z-[5]">
          <BloomMascot mood={mood} openness={openness} celebrate={celebrate} className="size-full" />
        </div>
        <p key={bubble} className="typein absolute bottom-0 left-1/2 z-20 w-max max-w-[92%] -translate-x-1/2 rounded-2xl bg-black px-4 py-2.5 text-center text-[12.5px] leading-snug text-[#FBF7F0] shadow-lg sm:text-[13px]">
          <span aria-hidden className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-black" />
          {bubble}
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------- score + per-AI cards */

const card = "rounded-[22px] border border-white/70 bg-white/80 shadow-[0_24px_50px_-36px_rgba(21,19,15,.45)] backdrop-blur";

export function ScoreCard({
  score,
  named,
  answered,
  pct,
  done,
  failed,
  ring,
  progress,
}: {
  score: number | null;
  named: number;
  answered: number;
  pct: number;
  done: boolean;
  failed: boolean;
  ring: RefObject<HTMLDivElement | null>;
  progress: string;
}) {
  const label = score !== null ? scoreLabel(score) : null;
  return (
    <Reveal as="section" className={`${card} p-6 sm:p-7`}>
      <CardTitle>AI Visibility Score</CardTitle>
      <div className="mt-4 flex flex-wrap items-center gap-6">
        <div ref={ring}>
          <ScoreRing score={score} />
        </div>
        <div className="min-w-[160px] flex-1 border-line sm:border-l sm:pl-6">
          {label ? (
            <>
              <span className={`inline-block rounded-xl px-4 py-2 text-[15px] font-bold ${label.cls}`}>{label.word}</span>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Your business is named in{" "}
                <b className="text-ink">
                  {named} of {answered}
                </b>{" "}
                AI answers to your customers&rsquo; questions.
              </p>
            </>
          ) : failed ? (
            <p className="text-sm text-bad">The scan didn&rsquo;t finish, so there&rsquo;s no score.</p>
          ) : (
            <>
              <span className="inline-block rounded-xl bg-accent/10 px-4 py-2 text-[15px] font-bold text-accent">{done ? "Scoring…" : "Asking AI…"}</span>
              <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-cream" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-[width] duration-700" style={{ width: `${Math.max(4, pct)}%` }} />
              </div>
              <p className="mt-2 text-xs text-faint">{progress}</p>
            </>
          )}
        </div>
      </div>
    </Reveal>
  );
}

export function PlatformCard({
  engines,
  scores,
  progress,
}: {
  engines: EngineId[];
  scores: Partial<Record<EngineId, number>> | null;
  progress: (e: EngineId) => { got: number; need: number };
}) {
  return (
    <Reveal as="section" delay={80} className={`${card} p-6 sm:p-7`}>
      <CardTitle>Visibility by AI platform</CardTitle>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        {engines.map((e, i) => {
          const s = scores?.[e];
          const p = progress(e);
          const value = scores ? (s ?? null) : Math.round((p.got / Math.max(1, p.need)) * 100);
          return (
            <li key={e} className="pop min-w-0" style={{ ["--d" as string]: `${i * 70}ms` }} title={ENGINE_LABELS[e]}>
              <div className="flex items-center gap-2">
                <span className={`grid size-8 shrink-0 place-items-center rounded-full bg-white shadow-sm ${!scores && p.got < p.need ? "pulse-ring" : ""}`}>
                  <EngineLogo engine={e} className="size-5" />
                </span>
                <span className="truncate text-sm font-semibold">{ENGINE_SHORT[e]}</span>
              </div>
              {scores ? (
                <p className="mt-2.5 font-display text-[22px] font-bold leading-none">
                  {s ?? "—"}
                  <span className="text-sm font-medium text-muted">/100</span>
                </p>
              ) : (
                <p className="mt-2.5 text-sm text-muted tabular-nums">
                  {p.got >= p.need ? "Done ✓" : `${p.got}/${p.need} answers`}
                </p>
              )}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream">
                <div
                  className={`bar-grow in h-full rounded-full bg-gradient-to-r ${scores ? scoreLabel(value ?? 0).bar : "from-accent/60 to-accent"}`}
                  style={{ width: `${Math.max(3, value ?? 0)}%`, ["--d" as string]: `${200 + i * 90}ms` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Reveal>
  );
}

/* ---------------------------------------------------------- competitors */

export function CompetitorCard({ report, you }: { report: ScanReport; you: string }) {
  const answered = Math.max(1, report.answeredCount);
  const rows = [
    ...report.competitors.slice(0, 5).map((c) => ({ name: c.name, mentions: c.mentions, me: false })),
    { name: you, mentions: report.namedCount, me: true },
  ].sort((a, z) => z.mentions - a.mentions || Number(z.me) - Number(a.me));
  return (
    <Reveal as="section" className={`${card} p-6 sm:p-7`}>
      <CardTitle>Who AI recommends</CardTitle>
      {report.competitors.length === 0 ? (
        <p className="mt-4 text-sm text-muted">AI didn&rsquo;t name any other businesses for these questions.</p>
      ) : (
        <table className="mt-4 w-full table-fixed text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="pb-2 font-semibold">Business</th>
              <th className="hidden w-[38%] pb-2 font-semibold sm:table-cell">Share of AI answers</th>
              <th className="w-[64px] pb-2 text-right font-semibold">Mentions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const share = Math.round((r.mentions / answered) * 100);
              return (
                <tr key={r.name + i} className={`border-t border-line/70 ${r.me ? "bg-accent/[.07]" : ""}`}>
                  <td className={`truncate py-2.5 pr-2 ${r.me ? "pl-2 font-bold" : ""}`}>
                    {r.name}
                    {r.me ? " (you)" : ""}
                  </td>
                  <td className="hidden py-2.5 sm:table-cell">
                    <span className="flex items-center gap-3">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-cream">
                        <span
                          className={`bar-grow in block h-full rounded-full ${r.me ? "bg-gradient-to-r from-accent to-accent2" : "bg-[#E6DED2]"}`}
                          style={{ width: `${Math.max(3, share)}%`, ["--d" as string]: `${250 + i * 110}ms` }}
                        />
                      </span>
                      <b className="w-9 text-right tabular-nums">{share}%</b>
                    </span>
                  </td>
                  <td className={`py-2.5 text-right tabular-nums ${r.me ? "pr-2" : ""}`}>
                    {r.mentions}/{answered}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Reveal>
  );
}

/* ------------------------------------------------------------- insights */

export function InsightsCard({ report, business, engines }: { report: ScanReport; business: Business; engines: EngineId[] }) {
  const answered = Math.max(1, report.answeredCount);
  const myShare = report.namedCount / answered;
  const ahead = report.competitors.filter((c) => c.mentions > report.namedCount);
  const scored = engines.filter((e) => typeof report.engineScores[e] === "number");
  const best = [...scored].sort((a, z) => (report.engineScores[z] ?? 0) - (report.engineScores[a] ?? 0))[0];
  const worst = [...scored].sort((a, z) => (report.engineScores[a] ?? 0) - (report.engineScores[z] ?? 0))[0];
  const checks = business.site?.checks;
  const failedChecks = checks?.filter((c) => !c.ok).length ?? 0;

  const items: { icon: ReactNode; title: string; text: string }[] = [];
  items.push(
    ahead.length
      ? {
          icon: <TrendIcon />,
          title: ahead.length === 1 ? "A competitor is more visible" : "Competitors are more visible",
          text: `${ahead.length} business${ahead.length === 1 ? " is" : "es are"} named more often than you, led by ${ahead[0].name}.`,
        }
      : { icon: <TrendIcon />, title: "You lead your competitors", text: "No competitor is named more often than you. Now widen the gap." },
  );
  items.push({
    icon: <DocIcon />,
    title: myShare < 0.25 ? "Limited brand mentions" : myShare < 0.6 ? "Mentioned some of the time" : "Strong brand mentions",
    text: `AI named you in ${report.namedCount} of ${report.answeredCount} answers${best && worst && best !== worst ? `, most on ${ENGINE_SHORT[best]} and least on ${ENGINE_SHORT[worst]}` : ""}.`,
  });
  items.push(
    checks?.length
      ? {
          icon: <TargetIcon />,
          title: failedChecks ? "High opportunity on your website" : "Your website is AI-ready",
          text: failedChecks
            ? `${failedChecks} of ${checks.length} website checks failed. Fixing them gives AI clearer facts to quote.`
            : `All ${checks.length} website checks passed. Focus on reviews and listings next.`,
        }
      : {
          icon: <TargetIcon />,
          title: "High opportunity",
          text: business.website ? "Better local content, citations and AI-ready pages can lift your visibility." : "You have no website AI can read. A free Visibloom site fixes that.",
        },
  );

  return (
    <Reveal as="section" delay={80} className={`${card} p-6 sm:p-7`}>
      <CardTitle>Key insights</CardTitle>
      <ul className="mt-3 divide-y divide-line/70">
        {items.map((it) => (
          <li key={it.title} className="flex gap-3.5 py-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">{it.icon}</span>
            <span>
              <b className="block text-[15px]">{it.title}</b>
              <span className="mt-0.5 block text-sm leading-snug text-muted">{it.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

/* ------------------------------------------------------ recommendations */

export function RecommendationsCard({ fixes }: { fixes: Fix[] }) {
  return (
    <Reveal
      as="section"
      delay={160}
      className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#FF8A3D] via-accent to-[#D9501A] p-6 text-white shadow-[0_30px_60px_-30px_rgba(242,100,30,.8)] sm:p-7"
    >
      <div aria-hidden className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-white/15 blur-2xl glow" />
      <h2 className="relative flex items-center gap-2.5 font-display text-xl font-bold">
        <TargetIcon className="size-6" />
        Recommended actions
      </h2>
      <ul className="relative mt-4 space-y-4">
        {fixes.slice(0, 3).map((f, i) => (
          <li key={f.key} className="pop flex gap-3.5" style={{ ["--d" as string]: `${300 + i * 140}ms` }}>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-accent shadow">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="min-w-0">
              <b className="block text-[15px] leading-snug">{f.title}</b>
              <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-white/85">{f.detail}</span>
            </span>
          </li>
        ))}
        {fixes.length === 0 && <li className="text-sm text-white/90">Nothing urgent. Keep collecting reviews and re-scan monthly.</li>}
      </ul>
    </Reveal>
  );
}

/* --------------------------------------------------------------- pieces */

function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-xl font-bold">{children}</h2>;
}

export function ScoreRing({ score, size = 150 }: { score: number | null; size?: number }) {
  return <Ring score={score} size={size} />;
}

function Ring({ score, size }: { score: number | null; size: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (score === null) return;
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 1400);
      setShown(Math.round(score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [score]);
  const c = 2 * Math.PI * 52;
  const color = score === null ? "#F2641E" : score >= 70 ? "#2E9E6B" : score >= 40 ? "#F2641E" : "#C0392B";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      {score === null && <div aria-hidden className="sweep absolute inset-1 rounded-full border-[3px] border-transparent border-t-accent/70" />}
      <svg viewBox="0 0 128 128" className="size-full" role="img" aria-label={score === null ? "Score pending" : `AI visibility score ${score} out of 100`}>
        <defs>
          <linearGradient id="vb-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".75" />
            <stop offset="1" stopColor={color} />
          </linearGradient>
        </defs>
        <circle cx="64" cy="64" r="52" fill="none" stroke="#F6E7DA" strokeWidth="10" />
        <circle
          cx="64" cy="64" r="52" fill="none" stroke="url(#vb-ring)" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * (score === null ? 0 : shown)) / 100} transform="rotate(-90 64 64)"
        />
        <text x="64" y="66" textAnchor="middle" className="font-display" fontSize="34" fontWeight="700" fill="#15130F">
          {score === null ? "…" : shown}
        </text>
        <text x="64" y="86" textAnchor="middle" fontSize="12" fill="#6C695F">
          /100
        </text>
      </svg>
    </div>
  );
}

function CategoryIcon({ category }: { category: string }) {
  const c = category.toLowerCase();
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (/dent|orthodon/.test(c))
    return (
      <svg viewBox="0 0 24 24" className="size-6" {...p} aria-hidden>
        <path d="M7.5 3.5c-2.6 0-4 2-4 4.6 0 2.4 1.2 3.6 1.7 6 .5 2.6.9 6.4 2.6 6.4 1.6 0 1.6-4.8 4.2-4.8s2.6 4.8 4.2 4.8c1.7 0 2.1-3.8 2.6-6.4.5-2.4 1.7-3.6 1.7-6 0-2.6-1.4-4.6-4-4.6-2 0-2.6 1.2-4.5 1.2S9.5 3.5 7.5 3.5Z" />
      </svg>
    );
  if (/restaurant|cafe|coffee|food|bar|bakery|pizza/.test(c))
    return (
      <svg viewBox="0 0 24 24" className="size-6" {...p} aria-hidden>
        <path d="M7 3v8m-3-8v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 8h3.5" />
      </svg>
    );
  if (/law|attorney|legal/.test(c))
    return (
      <svg viewBox="0 0 24 24" className="size-6" {...p} aria-hidden>
        <path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7a3 3 0 0 0 6 0L7 7Zm10 0-3 7a3 3 0 0 0 6 0l-3-7Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="size-6" {...p} aria-hidden>
      <path d="M4 10v10h16V10M3 10l1.5-6h15L21 10a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5" />
    </svg>
  );
}

export function BloomMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x="22" y="3" width="4" height="17" rx="2" fill="currentColor" transform={`rotate(${i * 45} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="4" fill="currentColor" />
    </svg>
  );
}

const ico = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function TrendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" {...ico} aria-hidden>
      <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />
    </svg>
  );
}
function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" {...ico} aria-hidden>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  );
}
function TargetIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...ico} aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 12 20 4M16.5 4H20v3.5" />
    </svg>
  );
}
function GiftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" {...ico} aria-hidden>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v8h14v-8M12 8v12M12 8S10.5 3.5 8 4.5 9 8 12 8Zm0 0s1.5-4.5 4-3.5S15 8 12 8Z" />
    </svg>
  );
}
function BarsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 text-accent" fill="currentColor" aria-hidden>
      <rect x="4" y="13" width="4" height="7" rx="1" />
      <rect x="10" y="9" width="4" height="11" rx="1" />
      <rect x="16" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}
function PeopleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 text-accent" fill="currentColor" aria-hidden>
      <circle cx="9" cy="8" r="3.5" />
      <circle cx="17" cy="9" r="2.8" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6Z" />
      <path d="M15.5 14.2c3.5-.6 6 1.6 6 5.8h-4.6c0-2.4-.5-4.3-1.4-5.8Z" />
    </svg>
  );
}

/* ---------------------------------------------------------------- trend */

export type HistoryPoint = { date: string; score: number };

export function TrendCard({ history, score }: { history: HistoryPoint[]; score: number }) {
  const pts = history.length ? history : [{ date: new Date().toISOString(), score }];
  const W = 420, H = 170, L = 34, R = 14, T = 14, B = 26;
  const x = (i: number) => (pts.length === 1 ? L + (W - L - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
  const y = (v: number) => T + ((100 - v) * (H - T - B)) / 100;
  const sameMonth = new Set(pts.map((p) => p.date.slice(0, 7))).size < pts.length;
  const fmt = (d: string) => new Date(d).toLocaleDateString("en-US", sameMonth ? { month: "short", day: "numeric" } : { month: "short" });
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - B} L${x(0).toFixed(1)},${H - B} Z`;
  const last = pts[pts.length - 1];
  return (
    <Reveal as="section" className={`${card} p-6 sm:p-7`}>
      <CardTitle>Visibility trend</CardTitle>
      <p className="mt-1 text-sm text-muted">
        {pts.length > 1 ? "Your AI visibility score across your scans." : "Your trend starts today. We re-check every month so you can watch it move."}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`Visibility score over time, latest ${last.score}`}>
        <defs>
          <linearGradient id="vb-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2641E" stopOpacity=".22" />
            <stop offset="1" stopColor="#F2641E" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#EDE6DB" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#8A877E">
              {v}
            </text>
          </g>
        ))}
        {pts.length > 1 && <path d={area} fill="url(#vb-area)" className="vb-fade" />}
        {pts.length > 1 && <path d={line} fill="none" stroke="#F2641E" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="vb-draw" />}
        {pts.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.score)} r={i === pts.length - 1 ? 5.5 : 3.5} fill={i === pts.length - 1 ? "#F2641E" : "#fff"} stroke="#F2641E" strokeWidth="2" className="pop" style={{ ["--d" as string]: `${400 + i * 120}ms` }} />
        ))}
        {pts.map((p, i) => (
          <text key={`t${i}`} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10.5" fill="#6C695F">
            {fmt(p.date)}
          </text>
        ))}
        <g className="pop" style={{ ["--d" as string]: "900ms" }}>
          <rect x={Math.min(W - R - 40, x(pts.length - 1) - 20)} y={y(last.score) - 32} width="40" height="22" rx="8" fill="#FDEBDD" />
          <text x={Math.min(W - R - 20, x(pts.length - 1))} y={y(last.score) - 16.5} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#15130F">
            {last.score}
          </text>
        </g>
      </svg>
    </Reveal>
  );
}

/* ---------------------------------------------------------- stat tiles */

export function StatTiles({ report, history, totalFixes }: { report: ScanReport; history: HistoryPoint[]; totalFixes: number }) {
  const ahead = report.competitors.filter((c) => c.mentions > report.namedCount).length;
  const first = history[0];
  const delta = history.length > 1 ? report.score - first.score : null;
  const tiles = [
    { icon: <ChatIcon />, big: `${report.namedCount}`, small: `/${report.answeredCount}`, label: "AI answers mention you" },
    delta === null
      ? { icon: <BarsIcon />, big: "Day 1", small: "", label: "Your baseline score is set" }
      : {
          icon: <BarsIcon />,
          big: `${delta > 0 ? "+" : ""}${delta}`,
          small: " pts",
          label: `Change since ${new Date(first.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
          tone: delta > 0 ? "text-good" : delta < 0 ? "text-bad" : "",
        },
    { icon: <PeopleIcon />, big: `${ahead}`, small: "", label: ahead === 1 ? "Competitor named more" : "Competitors named more" },
    { icon: <TargetIcon className="size-6 text-accent" />, big: `${totalFixes || report.fixes?.length || 0}`, small: "", label: "Opportunities to improve" },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-5">
      {tiles.map((t, i) => (
        <Reveal key={t.label} delay={i * 90} className={`${card} flex flex-col p-5`}>
          <span className="text-accent">{t.icon}</span>
          <p className={`mt-auto pt-6 font-display text-[30px] leading-none font-bold ${"tone" in t ? t.tone : ""}`}>
            {t.big}
            {t.small && <span className="text-lg font-medium text-muted">{t.small}</span>}
          </p>
          <p className="mt-2 text-sm leading-snug text-muted">{t.label}</p>
        </Reveal>
      ))}
    </div>
  );
}

/* ------------------------------------------------- how AI sees you (example) */

export type ExampleAnswer = { question: string; engine: string; excerpt: string; named: boolean; others: string[] };

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function ExampleCard({ example, business }: { example: ExampleAnswer; business: string }) {
  const names = [business, ...example.others].filter((n) => n.length > 2);
  const re = names.length ? new RegExp(`(${names.map(escapeRe).join("|")})`, "gi") : null;
  const parts = re ? example.excerpt.split(re) : [example.excerpt];
  const engine = (ENGINE_SHORT as Record<string, string>)[example.engine] ?? "AI";
  return (
    <Reveal as="section" delay={80} className={`${card} relative overflow-hidden p-6 sm:p-7`}>
      <CardTitle>How AI sees your business</CardTitle>
      <p className="mt-1 text-sm text-muted">A real answer from this scan, word for word.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_150px] sm:items-center">
        <div className="min-w-0 space-y-3">
          <p className="flex items-start gap-3 rounded-2xl bg-cream2 px-4 py-3 text-sm font-semibold">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs text-muted">Q</span>
            <span>&ldquo;{example.question}&rdquo;</span>
          </p>
          <div className="flex items-start gap-3 px-1 text-sm">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white shadow-sm">
              <EngineLogo engine={example.engine as EngineId} className="size-4" />
            </span>
            <div className="min-w-0">
              <p className={`font-semibold ${example.named ? "text-good" : "text-accent"}`}>
                {example.named ? `${engine} named ${business} in this answer.` : `${engine} didn’t mention ${business} here.`}
                {example.others.length > 0 && !example.named ? ` It recommended ${example.others.slice(0, 3).join(", ")} instead.` : ""}
              </p>
              <p className="mt-1.5 leading-relaxed text-muted">
                {parts.map((p, i) =>
                  names.some((n) => n.toLowerCase() === p.toLowerCase()) ? (
                    <b key={i} className={p.toLowerCase() === business.toLowerCase() ? "text-good" : "text-ink"}>
                      {p}
                    </b>
                  ) : (
                    <span key={i}>{p}</span>
                  ),
                )}
              </p>
            </div>
          </div>
        </div>
        <LensArt className="float hidden w-full sm:block" />
      </div>
    </Reveal>
  );
}

function LensArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 150" className={className} aria-hidden>
      <rect x="18" y="10" width="112" height="118" rx="14" fill="#fff" stroke="#F1E6DA" strokeWidth="2" transform="rotate(-6 74 69)" />
      <g transform="rotate(-6 74 69)">
        <circle cx="34" cy="26" r="3.5" fill="#F2641E" />
        <circle cx="45" cy="26" r="3.5" fill="#FFB47E" />
        <circle cx="56" cy="26" r="3.5" fill="#F6D9C3" />
        <rect x="32" y="42" width="30" height="30" rx="8" fill="#FDEBDD" />
        <path d="M41 52c0-3 2-4 4-4 1.6 0 2 1 3 1s1.4-1 3-1c2 0 4 1 4 4 0 2.5-1.3 3.6-1.8 6-.4 2-.8 5-2 5-1.4 0-1.4-3.6-3.2-3.6S46.6 63 45.2 63c-1.2 0-1.6-3-2-5-.5-2.4-2.2-3.5-2.2-6Z" fill="none" stroke="#F2641E" strokeWidth="1.8" />
        <rect x="70" y="46" width="46" height="6" rx="3" fill="#EDE6DB" />
        <rect x="70" y="58" width="34" height="6" rx="3" fill="#EDE6DB" />
        <rect x="32" y="84" width="84" height="6" rx="3" fill="#EDE6DB" />
        <rect x="32" y="96" width="64" height="6" rx="3" fill="#EDE6DB" />
      </g>
      <circle cx="112" cy="98" r="24" fill="#FFF6EE" fillOpacity=".7" stroke="#F2641E" strokeWidth="7" />
      <path d="m129 116 18 18" stroke="#F2641E" strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}

/* --------------------------------------------------------- closing CTA */

export function GrowCta({ href, full }: { href: string; full: boolean }) {
  return (
    <Reveal as="section" className={`${card} relative grid items-center gap-6 overflow-hidden p-6 sm:p-8 md:grid-cols-[230px_1fr_auto] md:py-0 md:pl-0`}>
      <div className="relative mx-auto h-[210px] w-[230px] md:h-[240px]">
        <div aria-hidden className="absolute -bottom-28 left-1/2 size-[320px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#FFB47E_0%,#FF9A57_45%,rgba(255,154,87,0)_70%)]" />
        <div className="absolute inset-0">
          <BloomMascot mood="high" openness={1} celebrate={0} className="size-full" />
        </div>
      </div>
      <div className="min-w-0 md:py-8">
        <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Ready to grow?</p>
        <h2 className="mt-2 font-display text-[clamp(28px,3.6vw,42px)] leading-[1.05] font-bold">
          Turn this insight into
          <br className="hidden sm:block" /> real visibility
        </h2>
        <p className="mt-3 max-w-[32em] text-muted">
          {full
            ? "Your fixes are ready in your dashboard. Work through them and we’ll track your score every month."
            : "Save this report (free) to unlock every question and fix, then let Visibloom help get your business recommended by AI."}
        </p>
      </div>
      <div className="md:py-8 md:pr-8">
        <Link
          href={href}
          className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-black px-8 text-[17px] font-semibold text-white shadow-[0_18px_34px_-16px_rgba(21,19,15,.7)] transition hover:bg-accent md:w-auto"
        >
          {full ? "Open my dashboard" : "Get your action plan"}
          <span aria-hidden>→</span>
        </Link>
        <ul className="mt-4 space-y-2 text-sm">
          {["Personalised strategy", "Priority fixes, ranked by impact", "Track your visibility growth"].map((t) => (
            <li key={t} className="flex items-center gap-2.5">
              <svg viewBox="0 0 24 24" className="size-4 text-accent" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5Z" />
      <path d="M8.5 9.5h.01M12 9.5h.01M15.5 9.5h.01" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
