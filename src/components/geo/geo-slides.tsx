"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BloomMascot } from "@/components/app/bloom-mascot";
import { EngineLogo } from "@/components/app/engine-logo";
import { Logo, LogoMark } from "@/components/app/logo";
import { KIND_LABEL } from "@/lib/report/metrics";
import { ENGINE_LABELS } from "@/lib/scan/types";
import { BANDS, METHOD, difficultyLabel, isValid } from "@/lib/geo/metrics";
import { GEO_SAMPLE_LABEL } from "@/lib/geo/sample-label";
import type { GeoAnswer, GeoResult, Scored } from "@/lib/geo/types";

// The GEO report as slides. Each slide is a 1280×720 canvas at presentation size
// (the "@3xl:" layouts) and reflows to a column on a phone. Every number comes
// from the answers in the result; slides without data are left out.

export type GeoSlide = { id: string; label: string; render: (n: number) => ReactNode };

const pct = (x: number) => `${Math.round(x * 100)}%`;
const date = (s: string) => new Date(s).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

function Frame({ r, n, eyebrow, title, lead, children, dark }: { r: GeoResult; n: number; eyebrow: string; title: ReactNode; lead?: ReactNode; children?: ReactNode; dark?: boolean }) {
  return (
    <div className={`@container relative flex h-full min-h-full flex-col [print-color-adjust:exact] ${dark ? "bg-black text-white" : "bg-cream2 text-ink"}`}>
      <div className="flex flex-1 flex-col px-6 pt-7 pb-5 @3xl:px-14 @3xl:pt-10 @3xl:pb-5">
        <div className="flex items-center gap-3 text-[11px] font-bold tracking-[.18em] uppercase @3xl:text-xs">
          <span className="text-accent">{String(n).padStart(2, "0")}</span>
          <span className={dark ? "text-white/55" : "text-muted"}>{eyebrow}</span>
        </div>
        <h2 className="mt-2.5 max-w-[26ch] font-display text-[26px] leading-[1.05] font-bold @3xl:text-[40px]">{title}</h2>
        {lead && <p className={`mt-2.5 max-w-[78ch] text-[14px] leading-relaxed @3xl:text-[16px] ${dark ? "text-white/70" : "text-muted"}`}>{lead}</p>}
        <div className="mt-5 min-h-0 flex-1 @3xl:mt-6">{children}</div>
      </div>
      <div className={`flex flex-wrap items-center justify-between gap-2 border-t px-6 py-2.5 text-[11px] @3xl:px-14 ${dark ? "border-white/10 text-white/50" : "border-line text-faint"}`}>
        <span className="flex items-center gap-2">
          <LogoMark className="size-4" /> Visibloom · GEO Rank Tracker · {r.brand}
        </span>
        {r.sample ? <span className={`rounded-full px-2.5 py-0.5 font-semibold ${dark ? "bg-white/10 text-white/80" : "bg-lilac text-ink/75"}`}>{GEO_SAMPLE_LABEL}</span> : <span>{date(r.createdAt)}</span>}
      </div>
    </div>
  );
}

function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "accent" }) {
  const cls = { neutral: "bg-black/[.06] text-ink/75", good: "bg-[#E6F4EC] text-good", warn: "bg-[#FFF1DC] text-warn", bad: "bg-[#FBE7E4] text-bad", accent: "bg-accent/12 text-accent" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>;
}

function Ring({ score, size = 180, dark, label = "out of 100" }: { score: number; size?: number; dark?: boolean; label?: string }) {
  const c = 2 * Math.PI * 44;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r="44" fill="none" stroke={dark ? "rgba(255,255,255,.1)" : "rgba(21,19,15,.07)"} strokeWidth="9" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="#F2641E" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display leading-none font-bold" style={{ fontSize: size * 0.3 }}>
            {score}
          </div>
          <div className={`text-xs ${dark ? "text-white/55" : "text-muted"}`}>{label}</div>
        </div>
      </div>
    </div>
  );
}

function Stat({ value, label, sub, accent }: { value: ReactNode; label: string; sub?: string; accent?: boolean }) {
  return (
    <div>
      <div className={`font-display text-[30px] leading-none font-bold @3xl:text-[40px] ${accent ? "text-accent" : ""}`}>{value}</div>
      <div className="mt-2 text-sm font-semibold">{label}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

function HBar({ value, label, right, you, tone }: { value: number; label: ReactNode; right?: ReactNode; you?: boolean; tone?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
      <div className={`truncate text-[13px] @3xl:text-sm ${you ? "font-bold text-accent" : ""}`}>{label}</div>
      <div className="text-[13px] font-semibold tabular-nums @3xl:text-sm">{right}</div>
      <div className="col-span-2 h-2 overflow-hidden rounded-full bg-black/[.06]">
        <div className={`h-full rounded-full ${tone ?? (you ? "bg-accent" : "bg-ink/70")}`} style={{ width: `${Math.max(1.5, Math.min(100, value * 100))}%` }} />
      </div>
    </div>
  );
}

function RangeLine({ s }: { s: Scored }) {
  return (
    <div className="mt-3 w-full max-w-[220px]">
      <div className="relative h-2 rounded-full bg-black/[.06]">
        <div className="absolute h-full rounded-full bg-accent/30" style={{ left: `${s.range.low}%`, width: `${Math.max(1, s.range.high - s.range.low)}%` }} />
        <div className="absolute -top-1 h-4 w-1 rounded bg-accent" style={{ left: `calc(${s.score}% - 2px)` }} />
      </div>
      <p className="mt-1.5 text-xs text-muted">
        Likely range {s.range.low}–{s.range.high}
        {s.lowConfidence ? " · low confidence" : ""}
      </p>
    </div>
  );
}

function Mark({ text, names }: { text: string; names: string[] }) {
  const terms = names.filter((n) => n.length > 2).sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(${terms.join("|")})`, "gi");
  return (
    <>
      {text.split(re).map((p, i) =>
        i % 2 ? (
          <mark key={i} className={`rounded px-0.5 ${p.toLowerCase() === names[0].toLowerCase() ? "bg-accent/20 font-semibold text-accent" : "bg-black/[.07] text-ink"}`}>
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

const PRIORITY = { high: "bad", medium: "warn", low: "neutral" } as const;

function OutreachDraft({ token, index }: { token?: string; index: number }) {
  const [s, setS] = useState<{ busy?: boolean; subject?: string; body?: string; error?: string }>({});
  if (!token) return null;
  if (s.body)
    return (
      <div className="mt-2 rounded-xl bg-cream2 p-3 text-xs leading-relaxed print:hidden">
        <p className="font-semibold">Subject: {s.subject}</p>
        <p className="mt-1 whitespace-pre-wrap">{s.body}</p>
        <button type="button" onClick={() => navigator.clipboard?.writeText(`Subject: ${s.subject}\n\n${s.body}`)} className="mt-2 font-bold text-accent hover:underline">
          Copy draft
        </button>
      </div>
    );
  return (
    <button
      type="button"
      disabled={s.busy}
      onClick={async () => {
        setS({ busy: true });
        const res = await fetch(`/api/geo/${token}/outreach`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ index }) });
        const d = (await res.json().catch(() => ({}))) as { subject?: string; body?: string; error?: string };
        setS(res.ok ? d : { error: d.error ?? "Couldn’t write a draft." });
      }}
      className="mt-1.5 text-xs font-bold text-accent hover:underline disabled:opacity-60 print:hidden"
    >
      {s.busy ? "Writing…" : s.error ?? "Draft an outreach email"}
    </button>
  );
}

/** Pick a few answers to show as evidence: some that name the brand, some that don't. */
function sampleAnswers(r: GeoResult): GeoAnswer[] {
  const v = r.answers.filter(isValid);
  const yes = v.filter((a) => a.named);
  const no = v.filter((a) => !a.named && a.brands.length);
  return [...yes.slice(0, 2), ...no.slice(0, 3 - Math.min(2, yes.length))].slice(0, 3);
}

export function geoSlides(r: GeoResult, token?: string): GeoSlide[] {
  const o = r.overall;
  const rivals = r.leaderboard.filter((b) => !b.you);
  const leader = rivals[0];
  const you = r.leaderboard.find((b) => b.you);
  const names = [r.brand, ...rivals.slice(0, 6).map((b) => b.name)];
  const engines = r.config.engines.map((e) => {
    const v = r.answers.filter((a) => a.engine === e && isValid(a));
    return { e, n: v.length, mention: v.length ? v.filter((a) => a.named).length / v.length : 0, rec: v.length ? v.filter((a) => a.recommended).length / v.length : 0 };
  });
  const failedChecks = r.technical.checks.filter((c) => !c.ok);
  const slides: (GeoSlide | null)[] = [
    {
      id: "cover",
      label: "Cover",
      render: (n) => (
        <Frame r={r} n={n} dark eyebrow="GEO Rank Tracker report" title="Where you rank when customers ask AI.">
          <div className="grid h-full gap-6 @3xl:grid-cols-[1fr_320px] @3xl:items-end">
            <div>
              <div className="font-display text-2xl font-bold @3xl:text-3xl">{r.brand}</div>
              <div className="mt-1 text-white/60">
                {r.domain} · {r.config.country} · {r.config.language}
              </div>
              <div className="mt-1 text-white/60">Measured {date(r.createdAt)}</div>
              <div className="mt-5 text-[11px] font-bold tracking-[.16em] text-white/45 uppercase">Prompts checked</div>
              <ol className="mt-2 grid gap-1 text-[14px] text-white/85">
                {r.config.prompts.slice(0, 5).map((p, i) => (
                  <li key={i} className="truncate">
                    <span className="mr-2 text-accent">{i + 1}.</span>
                    {p}
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex flex-wrap gap-2">
                {r.config.engines.map((e) => (
                  <span key={e} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">
                    <EngineLogo engine={e} className="size-4" />
                    {ENGINE_LABELS[e]}
                  </span>
                ))}
              </div>
              <div className="mt-6">
                <Logo tone="light" size="sm" />
              </div>
            </div>
            <div className="hidden h-[300px] @3xl:block">
              <BloomMascot mood={o.visibility.score >= 60 ? "high" : o.visibility.score >= 30 ? "mid" : "low"} openness={Math.max(0.15, o.visibility.score / 100)} className="size-full" />
            </div>
          </div>
        </Frame>
      ),
    },
    {
      id: "summary",
      label: "Executive summary",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Executive summary" title={`Where ${r.brand} stands today.`}>
          <div className="grid gap-7 @3xl:grid-cols-[200px_1fr]">
            <div className="flex flex-col items-center gap-2 @3xl:items-start">
              <Ring score={o.visibility.score} size={180} />
              <div className="text-sm font-semibold">AI visibility score</div>
            </div>
            <div>
              <div className="grid grid-cols-2 gap-5 @3xl:grid-cols-4">
                <Stat value={pct(o.rates.mention)} label="Named in" sub={`${r.totals.valid} valid answers`} />
                <Stat value={pct(o.rates.recommendation)} label="Recommended in" />
                <Stat value={pct(o.rates.citation)} label="Your site cited" />
                <Stat value={o.rank ? `#${o.rank}` : "—"} label="Your rank" sub={o.rank ? `of ${o.of} brands` : "Not named"} accent />
              </div>
              <p className="mt-6 text-[15px] leading-relaxed @3xl:text-[16px]">{r.summary.text}</p>
              <div className="mt-4 rounded-2xl border-l-4 border-accent bg-white p-4">
                <p className="text-[11px] font-bold tracking-wider text-accent uppercase">Biggest opportunity</p>
                <p className="mt-1 text-[14px] leading-relaxed">{r.summary.opportunity}</p>
              </div>
            </div>
          </div>
        </Frame>
      ),
    },
    {
      id: "visibility",
      label: "Visibility score",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Visibility score" title="How visible you are, and what it’s made of." lead="A weighted blend of four measured rates. Rates show 95% confidence intervals.">
          <div className="grid gap-8 @3xl:grid-cols-[220px_1fr]">
            <div>
              <Ring score={o.visibility.score} size={170} />
              <RangeLine s={o.visibility} />
            </div>
            <div className="grid content-start gap-4">
              {(
                [
                  ["Mention rate", o.rates.mention, o.rates.ci.mention, METHOD.visibility.mention],
                  ["Recommendation rate", o.rates.recommendation, o.rates.ci.recommendation, METHOD.visibility.recommendation],
                  ["Own-site citation rate", o.rates.citation, o.rates.ci.citation, METHOD.visibility.citation],
                  ["Prominence", o.rates.prominence, null, METHOD.visibility.prominence],
                ] as const
              ).map(([k, v, ci, w]) => (
                <HBar key={k} value={v} label={`${k} · weight ${Math.round(w * 100)}%`} right={`${pct(v)}${ci ? ` (${Math.round(ci.low * 100)}–${Math.round(ci.high * 100)}%)` : ""}`} />
              ))}
              {engines.length > 1 && (
                <div className="mt-2 grid gap-2 @3xl:grid-cols-3">
                  {engines.map((x) => (
                    <div key={x.e} className="flex items-center gap-2.5 rounded-xl bg-white p-3 text-xs">
                      <EngineLogo engine={x.e} className="size-5" />
                      <span>
                        <b>{ENGINE_LABELS[x.e]}</b>
                        <span className="block text-muted">
                          Named {pct(x.mention)} · rec. {pct(x.rec)}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Frame>
      ),
    },
    {
      id: "prompts",
      label: "Prompt by prompt",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Prompt by prompt" title="How you do on each question." lead={`Each prompt was asked in ${r.config.variations + 1} wordings, ${r.config.runs}× per engine.`}>
          <div className="overflow-hidden rounded-2xl bg-white">
            <table className="w-full text-left text-[13px] @3xl:text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="p-3 font-semibold">Prompt</th>
                  <th className="p-3 font-semibold">Visibility</th>
                  <th className="p-3 font-semibold">Named</th>
                  <th className="p-3 font-semibold">Competition</th>
                  <th className="p-3 font-semibold">Difficulty</th>
                  <th className="hidden p-3 font-semibold @3xl:table-cell">Leader</th>
                </tr>
              </thead>
              <tbody>
                {r.prompts.slice(0, 8).map((p) => (
                  <tr key={p.index} className="border-b border-line align-top last:border-0">
                    <td className="max-w-[420px] p-3 font-semibold">{p.text}</td>
                    <td className="p-3 tabular-nums">{p.visibility.score}</td>
                    <td className="p-3 tabular-nums">{pct(p.rates.mention)}</td>
                    <td className="p-3">
                      <span className="tabular-nums">{p.competition.score}</span> {p.competition.band && <Pill>{p.competition.band}</Pill>}
                    </td>
                    <td className="p-3">
                      <span className="tabular-nums">{p.difficulty.score}</span> <Pill tone={p.difficulty.score >= 65 ? "bad" : p.difficulty.score >= 35 ? "warn" : "good"}>{difficultyLabel(p.difficulty.score)}</Pill>
                    </td>
                    <td className="hidden p-3 text-muted @3xl:table-cell">{p.leaderboard.find((b) => !b.you)?.name ?? "No brand named"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Frame>
      ),
    },
    {
      id: "competition",
      label: "Prompt competition",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Prompt Competition Score" title="How crowded these answers are." lead="How consistently a few brands other than yours own the answers. Our own heuristic, averaged across your prompts.">
          <div className="grid gap-8 @3xl:grid-cols-[240px_1fr]">
            <div>
              <Ring score={o.competition.score} size={170} />
              <RangeLine s={o.competition} />
              <p className="mt-3 font-display text-lg font-bold">{o.competition.band ?? "Too uncertain to name a band"}</p>
            </div>
            <div className="grid content-start gap-2">
              {[...BANDS].reverse().map(([min, band], i, all) => (
                <div key={band} className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm ${o.competition.band === band ? "bg-accent text-white" : "bg-white"}`}>
                  <span className="font-semibold">{band}</span>
                  <span className="tabular-nums opacity-70">
                    {min}–{i < all.length - 1 ? all[i + 1][0] - 1 : 100}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Frame>
      ),
    },
    {
      id: "difficulty",
      label: "Your entry difficulty",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Your AI Entry Difficulty" title={`${difficultyLabel(o.difficulty.score)} for ${r.brand} to break in.`} lead="Built from the factors we could measure for you. Unmeasured factors are left out, not guessed.">
          <div className="grid gap-8 @3xl:grid-cols-[240px_1fr]">
            <div>
              <Ring score={o.difficulty.score} size={170} />
              <RangeLine s={o.difficulty} />
            </div>
            <div className="grid content-start gap-3">
              {o.difficulty.parts.map((p) => (
                <div key={p.id}>
                  {p.value === null ? (
                    <div className="flex justify-between text-sm">
                      <span>{p.label}</span>
                      <Pill>Not measured</Pill>
                    </div>
                  ) : (
                    <HBar value={p.value / 100} label={`${p.label} · ${Math.round(p.weight * 100)}%`} right={p.value} tone="bg-ink/70" />
                  )}
                  <p className="mt-0.5 text-[11px] text-muted">{p.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </Frame>
      ),
    },
    {
      id: "leaderboard",
      label: "Leaderboard",
      render: (n) => {
        const top = r.leaderboard.slice(0, 10);
        if (you && !top.includes(you)) top[top.length - 1] = you;
        return (
          <Frame r={r} n={n} eyebrow="Leaderboard" title={leader ? `${leader.name} leads. Here’s the field.` : "Who AI names for these prompts."} lead="Share of valid answers naming each brand.">
            <div className="grid gap-x-10 gap-y-3 @3xl:grid-cols-2">
              {top.map((b) => (
                <HBar key={b.name} you={b.you} value={b.mentionRate} label={`${r.leaderboard.indexOf(b) + 1}. ${b.name}${b.you ? " (you)" : ""}`} right={`${pct(b.mentionRate)} · rec. ${pct(b.recommendationRate)}`} />
              ))}
            </div>
            {!top.length && <p className="text-muted">No brands were named in these answers.</p>}
          </Frame>
        );
      },
    },
    {
      id: "funnel",
      label: "Visibility funnel",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Visibility funnel" title="Where you drop out." lead="From whether AI can read your site to whether it recommends you. Stages we can’t observe are marked, not estimated.">
          <div className="grid gap-3 @3xl:grid-cols-5">
            {r.funnel.map((s, i) => (
              <div key={s.id} className={`flex flex-col rounded-2xl p-4 ${!s.observable ? "bg-white/60" : s.appeared ? "bg-white" : "bg-white ring-2 ring-bad/30"}`}>
                <span className="font-display text-xs font-bold text-accent">{i + 1}</span>
                <p className="mt-1 font-semibold">{s.label}</p>
                <div className="mt-2">{!s.observable ? <Pill>Not observable</Pill> : s.appeared ? <Pill tone="good">You appear</Pill> : <Pill tone="bad">You don’t appear</Pill>}</div>
                <p className="mt-3 text-[12px] leading-relaxed text-muted">{s.evidence}</p>
                {s.action && s.action !== "—" && <p className="mt-auto pt-3 text-[12px] font-semibold">{s.action}</p>}
              </div>
            ))}
          </div>
        </Frame>
      ),
    },
    {
      id: "evidence",
      label: "Evidence",
      render: (n) => {
        const list = sampleAnswers(r);
        return (
          <Frame r={r} n={n} eyebrow="Evidence" title="What AI actually said." lead="Excerpts from the collected answers. Download “All AI answers” for every answer in full.">
            <div className="grid gap-3 @3xl:grid-cols-3">
              {list.map((a, i) => (
                <div key={i} className="flex flex-col rounded-2xl bg-white p-4">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <EngineLogo engine={a.engine} className="size-4" />
                    {ENGINE_LABELS[a.engine]} · {a.named ? <Pill tone={a.recommended ? "good" : "warn"}>{a.recommended ? "Recommended you" : "Named you"}</Pill> : <Pill>Didn’t name you</Pill>}
                  </div>
                  <p className="mt-2 text-[13px] font-semibold">“{a.prompt}”</p>
                  <p className="mt-2 line-clamp-[10] text-[12px] leading-relaxed text-ink/80">
                    <Mark text={a.text.replace(/\s+/g, " ").slice(0, 700)} names={names} />
                  </p>
                </div>
              ))}
              {!list.length && <p className="text-muted">No valid answers to show.</p>}
            </div>
          </Frame>
        );
      },
    },
    r.citations.total
      ? {
          id: "citations",
          label: "Citations",
          render: (n) => (
            <Frame r={r} n={n} eyebrow="Citation intelligence" title="The sources AI relies on." lead={`${r.citations.total} citations across ${r.citations.unique} domains. Your site: ${r.citations.own}. Competitor sites: ${r.citations.competitor}.`}>
              <div className="grid gap-8 @3xl:grid-cols-[300px_1fr]">
                <div className="grid content-start gap-3">
                  {r.citations.kinds.map((k) => (
                    <HBar key={k.kind} value={k.count / r.citations.total} label={KIND_LABEL[k.kind]} right={k.count} you={k.kind === "own"} />
                  ))}
                </div>
                <div className="overflow-hidden rounded-2xl bg-white">
                  <table className="w-full text-left text-[12px] @3xl:text-[13px]">
                    <thead>
                      <tr className="border-b border-line text-muted">
                        <th className="p-2.5 font-semibold">Source</th>
                        <th className="p-2.5 font-semibold">Cited</th>
                        <th className="p-2.5 font-semibold">With you</th>
                        <th className="p-2.5 font-semibold">Came with</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.citations.sources.slice(0, 8).map((s) => (
                        <tr key={s.url} className="border-b border-line last:border-0">
                          <td className="max-w-[300px] truncate p-2.5">
                            <b>{s.domain}</b> <span className="text-muted">{s.title}</span>
                          </td>
                          <td className="p-2.5 tabular-nums">{s.count}</td>
                          <td className="p-2.5 tabular-nums">{s.withYou}</td>
                          <td className="max-w-[200px] truncate p-2.5 text-muted">{s.competitors.slice(0, 2).join(", ") || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Frame>
          ),
        }
      : null,
    {
      id: "gaps",
      label: "Competitive gaps",
      render: (n) => {
        return (
          <Frame r={r} n={n} eyebrow="Competitive gap analysis" title={leader ? "You vs the leader on your core prompt." : "You vs the field."} lead="Measured side by side. Where we say why a difference may matter, it’s marked as a hypothesis.">
            <div className="overflow-hidden rounded-2xl bg-white">
              <table className="w-full text-left text-[12px] @3xl:text-[13px]">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="p-2.5 font-semibold">Aspect</th>
                    <th className="p-2.5 font-semibold text-accent">{r.brand}</th>
                    <th className="p-2.5 font-semibold">Leader</th>
                    <th className="p-2.5 font-semibold">Why it may matter</th>
                  </tr>
                </thead>
                <tbody>
                  {r.gaps.map((g) => {
                    const hyp = g.note.startsWith("Hypothesis:");
                    return (
                      <tr key={g.aspect} className="border-b border-line align-top last:border-0">
                        <td className="p-2.5 font-semibold">{g.aspect}</td>
                        <td className="p-2.5">{g.you}</td>
                        <td className="p-2.5">{g.leader}</td>
                        <td className="p-2.5 text-muted">
                          <Pill tone={hyp ? "warn" : "good"}>{hyp ? "Hypothesis" : "Observed"}</Pill> {g.note.replace(/^Hypothesis:\s*/, "")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Frame>
        );
      },
    },
    {
      id: "technical",
      label: "Technical",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Technical" title={r.technical.read ? (failedChecks.length ? `${failedChecks.length} technical issue${failedChecks.length === 1 ? "" : "s"} to fix.` : "AI can read your site.") : "We couldn’t read your site."} lead={r.technical.read ? `${r.technical.checks.length - failedChecks.length} of ${r.technical.checks.length} checks passed.` : r.technical.error}>
          <div className="grid gap-6 @3xl:grid-cols-[1fr_1fr]">
            <div className="grid content-start gap-2">
              {(failedChecks.length ? failedChecks : r.technical.checks).slice(0, 6).map((c) => (
                <div key={c.title} className="flex gap-3 rounded-xl bg-white p-3 text-[13px]">
                  <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${c.ok ? "bg-good" : "bg-bad"}`}>{c.ok ? "✓" : "!"}</span>
                  <span>
                    <b>{c.title}</b>
                    <span className="block text-muted">{c.detail}</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="grid content-start gap-1.5">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">AI crawlers (robots.txt)</p>
              {r.technical.crawlers.map((c) => (
                <div key={c.bot} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[13px]">
                  <span>
                    <b>{c.bot}</b> <span className="text-muted">· {c.owner} · {c.purpose === "user" ? "user request" : c.purpose}</span>
                  </span>
                  {c.allowed === null ? <Pill>Unknown</Pill> : c.allowed ? <Pill tone="good">Allowed</Pill> : <Pill tone={c.purpose === "training" ? "warn" : "bad"}>Blocked</Pill>}
                </div>
              ))}
            </div>
          </div>
        </Frame>
      ),
    },
    {
      id: "matrix",
      label: "Opportunities",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Opportunity matrix" title="Where to play next." lead="Your measured prompts by competition and your visibility. Related prompts weren’t measured: their relevance is an assumption.">
          <div className="grid gap-6 @3xl:h-full @3xl:grid-cols-[1fr_1fr]">
            <div className="relative aspect-[4/3] rounded-2xl bg-white @3xl:aspect-auto @3xl:h-full">
              <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 text-[10px] font-semibold text-muted">
                <span className="p-2.5">Strong, crowded: defend</span>
                <span className="p-2.5 text-right">Strong, open: expand</span>
                <span className="self-end p-2.5">Weak, crowded: long-term</span>
                <span className="self-end p-2.5 text-right">Weak, open: quick win</span>
              </div>
              <div className="absolute top-1/2 right-3 left-3 h-px bg-black/10" />
              <div className="absolute top-3 bottom-3 left-1/2 w-px bg-black/10" />
              {r.prompts.map((p) => (
                <span key={p.index} title={p.text} className="absolute grid size-7 -translate-x-1/2 translate-y-1/2 place-items-center rounded-full bg-accent text-xs font-bold text-white shadow" style={{ left: `${10 + (100 - p.competition.score) * 0.8}%`, bottom: `${10 + p.visibility.score * 0.8}%` }}>
                  {p.index + 1}
                </span>
              ))}
            </div>
            <div className="grid content-start gap-2">
              {r.related.slice(0, 5).map((x) => (
                <div key={x.text} className="rounded-xl bg-white p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-semibold">{x.text}</p>
                    <Pill>Assumed {x.relevance}/5</Pill>
                  </div>
                  <p className="mt-0.5 text-[12px] text-muted">{x.note}</p>
                  <Link href={`/geo-rank-tracker?prompt=${encodeURIComponent(x.text)}#check`} className="text-[12px] font-bold text-accent hover:underline print:hidden">
                    Check this prompt →
                  </Link>
                </div>
              ))}
              {!r.related.length && (
                <ol className="grid gap-1 text-[13px] text-muted">
                  {r.prompts.map((p) => (
                    <li key={p.index}>
                      <b className="text-accent">{p.index + 1}</b> {p.text}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </Frame>
      ),
    },
    r.content.length
      ? {
          id: "content",
          label: "Content opportunities",
          render: (n) => (
            <Frame r={r} n={n} eyebrow="Content opportunities" title="Pages worth creating." lead="Each tied to evidence from the answers. Download “Content briefs” for the full outlines.">
              <div className="grid gap-3 @3xl:grid-cols-3">
                {r.content.slice(0, 3).map((c) => (
                  <div key={c.title} className="flex flex-col rounded-2xl bg-white p-4">
                    <div className="flex flex-wrap gap-1">
                      <Pill tone={PRIORITY[c.priority]}>{c.priority}</Pill>
                      <Pill>{c.format}</Pill>
                    </div>
                    <p className="mt-2 font-display text-[15px] leading-snug font-bold">{c.title}</p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{c.evidence}</p>
                    <ul className="mt-2 list-disc pl-4 text-[12px] leading-relaxed">
                      {c.headings.slice(0, 4).map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Frame>
          ),
        }
      : null,
    r.authority.length
      ? {
          id: "authority",
          label: "Authority & outreach",
          render: (n) => (
            <Frame r={r} n={n} eyebrow="Authority & outreach" title="Sites that vouch for your competitors." lead="Third-party pages cited with competitors but rarely with you.">
              <div className="grid gap-2.5 @3xl:grid-cols-2">
                {r.authority.slice(0, 6).map((a, i) => (
                  <div key={a.url} className="rounded-2xl bg-white p-3.5">
                    <div className="flex items-center gap-2">
                      <b className="text-[14px]">{a.domain}</b>
                      <Pill>{KIND_LABEL[a.kind]}</Pill>
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed">{a.reason}</p>
                    <p className="text-[12px] text-muted">{a.approach}</p>
                    <OutreachDraft token={token} index={i} />
                  </div>
                ))}
              </div>
            </Frame>
          ),
        }
      : null,
    {
      id: "actions",
      label: "Action plan",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Action plan" title="What to do, in order.">
          <div className="grid gap-4 @3xl:grid-cols-3">
            {(
              [
                ["immediate", "Do now"],
                ["short", "Next 30 days"],
                ["long", "Next 90 days"],
              ] as const
            ).map(([g, label]) => (
              <div key={g}>
                <p className="font-display text-lg font-bold">{label}</p>
                <div className="mt-2 grid gap-2">
                  {r.actions
                    .filter((a) => a.group === g)
                    .slice(0, 4)
                    .map((a) => (
                      <div key={a.title} className="rounded-xl bg-white p-3">
                        <p className="text-[13px] leading-snug font-semibold">{a.title}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <Pill tone={PRIORITY[a.priority]}>{a.priority}</Pill>
                          <Pill>{a.effort} effort</Pill>
                          <Pill>{a.owner}</Pill>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </Frame>
      ),
    },
    {
      id: "method",
      label: "Methodology",
      render: (n) => (
        <Frame r={r} n={n} eyebrow="Methodology" title="How we measured this." lead={`Methodology ${r.methodology}. These scores are Visibloom’s summaries of the collected answers, not metrics any AI provider uses.`}>
          <div className="grid gap-6 @3xl:grid-cols-[1.2fr_1fr]">
            <dl className="grid content-start gap-2 text-[12px] leading-relaxed">
              {[
                ["Valid answer", "No error, and an answer we could score. Errors and empty answers are counted but left out of the rates."],
                ["Visibility score", "100 × (0.40 mention + 0.30 recommendation + 0.15 own-site citation + 0.15 prominence)."],
                ["Prominence", "1 ÷ list position; 0.5 when named outside a list; 0 when absent."],
                ["Prompt competition", "Consistency, share and concentration of the top brands, source concentration and stability across wordings, scaled by how often any brand is named."],
                ["Ranges", "95% Wilson intervals for rates; 80% bootstrap ranges for scores."],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-muted">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="grid content-start gap-2 text-[12px]">
              {r.environment.map((e) => (
                <div key={e.engine} className="rounded-xl bg-white p-3">
                  <p className="font-semibold">
                    {ENGINE_LABELS[e.engine]}
                    {e.model ? <span className="font-normal text-muted"> · {e.model}</span> : null}
                  </p>
                  <p className="text-muted">{e.via}</p>
                  <p className="text-muted">{e.location}</p>
                </div>
              ))}
              <p className="text-muted">
                {r.totals.responses} answers collected, {r.totals.valid} valid. {r.environment[0]?.limits}
              </p>
            </div>
          </div>
        </Frame>
      ),
    },
    {
      id: "close",
      label: "Next steps",
      render: (n) => (
        <Frame r={r} n={n} dark eyebrow="Keep tracking" title="One check shows where you stand. Continuous tracking shows where you’re going.">
          <div className="grid h-full gap-6 @3xl:grid-cols-[1fr_300px] @3xl:items-end">
            <div>
              <p className="max-w-[56ch] text-[15px] leading-relaxed text-white/70">AI answers shift from week to week. Visibloom re-asks your prompts on a schedule across ChatGPT, Google AI Overviews, AI Mode, Gemini, Perplexity and Claude, then helps you fix what’s holding you back.</p>
              <div className="mt-6 flex flex-wrap gap-3 print:hidden">
                <Link href="/plans" className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold hover:bg-accent2">
                  Track this prompt with Visibloom
                </Link>
                <Link href="/free-ai-audit" className="inline-flex h-11 items-center rounded-full bg-white/10 px-5 text-sm font-semibold hover:bg-white/20">
                  Generate my complete AI visibility report
                </Link>
                <Link href="/geo-rank-tracker#check" className="inline-flex h-11 items-center rounded-full bg-white/10 px-5 text-sm font-semibold hover:bg-white/20">
                  Explore more prompt opportunities
                </Link>
              </div>
              <p className="mt-6 hidden text-sm text-white/60 print:block">Track your prompts at visibloom.ai/plans</p>
              <div className="mt-8">
                <Logo tone="light" size="sm" />
              </div>
            </div>
            <div className="hidden h-[260px] @3xl:block">
              <BloomMascot mood="high" openness={0.9} className="size-full" />
            </div>
          </div>
        </Frame>
      ),
    },
  ];
  return slides.filter((s): s is GeoSlide => Boolean(s));
}
