"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { KIND_LABEL } from "@/lib/report/metrics";
import { ENGINE_LABELS, type EngineId } from "@/lib/scan/types";
import { BANDS, METHOD, difficultyLabel } from "@/lib/geo/metrics";
import type { Action, BrandRow, GeoAnswer, GeoResult, Scored } from "@/lib/geo/types";

// The GEO Rank Tracker report, sections A–O. Every number is computed from the
// answers listed in the evidence explorer (section G).

const pct = (x: number) => `${Math.round(x * 100)}%`;
const range01 = (r: { low: number; high: number }) => `${Math.round(r.low * 100)}–${Math.round(r.high * 100)}%`;
const SECTIONS: [string, string][] = [
  ["overview", "Overview"],
  ["visibility", "Visibility score"],
  ["competition", "Prompt competition"],
  ["difficulty", "Your entry difficulty"],
  ["leaderboard", "Leaderboard"],
  ["funnel", "Visibility funnel"],
  ["evidence", "Evidence"],
  ["citations", "Citations"],
  ["gaps", "Competitive gaps"],
  ["technical", "Technical"],
  ["related", "Related prompts"],
  ["content", "Content opportunities"],
  ["authority", "Authority & outreach"],
  ["actions", "Action plan"],
  ["method", "Methodology"],
];

function Section({ id, letter, title, lead, children }: { id: string; letter: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-[28px] bg-white p-6 sm:p-8">
      <p className="font-display text-xs font-bold tracking-[.18em] text-accent uppercase">{letter}</p>
      <h2 className="mt-1 font-display text-[26px] leading-tight font-bold sm:text-[30px]">{title}</h2>
      {lead && <p className="mt-2 max-w-[70ch] text-[15px] leading-relaxed text-muted">{lead}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "good" | "warn" | "bad" | "muted" | "accent" }) {
  const c = { good: "bg-good/10 text-good", warn: "bg-warn/10 text-warn", bad: "bg-bad/10 text-bad", muted: "bg-cream2 text-muted", accent: "bg-accent/10 text-accent" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>{children}</span>;
}

function Bar({ value, tone = "bg-accent" }: { value: number; tone?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-cream2">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

function Gauge({ s, label, sub }: { s: Scored; label: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-cream2 p-5">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1 font-display text-5xl font-bold tabular-nums">
        {s.score}
        <span className="text-lg text-muted">/100</span>
      </p>
      <div className="relative mt-3 h-2 rounded-full bg-white">
        <div className="absolute h-full rounded-full bg-accent/30" style={{ left: `${s.range.low}%`, width: `${Math.max(1, s.range.high - s.range.low)}%` }} />
        <div className="absolute -top-1 h-4 w-1 rounded bg-accent" style={{ left: `calc(${s.score}% - 2px)` }} />
      </div>
      <p className="mt-2 text-xs text-muted">
        Likely range {s.range.low}–{s.range.high}
        {s.lowConfidence ? " · low confidence (few valid answers)" : ""}
      </p>
      {sub && <p className="mt-2 text-sm font-semibold">{sub}</p>}
    </div>
  );
}

function Highlight({ text, names }: { text: string; names: string[] }) {
  const terms = names.filter((n) => n.length > 2).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(${terms.join("|")})`, "gi");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-accent/20 px-0.5 text-ink">
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Leaderboard({ rows }: { rows: BrandRow[] }) {
  type Key = "mentionRate" | "recommendationRate" | "citationRate" | "avgPosition" | "share";
  const [key, setKey] = useState<Key>("mentionRate");
  const sorted = useMemo(
    () => [...rows].sort((a, b) => (key === "avgPosition" ? (a.avgPosition ?? 99) - (b.avgPosition ?? 99) : (b[key] as number) - (a[key] as number))),
    [rows, key],
  );
  const cols: [Key, string][] = [
    ["mentionRate", "Mentioned"],
    ["recommendationRate", "Recommended"],
    ["citationRate", "Own site cited"],
    ["avgPosition", "Avg. position"],
    ["share", "Share of voice"],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-muted">
            <th className="py-3 pr-3 font-semibold">#</th>
            <th className="py-3 pr-3 font-semibold">Brand</th>
            {cols.map(([k, l]) => (
              <th key={k} className="py-3 pr-3 font-semibold">
                <button type="button" onClick={() => setKey(k)} className={`hover:text-accent ${key === k ? "text-accent" : ""}`}>
                  {l}
                  {key === k ? " ↓" : ""}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((b, i) => (
            <tr key={b.name} className={`border-b border-line last:border-0 ${b.you ? "bg-accent/5 font-semibold" : ""}`}>
              <td className="py-3 pr-3 text-muted tabular-nums">{i + 1}</td>
              <td className="py-3 pr-3">
                {b.name} {b.you && <Pill tone="accent">You</Pill>}
                {b.domain && <span className="block text-xs font-normal text-muted">{b.domain}</span>}
              </td>
              <td className="py-3 pr-3 tabular-nums">{pct(b.mentionRate)}</td>
              <td className="py-3 pr-3 tabular-nums">{pct(b.recommendationRate)}</td>
              <td className="py-3 pr-3 tabular-nums">{b.domain ? pct(b.citationRate) : "—"}</td>
              <td className="py-3 pr-3 tabular-nums">{b.avgPosition ? b.avgPosition.toFixed(1) : "—"}</td>
              <td className="py-3 pr-3 tabular-nums">{pct(b.share)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BoardByPrompt({ r }: { r: GeoResult }) {
  const [p, setP] = useState("all");
  const rows = p === "all" ? r.leaderboard : (r.prompts[Number(p)]?.leaderboard ?? []);
  return (
    <div>
      {r.prompts.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {[["all", "All prompts"], ...r.prompts.map((x) => [String(x.index), x.text] as [string, string])].map(([id, label]) => (
            <button key={id} type="button" onClick={() => setP(id)} className={`max-w-[320px] truncate rounded-full px-3.5 py-2 text-sm font-semibold ${p === id ? "bg-ink text-white" : "bg-cream2 hover:text-accent"}`}>
              {label}
            </button>
          ))}
        </div>
      )}
      <Leaderboard rows={rows} />
    </div>
  );
}

function Evidence({ r }: { r: GeoResult }) {
  const [engine, setEngine] = useState("all");
  const [prompt, setPrompt] = useState("all");
  const [named, setNamed] = useState("all");
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(12);
  const list = r.answers.filter(
    (a) => (engine === "all" || a.engine === engine) && (prompt === "all" || String(a.promptIndex) === prompt) && (named === "all" || (named === "yes" ? a.named : named === "no" ? !a.named && !a.error && !a.noAnswer : Boolean(a.error || a.noAnswer))),
  );
  const names = [r.brand, ...r.leaderboard.filter((b) => !b.you).slice(0, 6).map((b) => b.name)];
  const sel = "h-10 rounded-full border border-black/10 bg-cream2 px-3 text-sm";
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <select value={engine} onChange={(e) => setEngine(e.target.value)} className={sel} aria-label="Engine">
          <option value="all">All engines</option>
          {r.config.engines.map((e) => (
            <option key={e} value={e}>
              {ENGINE_LABELS[e]}
            </option>
          ))}
        </select>
        <select value={prompt} onChange={(e) => setPrompt(e.target.value)} className={`${sel} max-w-[260px]`} aria-label="Prompt">
          <option value="all">All prompts</option>
          {r.config.prompts.map((p, i) => (
            <option key={i} value={i}>
              {p}
            </option>
          ))}
        </select>
        <select value={named} onChange={(e) => setNamed(e.target.value)} className={sel} aria-label="Result">
          <option value="all">All answers</option>
          <option value="yes">Named you</option>
          <option value="no">Didn’t name you</option>
          <option value="err">No answer or error</option>
        </select>
        <span className="self-center text-sm text-muted">{list.length} answers</span>
      </div>
      <div className="mt-4 grid gap-2">
        {list.slice(0, limit).map((a, i) => (
          <AnswerCard key={`${a.engine}-${a.promptIndex}-${a.variant}-${a.run}`} a={a} names={names} open={open === i} toggle={() => setOpen(open === i ? null : i)} />
        ))}
      </div>
      {list.length > limit && (
        <button type="button" onClick={() => setLimit(limit + 24)} className="mt-4 text-sm font-semibold text-accent hover:underline">
          Show more answers
        </button>
      )}
    </div>
  );
}

function AnswerCard({ a, names, open, toggle }: { a: GeoAnswer; names: string[]; open: boolean; toggle: () => void }) {
  const status = a.error ? <Pill tone="bad">Error</Pill> : a.noAnswer ? <Pill>No AI answer</Pill> : a.recommended ? <Pill tone="good">Recommended you</Pill> : a.named ? <Pill tone="warn">Named you</Pill> : <Pill>Didn’t name you</Pill>;
  return (
    <div className="rounded-2xl border border-line">
      <button type="button" onClick={toggle} className="flex w-full items-center gap-3 p-4 text-left">
        <EngineLogo engine={a.engine} className="size-5 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{a.prompt}</span>
          <span className="text-xs text-muted">
            {ENGINE_LABELS[a.engine]} · wording {a.variant + 1} · ask {a.run + 1}
            {a.position ? ` · position ${a.position}` : ""}
            {a.sentiment ? ` · ${a.sentiment}` : ""}
          </span>
        </span>
        {status}
      </button>
      {open && (
        <div className="border-t border-line p-4 text-sm leading-relaxed">
          {a.error ? (
            <p className="text-bad">The engine returned an error: {a.error}</p>
          ) : a.noAnswer ? (
            <p className="text-muted">No AI answer was shown for this search (for Google, no AI Overview appeared; elsewhere, the AI asked a clarifying question).</p>
          ) : (
            <p className="whitespace-pre-wrap text-ink/85">
              <Highlight text={a.text} names={names} />
            </p>
          )}
          {a.citations.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-muted">Sources cited</p>
              <ul className="mt-1 grid gap-1">
                {a.citations.slice(0, 10).map((c, i) => (
                  <li key={i} className="truncate text-xs">
                    <a href={c.url} target="_blank" rel="nofollow noopener noreferrer" className="text-accent hover:underline">
                      {c.title || c.url}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-3 text-xs text-muted">
            {a.model ? `Model: ${a.model} · ` : ""}Collected {new Date(a.at).toLocaleString()} · Read by {a.judgedBy === "ai" ? "the AI reader" : "name matching (AI reader unavailable)"}
          </p>
        </div>
      )}
    </div>
  );
}

function Matrix({ r }: { r: GeoResult }) {
  return (
    <div className="relative aspect-[2/1] w-full rounded-2xl bg-cream2">
      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 text-[11px] font-semibold text-muted">
        <span className="p-3">Strong, crowded: defend</span>
        <span className="p-3 text-right">Strong, open: expand</span>
        <span className="self-end p-3">Weak, crowded: long-term</span>
        <span className="self-end p-3 text-right">Weak, open: quick win</span>
      </div>
      <div className="absolute top-1/2 right-4 left-4 h-px bg-black/10" />
      <div className="absolute top-4 bottom-4 left-1/2 w-px bg-black/10" />
      {r.prompts.map((p) => (
        <div
          key={p.index}
          className="absolute -translate-x-1/2 translate-y-1/2"
          style={{ left: `${8 + (100 - p.competition.score) * 0.84}%`, bottom: `${8 + p.visibility.score * 0.84}%` }}
          title={`${p.text}: visibility ${p.visibility.score}, competition ${p.competition.score}`}
        >
          <span className="grid size-7 place-items-center rounded-full bg-accent text-xs font-bold text-white shadow">{p.index + 1}</span>
        </div>
      ))}
      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] text-muted">← more competition · less competition →</span>
      <span className="absolute top-1/2 left-1 -translate-y-1/2 -rotate-90 text-[10px] text-muted">your visibility</span>
    </div>
  );
}

function OutreachButton({ token, index }: { token?: string; index: number }) {
  const [state, setState] = useState<{ busy?: boolean; subject?: string; body?: string; error?: string }>({});
  if (!token) return <p className="text-xs text-muted">Outreach drafts are written for real reports.</p>;
  const go = async () => {
    setState({ busy: true });
    const res = await fetch(`/api/geo/${token}/outreach`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ index }) });
    const d = (await res.json().catch(() => ({}))) as { subject?: string; body?: string; error?: string };
    setState(res.ok ? d : { error: d.error ?? "We couldn’t write a draft just now." });
  };
  if (state.body)
    return (
      <div className="mt-3 rounded-2xl bg-cream2 p-4 text-sm">
        <p className="font-semibold">Subject: {state.subject}</p>
        <p className="mt-2 whitespace-pre-wrap text-ink/85">{state.body}</p>
        <button type="button" onClick={() => navigator.clipboard?.writeText(`Subject: ${state.subject}\n\n${state.body}`)} className="mt-3 text-xs font-semibold text-accent hover:underline">
          Copy draft
        </button>
        <p className="mt-2 text-xs text-muted">A draft for you to edit and send yourself. Visibloom doesn’t send it.</p>
      </div>
    );
  return (
    <div className="mt-3">
      <button type="button" onClick={go} disabled={state.busy} className="text-sm font-semibold text-accent hover:underline disabled:opacity-60">
        {state.busy ? "Writing…" : "Draft an outreach email"}
      </button>
      {state.error && <p className="mt-1 text-xs text-bad">{state.error}</p>}
    </div>
  );
}

function ActionPlan({ actions, storeKey }: { actions: Action[]; storeKey: string }) {
  const [status, setStatus] = useState<Record<number, string>>({});
  useEffect(() => {
    try {
      setStatus(JSON.parse(localStorage.getItem(storeKey) ?? "{}"));
    } catch {}
  }, [storeKey]);
  const set = (i: number, v: string) => {
    const next = { ...status, [i]: v };
    setStatus(next);
    try {
      localStorage.setItem(storeKey, JSON.stringify(next));
    } catch {}
  };
  const groups: [Action["group"], string][] = [
    ["immediate", "Do now"],
    ["short", "Next 30 days"],
    ["long", "Next 90 days"],
  ];
  return (
    <div className="grid gap-6">
      {groups.map(([g, label]) => {
        const items = actions.map((a, i) => [a, i] as const).filter(([a]) => a.group === g);
        if (!items.length) return null;
        return (
          <div key={g}>
            <h3 className="font-display text-lg font-bold">{label}</h3>
            <div className="mt-3 grid gap-2">
              {items.map(([a, i]) => (
                <div key={i} className={`flex flex-wrap items-start gap-3 rounded-2xl border border-line p-4 ${status[i] === "done" ? "opacity-60" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{a.title}</p>
                    <p className="mt-1 text-sm text-muted">{a.evidence}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Pill tone={a.priority === "high" ? "bad" : a.priority === "medium" ? "warn" : "muted"}>{a.priority} priority</Pill>
                      <Pill>{a.effort} effort</Pill>
                      <Pill>{a.area}</Pill>
                      <Pill>{a.owner}</Pill>
                    </div>
                  </div>
                  <select value={status[i] ?? "todo"} onChange={(e) => set(i, e.target.value)} aria-label="Status" className="h-9 rounded-full border border-black/10 bg-cream2 px-3 text-sm">
                    <option value="todo">To do</option>
                    <option value="doing">In progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <p className="text-xs text-muted">Status is saved in this browser only.</p>
    </div>
  );
}

export function GeoReport({ r, token }: { r: GeoResult; token?: string }) {
  const o = r.overall;
  const leader = r.leaderboard.find((b) => !b.you);
  const byEngine = r.config.engines.map((e) => {
    const v = r.answers.filter((a) => a.engine === e && !a.error && !a.noAnswer);
    return { e, n: v.length, mention: v.length ? v.filter((a) => a.named).length / v.length : 0, rec: v.length ? v.filter((a) => a.recommended).length / v.length : 0 };
  });
  const [brief, setBrief] = useState<number | null>(null);

  return (
    <div className="mx-auto grid max-w-[1180px] gap-8 px-5 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav aria-label="Report sections" className="sticky top-6 grid gap-0.5 text-sm">
          {SECTIONS.map(([id, label], i) => (
            <a key={id} href={`#${id}`} className="flex gap-2 rounded-lg px-2 py-1.5 text-ink/75 hover:bg-white hover:text-accent">
              <span className="w-4 font-display text-xs font-bold text-accent">{String.fromCharCode(65 + i)}</span>
              {label}
            </a>
          ))}
        </nav>
      </aside>

      <div className="grid min-w-0 gap-6">
        {/* A */}
        <Section id="overview" letter="A · Overview" title={`AI search visibility for ${r.brand}`}>
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              ["Visibility score", `${o.visibility.score}/100`],
              ["Named in", pct(o.rates.mention)],
              ["Your rank", o.rank ? `#${o.rank} of ${o.of}` : "Not named"],
              ["Valid answers", `${r.totals.valid} of ${r.totals.responses}`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-cream2 p-4">
                <p className="text-xs font-semibold text-muted">{k}</p>
                <p className="mt-1 font-display text-2xl font-bold">{v}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[17px] leading-relaxed">{r.summary.text}</p>
          <div className="mt-4 rounded-2xl border-l-4 border-accent bg-cream2 p-4">
            <p className="text-xs font-bold tracking-wider text-accent uppercase">Biggest opportunity</p>
            <p className="mt-1 text-[15px] leading-relaxed">{r.summary.opportunity}</p>
          </div>
          <dl className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="inline font-semibold">Website: </dt>
              <dd className="inline text-muted">{r.domain}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Measured: </dt>
              <dd className="inline text-muted">{new Date(r.createdAt).toLocaleDateString(undefined, { dateStyle: "long" })}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Engines: </dt>
              <dd className="inline text-muted">{r.config.engines.map((e) => ENGINE_LABELS[e]).join(", ")}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Market: </dt>
              <dd className="inline text-muted">
                {r.config.country}, {r.config.language}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="inline font-semibold">Sample: </dt>
              <dd className="inline text-muted">
                {r.totals.prompts} prompt{r.totals.prompts === 1 ? "" : "s"}, {r.totals.wordings} wordings, each asked {r.config.runs}× per engine. {r.totals.failed ? `${r.totals.failed} errors and ` : ""}
                {r.totals.noAnswer} without an AI answer were left out of the rates.
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">Summary written {r.summary.by === "ai" ? "by AI from the measured evidence only" : "from the measured numbers"}.</p>
        </Section>

        {/* B */}
        <Section id="visibility" letter="B · Visibility score" title="How visible you are" lead="A weighted blend of four measured rates. Higher is better.">
          <div className="grid gap-4 md:grid-cols-[260px_1fr]">
            <Gauge s={o.visibility} label="AI visibility score" />
            <div className="grid gap-4">
              {[
                ["Mention rate", o.rates.mention, o.rates.ci.mention, METHOD.visibility.mention],
                ["Recommendation rate", o.rates.recommendation, o.rates.ci.recommendation, METHOD.visibility.recommendation],
                ["Own-site citation rate", o.rates.citation, o.rates.ci.citation, METHOD.visibility.citation],
                ["Prominence", o.rates.prominence, null, METHOD.visibility.prominence],
              ].map(([k, v, ci, w]) => (
                <div key={k as string}>
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">
                      {k as string} <span className="font-normal text-muted">· weight {Math.round((w as number) * 100)}%</span>
                    </span>
                    <span className="tabular-nums">
                      {pct(v as number)}
                      {ci ? <span className="text-muted"> (95% CI {range01(ci as { low: number; high: number })})</span> : null}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Bar value={(v as number) * 100} />
                  </div>
                </div>
              ))}
              {o.rates.avgPosition && <p className="text-sm text-muted">Average position when listed: {o.rates.avgPosition.toFixed(1)}</p>}
            </div>
          </div>
          {byEngine.length > 1 && (
            <div className="mt-6 grid gap-2 sm:grid-cols-3">
              {byEngine.map((x) => (
                <div key={x.e} className="flex items-center gap-3 rounded-2xl bg-cream2 p-4">
                  <EngineLogo engine={x.e} className="size-6" />
                  <div className="text-sm">
                    <p className="font-semibold">{ENGINE_LABELS[x.e as EngineId]}</p>
                    <p className="text-muted">
                      Named {pct(x.mention)} · recommended {pct(x.rec)} · {x.n} answers
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {r.prompts.length > 1 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="py-2 pr-3 font-semibold">Prompt</th>
                    <th className="py-2 pr-3 font-semibold">Visibility</th>
                    <th className="py-2 pr-3 font-semibold">Named</th>
                    <th className="py-2 pr-3 font-semibold">Competition</th>
                    <th className="py-2 font-semibold">Difficulty</th>
                  </tr>
                </thead>
                <tbody>
                  {r.prompts.map((p) => (
                    <tr key={p.index} className="border-b border-line last:border-0">
                      <td className="py-3 pr-3 font-semibold">{p.text}</td>
                      <td className="py-3 pr-3 tabular-nums">{p.visibility.score}</td>
                      <td className="py-3 pr-3 tabular-nums">{pct(p.rates.mention)}</td>
                      <td className="py-3 pr-3 tabular-nums">{p.competition.score}</td>
                      <td className="py-3 tabular-nums">{p.difficulty.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        {/* C */}
        <Section id="competition" letter="C · Prompt Competition Score" title="How crowded these answers are" lead="How consistently a few brands other than yours own these answers. It’s a heuristic of ours, not a metric any AI provider uses.">
          <div className="grid gap-4 md:grid-cols-[260px_1fr]">
            <Gauge s={o.competition} label="Prompt competition" sub={o.competition.band ?? "Too uncertain to name a band"} />
            <div className="grid content-start gap-2">
              {[...BANDS].reverse().map(([min, band], i, all) => (
                <div key={band} className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-sm ${o.competition.band === band ? "bg-accent/10 font-semibold text-accent" : "bg-cream2"}`}>
                  <span>{band}</span>
                  <span className="tabular-nums text-muted">
                    {min}–{i < all.length - 1 ? all[i + 1][0] - 1 : 100}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* D */}
        <Section id="difficulty" letter="D · Your AI Entry Difficulty" title={`${difficultyLabel(o.difficulty.score)} for ${r.brand}`} lead="How hard it is likely to be for you specifically to get named, from the parts we could measure. Unmeasured parts are left out, not guessed.">
          <div className="grid gap-4 md:grid-cols-[260px_1fr]">
            <Gauge s={o.difficulty} label="Entry difficulty" sub={difficultyLabel(o.difficulty.score)} />
            <div className="grid content-start gap-4">
              {o.difficulty.parts.map((p) => (
                <div key={p.id}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold">
                      {p.label} <span className="font-normal text-muted">· weight {Math.round(p.weight * 100)}%</span>
                    </span>
                    <span className="tabular-nums">{p.value === null ? <Pill>Not measured</Pill> : p.value}</span>
                  </div>
                  {p.value !== null && (
                    <div className="mt-1.5">
                      <Bar value={p.value} tone="bg-ink/70" />
                    </div>
                  )}
                  <p className="mt-1 text-xs text-muted">{p.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* E */}
        <Section id="leaderboard" letter="E · Leaderboard" title="Who AI names for these prompts" lead="Every brand named across the valid answers. Click a column to sort.">
          <BoardByPrompt r={r} />
        </Section>

        {/* F */}
        <Section id="funnel" letter="F · Visibility funnel" title="Where you drop out" lead="From whether AI can read your site, to whether it recommends you. Stages we can’t observe are marked, not estimated.">
          <div className="grid gap-2">
            {r.funnel.map((s, i) => (
              <div key={s.id} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-[180px_1fr]">
                <div>
                  <p className="text-xs font-bold text-accent">{i + 1}</p>
                  <p className="font-semibold">{s.label}</p>
                  <div className="mt-1">{!s.observable ? <Pill>Not observable</Pill> : s.appeared ? <Pill tone="good">You appear</Pill> : <Pill tone="bad">You don’t appear</Pill>}</div>
                </div>
                <div className="text-sm leading-relaxed">
                  <p>{s.evidence}</p>
                  {s.competitors.length > 0 && <p className="mt-1 text-muted">Competitors present: {s.competitors.join(", ")}</p>}
                  {s.gap && <p className="mt-1 text-muted">Gap: {s.gap}</p>}
                  {s.action && s.action !== "—" && <p className="mt-1 font-semibold">{s.action}</p>}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* G */}
        <Section id="evidence" letter="G · Evidence explorer" title="Every answer we collected" lead="The raw answers behind every number in this report. Your name and the leading competitors are highlighted.">
          <Evidence r={r} />
        </Section>

        {/* H */}
        <Section id="citations" letter="H · Citation intelligence" title="The sources AI relies on" lead="Pages the engines cited in their answers, and whether those answers named you.">
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              ["Citations", r.citations.total],
              ["Unique domains", r.citations.unique],
              ["Your site", r.citations.own],
              ["Competitor sites", r.citations.competitor],
            ].map(([k, v]) => (
              <div key={k as string} className="rounded-2xl bg-cream2 p-4">
                <p className="text-xs font-semibold text-muted">{k}</p>
                <p className="mt-1 font-display text-2xl font-bold">{v}</p>
              </div>
            ))}
          </div>
          {r.citations.total === 0 ? (
            <p className="mt-6 text-sm text-muted">The engines measured here returned no citations for these prompts.</p>
          ) : (
            <>
              <div className="mt-6 grid gap-3">
                {r.citations.kinds.map((k) => (
                  <div key={k.kind} className="grid grid-cols-[170px_1fr_40px] items-center gap-3 text-sm">
                    <span>{KIND_LABEL[k.kind]}</span>
                    <Bar value={(k.count / r.citations.total) * 100} />
                    <span className="text-right tabular-nums">{k.count}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-muted">
                      <th className="py-2 pr-3 font-semibold">Source</th>
                      <th className="py-2 pr-3 font-semibold">Type</th>
                      <th className="py-2 pr-3 font-semibold">Cited</th>
                      <th className="py-2 pr-3 font-semibold">With you</th>
                      <th className="py-2 font-semibold">Brands it came with</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.citations.sources.slice(0, 15).map((s) => (
                      <tr key={s.url} className="border-b border-line align-top last:border-0">
                        <td className="max-w-[280px] py-3 pr-3">
                          <a href={s.url} target="_blank" rel="nofollow noopener noreferrer" className="block truncate font-semibold text-accent hover:underline">
                            {s.title || s.url}
                          </a>
                          <span className="text-xs text-muted">{s.domain}</span>
                        </td>
                        <td className="py-3 pr-3">{KIND_LABEL[s.kind]}</td>
                        <td className="py-3 pr-3 tabular-nums">{s.count}</td>
                        <td className="py-3 pr-3 tabular-nums">{s.withYou}</td>
                        <td className="py-3 text-muted">{s.competitors.slice(0, 3).join(", ") || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Section>

        {/* I */}
        <Section id="gaps" letter="I · Competitive gap analysis" title={leader ? `You vs ${leader.name}` : "You vs the field"} lead="Measured facts side by side. Where we suggest why a difference matters, it’s labelled as a hypothesis.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 pr-3 font-semibold">Aspect</th>
                  <th className="py-2 pr-3 font-semibold">{r.brand}</th>
                  <th className="py-2 pr-3 font-semibold">{leader?.name ?? "Leader"}</th>
                  <th className="py-2 font-semibold">Why it may matter</th>
                </tr>
              </thead>
              <tbody>
                {r.gaps.map((g) => {
                  const hyp = g.note.startsWith("Hypothesis:");
                  return (
                    <tr key={g.aspect} className="border-b border-line align-top last:border-0">
                      <td className="py-3 pr-3 font-semibold">{g.aspect}</td>
                      <td className="py-3 pr-3">{g.you}</td>
                      <td className="py-3 pr-3">{g.leader}</td>
                      <td className="py-3 text-muted">
                        {hyp ? <Pill tone="warn">Hypothesis</Pill> : <Pill tone="good">Observed</Pill>} <span className="mt-1 block">{g.note.replace(/^Hypothesis:\s*/, "")}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>

        {/* J */}
        <Section id="technical" letter="J · Technical" title="Can AI read your site?" lead={r.technical.read ? "What we found reading your pages and robots.txt." : (r.technical.error ?? "We couldn’t read your website.")}>
          {r.technical.read && (
            <div className="grid gap-2">
              {r.technical.checks.map((c) => (
                <div key={c.title} className="flex gap-3 rounded-2xl border border-line p-4 text-sm">
                  <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${c.ok ? "bg-good" : "bg-bad"}`}>{c.ok ? "✓" : "!"}</span>
                  <div>
                    <p className="font-semibold">{c.title}</p>
                    <p className="text-muted">{c.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <h3 className="mt-6 font-display text-lg font-bold">AI crawlers in your robots.txt</h3>
          <p className="mt-1 text-sm text-muted">Search crawlers decide whether AI can find and cite you today. Training crawlers only affect future model training; blocking them is a business choice.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 pr-3 font-semibold">Crawler</th>
                  <th className="py-2 pr-3 font-semibold">Purpose</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold">What it means</th>
                </tr>
              </thead>
              <tbody>
                {r.technical.crawlers.map((c) => (
                  <tr key={c.bot} className="border-b border-line align-top last:border-0">
                    <td className="py-3 pr-3 font-semibold">
                      {c.bot}
                      <span className="block text-xs font-normal text-muted">{c.owner}</span>
                    </td>
                    <td className="py-3 pr-3 capitalize">{c.purpose === "user" ? "User request" : c.purpose}</td>
                    <td className="py-3 pr-3">{c.allowed === null ? <Pill>Unknown</Pill> : c.allowed ? <Pill tone="good">Allowed</Pill> : <Pill tone={c.purpose === "training" ? "warn" : "bad"}>Blocked</Pill>}</td>
                    <td className="py-3 text-muted">{c.implication}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* K */}
        <Section id="related" letter="K · Related prompts" title="Where else to look" lead="The matrix places the prompts you measured. The related prompts below weren’t measured: their relevance is an assumption to check.">
          <Matrix r={r} />
          <ol className="mt-3 grid gap-1 text-xs text-muted">
            {r.prompts.map((p) => (
              <li key={p.index}>
                <b className="text-accent">{p.index + 1}</b> {p.text}
              </li>
            ))}
          </ol>
          {r.related.length > 0 && (
            <div className="mt-6 grid gap-2">
              {r.related.map((x) => (
                <div key={x.text} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{x.text}</p>
                    <p className="text-sm text-muted">{x.note}</p>
                  </div>
                  <Pill>Assumed relevance {x.relevance}/5</Pill>
                  <Link href={`/geo-rank-tracker?prompt=${encodeURIComponent(x.text)}#check`} className="text-sm font-semibold text-accent hover:underline">
                    Check this prompt →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* L */}
        <Section id="content" letter="L · Content opportunities" title="Pages worth creating" lead="Each is tied to evidence from the answers. Example URLs are pages the engines actually cited.">
          {r.content.length === 0 ? (
            <p className="text-sm text-muted">Content ideas weren’t generated for this report. Start with the action plan below.</p>
          ) : (
            <div className="grid gap-3">
              {r.content.map((c, i) => (
                <div key={c.title} className="rounded-2xl border border-line p-5">
                  <div className="flex flex-wrap gap-1.5">
                    <Pill tone={c.priority === "high" ? "bad" : c.priority === "medium" ? "warn" : "muted"}>{c.priority} priority</Pill>
                    <Pill>{c.format}</Pill>
                    <Pill>{c.intent}</Pill>
                    <Pill>{c.effort} effort</Pill>
                  </div>
                  <p className="mt-3 font-display text-lg font-bold">{c.title}</p>
                  <p className="mt-1 text-sm text-muted">For: “{c.prompt}”</p>
                  <p className="mt-2 text-sm">{c.evidence}</p>
                  <button type="button" onClick={() => setBrief(brief === i ? null : i)} className="mt-3 text-sm font-semibold text-accent hover:underline">
                    {brief === i ? "Hide content brief" : "Generate content brief"}
                  </button>
                  {brief === i && (
                    <div className="mt-3 grid gap-3 rounded-2xl bg-cream2 p-4 text-sm sm:grid-cols-2">
                      <div>
                        <p className="font-semibold">Suggested sections</p>
                        <ul className="mt-1 list-disc pl-5">
                          {c.headings.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold">Must cover</p>
                        <ul className="mt-1 list-disc pl-5">
                          {c.topics.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      </div>
                      {c.examples.length > 0 && (
                        <div className="sm:col-span-2">
                          <p className="font-semibold">Cited examples</p>
                          {c.examples.map((u) => (
                            <a key={u} href={u} target="_blank" rel="nofollow noopener noreferrer" className="block truncate text-accent hover:underline">
                              {u}
                            </a>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(`${c.title}\nTarget prompt: ${c.prompt}\nFormat: ${c.format}\n\nSections:\n${c.headings.map((h) => `- ${h}`).join("\n")}\n\nMust cover:\n${c.topics.map((h) => `- ${h}`).join("\n")}`)}
                        className="justify-self-start text-xs font-semibold text-accent hover:underline"
                      >
                        Copy brief
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* M */}
        <Section id="authority" letter="M · Authority & outreach" title="Sites that vouch for your competitors" lead="Third-party pages cited with competitors but rarely with you. Earning accurate inclusion there is usually the slow, durable win.">
          {r.authority.length === 0 ? (
            <p className="text-sm text-muted">No third-party source named competitors without you in these answers.</p>
          ) : (
            <div className="grid gap-3">
              {r.authority.map((a, i) => (
                <div key={a.url} className="rounded-2xl border border-line p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{a.domain}</p>
                    <Pill>{KIND_LABEL[a.kind]}</Pill>
                  </div>
                  <a href={a.url} target="_blank" rel="nofollow noopener noreferrer" className="mt-1 block truncate text-sm text-accent hover:underline">
                    {a.url}
                  </a>
                  <p className="mt-2 text-sm">{a.reason}</p>
                  <p className="mt-1 text-sm text-muted">{a.approach}</p>
                  <OutreachButton token={token} index={i} />
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* N */}
        <Section id="actions" letter="N · Action plan" title="What to do, in order">
          <ActionPlan actions={r.actions} storeKey={`geo-actions-${token ?? "sample"}`} />
        </Section>

        {/* O */}
        <section className="rounded-[28px] bg-black p-8 text-white [print-color-adjust:exact] sm:p-10">
          <p className="font-display text-xs font-bold tracking-[.18em] text-accent uppercase">O · Keep tracking</p>
          <h2 className="mt-2 max-w-[24ch] font-display text-[30px] leading-tight font-bold">One check shows where you stand. Continuous tracking shows where you’re going.</h2>
          <p className="mt-3 max-w-[60ch] text-white/70">AI answers shift from week to week. Tracking re-asks these prompts on a schedule, so you see what changed and whether your fixes worked.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/plans" className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold hover:bg-accent2">
              Track this prompt with Visibloom
            </Link>
            <Link href="/free-ai-audit" className="inline-flex h-12 items-center rounded-full bg-white/10 px-6 font-semibold hover:bg-white/20">
              Generate my complete AI visibility report
            </Link>
            <Link href="/geo-rank-tracker#check" className="inline-flex h-12 items-center rounded-full bg-white/10 px-6 font-semibold hover:bg-white/20">
              Explore more prompt opportunities
            </Link>
          </div>
        </section>

        {/* Methodology */}
        <Section id="method" letter="Methodology" title="How we measured this" lead={`Methodology ${r.methodology}. None of these scores is a metric any AI provider uses; they summarise the answers shown in the evidence explorer.`}>
          <div className="grid gap-4 text-sm leading-relaxed">
            <dl className="grid gap-3">
              {[
                ["Valid answer", "The engine answered without an error and gave an answer we could score. Searches where Google showed no AI Overview, and answers that only asked a clarifying question, are left out of the rates."],
                ["Mention rate", "Valid answers naming you, including the other names you gave us."],
                ["Recommendation rate", "Valid answers that explicitly suggest you as a choice. Judged by an AI reader; when it’s unavailable, being listed in a numbered list counts."],
                ["Own-site citation rate", "Valid answers that cite a page on your domain as a source."],
                ["Prominence", "1 ÷ position when you’re in a numbered list, 0.5 when named outside a list, 0 when absent; averaged."],
                ["Visibility score", "100 × (0.40 mention + 0.30 recommendation + 0.15 citation + 0.15 prominence)."],
                ["Prompt competition", "0.30 consistency of the top 3 brands, 0.25 their share of mentions, 0.15 concentration (Herfindahl), 0.15 concentration of cited sources, 0.15 stability across wordings, multiplied by the share of answers that name any brand. A heuristic, not yet calibrated against outcomes."],
                ["Entry difficulty", "A weighted average of the parts in section D that we could measure. Parts we couldn’t measure are left out."],
                ["Ranges", "Rates show 95% Wilson intervals. Scores show an 80% bootstrap range from resampling the answers. A band is named only when the range is narrow enough."],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-muted">{v}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-2 font-display text-lg font-bold">Measurement environment</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="py-2 pr-3 font-semibold">Engine</th>
                    <th className="py-2 pr-3 font-semibold">How</th>
                    <th className="py-2 pr-3 font-semibold">Location</th>
                    <th className="py-2 font-semibold">Model</th>
                  </tr>
                </thead>
                <tbody>
                  {r.environment.map((e) => (
                    <tr key={e.engine} className="border-b border-line align-top last:border-0">
                      <td className="py-3 pr-3 font-semibold">{ENGINE_LABELS[e.engine]}</td>
                      <td className="py-3 pr-3 text-muted">{e.via}</td>
                      <td className="py-3 pr-3 text-muted">{e.location}</td>
                      <td className="py-3 text-muted">{e.model ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-muted">{r.environment[0]?.limits}</p>
          </div>
        </Section>
      </div>
    </div>
  );
}
