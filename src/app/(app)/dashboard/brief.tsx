"use client";

import Link from "next/link";
import { useState } from "react";
import type { Brief } from "@/lib/brief";
import type { Traffic } from "@/lib/traffic";
import { card } from "./executive";

// "Today's brief" and website traffic: the first things an owner sees.

const TONE = {
  good: { dot: "bg-good", ring: "bg-good/10 text-good", icon: "↑" },
  bad: { dot: "bg-bad", ring: "bg-bad/10 text-bad", icon: "↓" },
  info: { dot: "bg-accent", ring: "bg-accent/10 text-accent", icon: "•" },
} as const;

const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function TodaysBrief({ brief, business, locationId }: { brief: Brief; business: string; locationId: string }) {
  const [all, setAll] = useState(false);
  const items = all ? brief.items : brief.items.slice(0, 5);
  return (
    <section className={`${card} overflow-hidden`}>
      <div className="relative border-b border-line/70 bg-gradient-to-br from-accent/[.09] via-transparent to-transparent px-6 pt-5 pb-5">
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[.16em] text-accent uppercase">
          <span aria-hidden>✦</span> Today&rsquo;s brief · {business}
        </p>
        <h2 className="mt-2 font-display text-[21px] leading-snug font-bold text-balance">{brief.headline}</h2>
        {brief.since && <p className="mt-1 text-[13px] text-muted">Compared with your check on {date(brief.since)}.</p>}
      </div>
      <ul className="divide-y divide-line/60">
        {items.map((it, i) => (
          <li key={i}>
            <Link href={`/dashboard?view=${it.view ?? "visibility"}&loc=${locationId}`} className="group flex items-start gap-3.5 px-6 py-3.5 transition hover:bg-cream2/60">
              <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${TONE[it.tone].ring}`} aria-hidden>{TONE[it.tone].icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold">{it.title}</span>
                {it.detail && <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{it.detail}</span>}
              </span>
              <span className="mt-1 text-muted opacity-0 transition group-hover:opacity-100" aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
      {brief.items.length > 5 && (
        <button onClick={() => setAll(!all)} className="w-full border-t border-line/60 py-3 text-[13px] font-semibold text-muted hover:text-ink">
          {all ? "Show less" : `Show ${brief.items.length - 5} more`}
        </button>
      )}
    </section>
  );
}

const SOURCE_COLOR: Record<string, string> = { ai: "#F2641E", search: "#1F5EFF", social: "#B23A6B", direct: "#15130F", other: "#9A958A" };

export function TrafficCard({ traffic, locationId, appUrl, hasSite, compact }: { traffic: Traffic | null; locationId: string; appUrl: string; hasSite: boolean; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const snippet = `<script async src="${appUrl}/t.js" data-id="${locationId}"></script>`;
  const t = traffic;
  const has = Boolean(t && t.weeks.some((w) => w.views));
  const max = Math.max(1, ...(t?.weeks.map((w) => w.views) ?? [1]));
  const w = t?.thisWeek;
  const pct = t && t.lastWeek.visits ? Math.round(((t.thisWeek.visits - t.lastWeek.visits) / t.lastWeek.visits) * 100) : null;
  const copy = async () => {
    await navigator.clipboard.writeText(snippet).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <section className={`${card} p-6`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Website visits</h2>
          <p className="text-[13px] text-muted">Last 7 days, and where people came from.</p>
        </div>
        {pct !== null && <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${pct >= 0 ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>{pct >= 0 ? "+" : ""}{pct}% vs last week</span>}
      </div>

      {has && w ? (
        <>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="Visits" value={w.visits} />
            <Stat label="From AI" value={w.ai} accent />
            <Stat label="Page views" value={w.views} />
          </div>
          <div className="mt-5 flex h-20 items-end gap-1.5" aria-label="Visits per week, last 8 weeks">
            {t!.weeks.map((wk, i) => (
              <div key={wk.end} className="group relative flex h-full flex-1 flex-col justify-end" title={`Week to ${date(wk.end)}: ${wk.views} views, ${wk.ai} from AI`}>
                <div className={`rounded-t-md ${i === 7 ? "bg-ink" : "bg-ink/15"}`} style={{ height: `${Math.max(3, (wk.views / max) * 100)}%` }}>
                  {wk.ai > 0 && <div className="w-full rounded-t-md bg-accent" style={{ height: `${(wk.ai / Math.max(1, wk.views)) * 100}%` }} />}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-1.5 flex justify-between text-[11px] text-faint"><span>8 weeks ago</span><span><span className="mr-1 inline-block size-2 rounded-sm bg-accent" />from AI</span><span>This week</span></p>

          {w.visits > 0 && (
            <div className="mt-5">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-ink/[.06]">
                {(["ai", "search", "social", "direct", "other"] as const).map((g) => w[g] > 0 && <span key={g} style={{ width: `${(w[g] / w.visits) * 100}%`, background: SOURCE_COLOR[g] }} />)}
              </div>
              <ul className="mt-3 space-y-1.5 text-[13px]">
                {t!.sources.slice(0, compact ? 4 : 6).map((s) => (
                  <li key={s.source} className="flex items-center gap-2">
                    <span className="size-2 rounded-full" style={{ background: SOURCE_COLOR[s.source.split(":")[0]] ?? SOURCE_COLOR.other }} />
                    <span className="flex-1 truncate">{s.label}{s.source.startsWith("ai:") && <span className="ml-1.5 rounded bg-accent/10 px-1.5 text-[10.5px] font-bold text-accent">AI</span>}</span>
                    <span className="font-semibold tabular-nums">{s.views}</span>
                  </li>
                ))}
              </ul>
              {!compact && t!.pages.length > 0 && (
                <>
                  <p className="mt-4 text-[11px] font-bold tracking-wider text-faint uppercase">Top pages</p>
                  <ul className="mt-1.5 space-y-1 text-[13px]">
                    {t!.pages.map((p) => (
                      <li key={p.path} className="flex justify-between gap-2"><span className="truncate text-muted">{p.path}</span><span className="font-semibold tabular-nums">{p.views}</span></li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 rounded-2xl bg-cream2 px-4 py-3 text-[13px] leading-relaxed text-muted">
          {hasSite ? "No visits counted yet. Visits to your Visibloom website show up here within a minute, including people sent by ChatGPT, Perplexity and other AI assistants." : "Publish your Visibloom website, or add the snippet below to your own site, and visits start showing here."}
        </p>
      )}

      {!compact && (
        <details className="mt-5 rounded-2xl border border-line bg-white/70 p-4 text-[13px]">
          <summary className="cursor-pointer font-semibold">Track your own website too</summary>
          <p className="mt-2 leading-relaxed text-muted">Paste this just before <code className="rounded bg-cream2 px-1">&lt;/head&gt;</code> on your website (or in your site builder&rsquo;s &ldquo;custom code&rdquo; box). It counts visits and where they came from, with no cookies and nothing personal, so no cookie banner is needed for it.</p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-ink p-3 text-[12px] text-white">{snippet}</pre>
          <button onClick={copy} className="mt-2 h-9 rounded-full bg-ink px-4 text-[12.5px] font-bold text-white">{copied ? "Copied ✓" : "Copy snippet"}</button>
          <p className="mt-2 text-[12px] text-faint">Using Google Analytics already? Keep it. This only adds the AI view: which assistants send you visitors.</p>
        </details>
      )}
    </section>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="rounded-2xl bg-cream2/70 px-3 py-2.5">
      <p className={`font-display text-[24px] leading-none font-bold tabular-nums ${accent ? "text-accent" : ""}`}>{value.toLocaleString("en-US")}</p>
      <p className="mt-1 text-[11.5px] font-medium text-muted">{label}</p>
    </div>
  );
}
