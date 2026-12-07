"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { BloomMascot } from "@/components/app/bloom-mascot";
import { Logo } from "@/components/app/logo";
import { EngineLogo } from "@/components/app/engine-logo";
import { INTENT_LABEL, KIND_LABEL, allResults, byEngine, hostOf, leaderboard, missed, pct, rates, score, sourceStats, summary } from "@/lib/report/metrics";
import type { Intent, Report, SlideId } from "@/lib/report/types";
import { Bar, EngineChip, Evidence, Highlighted, Pill, Ring, Slide, Stat, engineName } from "./primitives";

type P = { r: Report; n: number; title?: string; body?: string };

const PRIORITY_TONE = { high: "bad", medium: "warn", low: "neutral" } as const;
const EFFORT = { low: "Quick", medium: "Medium", high: "Larger" } as const;

/* 01 */
function Cover({ r, n, title }: P) {
  const measured = r.engines.filter((e) => e.status === "measured");
  const other = r.engines.filter((e) => e.status !== "measured");
  const s = summary(r);
  return (
    <Slide report={r} n={n} eyebrow="AI Visibility Intelligence Report" tone="dark" title={title ?? "Your next customer is asking AI. Will it recommend you?"}>
      <div className="grid h-full gap-6 @3xl:grid-cols-[1fr_340px] @3xl:items-end">
        <div>
          <div className="font-display text-2xl font-bold @3xl:text-3xl">{r.prospect.name}</div>
          <div className="mt-1 text-white/60">
            {r.prospect.domain} · {[r.prospect.city, r.prospect.region].filter(Boolean).join(", ") || r.prospect.country} · {r.prospect.language}
          </div>
          <div className="mt-1 text-white/60">{new Date(r.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</div>
          <div className="mt-6 text-[11px] font-bold tracking-[.16em] text-white/45 uppercase">Measured in this report</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {measured.map((e) => (
              <EngineChip key={e.id} engine={e.id} dark />
            ))}
          </div>
          {other.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {other.map((e) => (
                <EngineChip key={e.id} engine={e.id} measured={false} dark />
              ))}
            </div>
          )}
          <div className="mt-6">
            <Logo tone="light" size="sm" />
          </div>
        </div>
        <div className="hidden h-[340px] @3xl:block">
          <BloomMascot mood={s.score >= 60 ? "high" : s.score >= 30 ? "mid" : "low"} openness={Math.max(0.15, s.score / 100)} className="size-full" />
        </div>
      </div>
    </Slide>
  );
}

/* 02 */
function Summary({ r, n, title, body }: P) {
  const s = summary(r);
  const m = missed(r);
  const findings = [
    `${r.prospect.name} is named in ${pct(s.rates.mention)} of AI answers and recommended in ${pct(s.rates.recommendation)}.`,
    `It ranks #${s.rank} of ${s.of} brands AI names for ${r.prospect.category.toLowerCase()} questions${s.rank > 1 ? ", behind competitors with more citations and clearer service pages" : ""}.`,
    s.strongest && s.weakest ? `Strongest on ${engineName(s.strongest.id)} (${s.strongest.score}), weakest on ${engineName(s.weakest.id)} (${s.weakest.score}).` : "",
  ].filter(Boolean);
  return (
    <Slide report={r} n={n} eyebrow="Executive summary" title={title ?? "Here is what AI knows about your business today."}>
      <div className="grid gap-8 @3xl:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center gap-2 @3xl:items-start">
          <Ring score={s.score} size={200} />
          <div className="text-center text-sm font-semibold @3xl:text-left">AI visibility score</div>
        </div>
        <div>
          <div className="grid grid-cols-2 gap-6 @3xl:grid-cols-4">
            <Stat value={pct(s.rates.mention)} label="Brand mention rate" sub={`${s.validResponses} valid answers`} />
            <Stat value={pct(s.rates.recommendation)} label="Recommendation rate" />
            <Stat value={pct(s.rates.citation)} label="Direct citation rate" sub="Your site cited as a source" />
            <Stat value={`#${s.rank}`} label="Competitive rank" sub={`of ${s.of} brands`} accent />
          </div>
          <ol className="mt-7 grid gap-2.5 text-[15px] leading-relaxed">
            {(body ? [body] : findings).map((f, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-display font-bold text-accent">{i + 1}</span>
                {f}
              </li>
            ))}
          </ol>
          {m[0] && (
            <div className="mt-6 rounded-2xl bg-black p-5 text-white">
              <div className="text-[11px] font-bold tracking-[.16em] text-accent uppercase">Your biggest opportunity</div>
              <p className="mt-1.5 text-[15px] leading-relaxed">
                “{m[0].prompt.text}”: competitors like {m[0].rivals.slice(0, 2).map(([c]) => c).join(" and ")} are named in AI answers and you aren’t in {pct(m[0].absentRate)} of them.
              </p>
            </div>
          )}
        </div>
      </div>
    </Slide>
  );
}

/* 03 */
function Journey({ r, n, title }: P) {
  const qs = r.prompts.filter((p) => !p.branded).slice(0, 4);
  const steps = ["Customer question", "AI-generated answer", "Brand recommendation", "Website visit", "Potential customer"];
  return (
    <Slide
      report={r}
      n={n}
      eyebrow="The discovery journey"
      title={title ?? "Your customers are discovering businesses differently."}
      lead="A search engine shows a list of links to choose from. An AI assistant gives one answer, and often names just a few businesses. If you aren’t in that answer, you aren’t considered."
    >
      <div className="grid gap-3 @3xl:grid-cols-5">
        {steps.map((s, i) => (
          <div key={s} className={`relative rounded-2xl p-4 ${i === 2 ? "bg-accent text-white" : "bg-white"}`}>
            <div className={`font-display text-sm font-bold ${i === 2 ? "text-white/80" : "text-accent"}`}>0{i + 1}</div>
            <div className="mt-1 font-semibold">{s}</div>
            {i < 4 && <span className="absolute top-1/2 -right-3 hidden -translate-y-1/2 text-xl text-faint @3xl:block">→</span>}
          </div>
        ))}
      </div>
      <div className="mt-7 text-[11px] font-bold tracking-[.16em] text-muted uppercase">Questions customers ask about {r.prospect.category.toLowerCase()}</div>
      <div className="mt-3 grid gap-2 @3xl:grid-cols-2">
        {qs.map((q) => (
          <div key={q.id} className="rounded-2xl border border-line bg-white px-4 py-3 text-[15px]">
            “{q.text}”
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">Questions written from research into how customers ask; not search-volume data.</p>
    </Slide>
  );
}

/* 04 */
function Perception({ r, n, title }: P) {
  const p = r.perception;
  return (
    <Slide report={r} n={n} eyebrow="How AI understands your brand" title={title ?? "This is the story AI tells about your company."}>
      <div className="grid gap-6 @3xl:grid-cols-[1.15fr_1fr]">
        <div>
          <blockquote className="rounded-2xl bg-white p-5 font-display text-[19px] leading-snug @3xl:text-[22px]">“{p.description}”</blockquote>
          <p className="mt-2 text-xs text-muted">Summarised from the AI answers collected for this report.</p>
          <div className="mt-5 grid gap-4 @3xl:grid-cols-2">
            <div>
              <div className="text-sm font-bold">Services AI recognises</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.services.map((s) => (
                  <Pill key={s} tone="good">
                    {s}
                  </Pill>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm font-bold">Missing from AI’s picture</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.missing.map((s) => (
                  <Pill key={s} tone="warn">
                    {s}
                  </Pill>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4 text-sm">
            <b>Associated with:</b> <span className="text-muted">{p.topics.join(" · ")}</span>
          </div>
        </div>
        <div className="grid content-start gap-3">
          <div className="text-sm font-bold">Incorrect or outdated claims</div>
          {p.incorrect.map((x, i) => (
            <div key={i} className="rounded-2xl border border-bad/20 bg-[#FBE7E4]/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <EngineLogo engine={x.engine} className="size-4" /> {engineName(x.engine)} said
              </div>
              <div className="mt-1 font-semibold">{x.claim}</div>
              <div className="mt-1 text-sm text-muted">{x.note}</div>
            </div>
          ))}
          {p.inconsistencies.length > 0 && (
            <Evidence label="Inconsistencies between platforms">
              <ul className="list-disc pl-5">
                {p.inconsistencies.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Evidence>
          )}
        </div>
      </div>
    </Slide>
  );
}

/* 05 */
function Platforms({ r, n, title }: P) {
  const rows = byEngine(r);
  const measured = rows.filter((e) => e.status === "measured").sort((a, b) => b.score - a.score);
  return (
    <Slide report={r} n={n} eyebrow="Visibility across AI platforms" title={title ?? "Where your brand appears — and where it disappears."}>
      <div className="grid gap-x-10 gap-y-3 @3xl:grid-cols-2">
        {rows.map((e) =>
          e.status === "measured" ? (
            <div key={e.id} className="grid grid-cols-[auto_1fr] items-center gap-3">
              <EngineLogo engine={e.id} className="size-6" />
              <Bar
                value={e.rates.mention}
                you={e.id === measured[0]?.id}
                label={
                  <>
                    {engineName(e.id)} <span className="text-xs font-normal text-muted">· {e.rates.valid} answers · recommended {pct(e.rates.recommendation)} · cited {pct(e.rates.citation)}</span>
                  </>
                }
                right={pct(e.rates.mention)}
              />
            </div>
          ) : (
            <div key={e.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 opacity-60">
              <EngineLogo engine={e.id} className="size-6" />
              <span className="text-sm">{engineName(e.id)}</span>
              <Pill>Not measured</Pill>
            </div>
          ),
        )}
      </div>
      {measured.length > 1 && (
        <div className="mt-7 grid gap-4 @3xl:grid-cols-2">
          <div className="rounded-2xl bg-[#E6F4EC] p-4">
            <div className="text-xs font-bold text-good uppercase">Strongest</div>
            <div className="mt-1 font-display text-xl font-bold">
              {engineName(measured[0].id)} · {measured[0].score}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FBE7E4] p-4">
            <div className="text-xs font-bold text-bad uppercase">Weakest</div>
            <div className="mt-1 font-display text-xl font-bold">
              {engineName(measured[measured.length - 1].id)} · {measured[measured.length - 1].score}
            </div>
          </div>
        </div>
      )}
      <p className="mt-4 text-xs text-muted">Bars show mention rate. Each platform’s score uses the same formula as the overall score. Platforms we can’t measure reliably show “Not measured”, never zero.</p>
    </Slide>
  );
}

/* 06 */
function Competitors({ r, n, title }: P) {
  const board = leaderboard(r);
  const top = board[0];
  return (
    <Slide report={r} n={n} eyebrow="Competitive intelligence" title={title ?? "These are the brands AI recommends instead of you."}>
      <div className="grid gap-8 @3xl:grid-cols-[1.2fr_1fr]">
        <div className="grid content-start gap-3.5">
          {board.map((b, i) => (
            <Bar
              key={b.name}
              you={b.you}
              value={b.mentionRate}
              label={
                <>
                  <span className="mr-2 font-display text-faint">#{i + 1}</span>
                  {b.name}
                  {b.you && " (you)"}
                </>
              }
              right={`${pct(b.share)} share`}
            />
          ))}
          <p className="text-xs text-muted">Category questions only (questions that name your brand are excluded). Share = share of all brand mentions in the tracked set.</p>
        </div>
        <div className="overflow-hidden rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead className="bg-black/[.03] text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Brand</th>
                <th className="px-2 py-2.5 font-semibold">Named</th>
                <th className="px-2 py-2.5 font-semibold">Cited</th>
              </tr>
            </thead>
            <tbody>
              {board.map((b) => (
                <tr key={b.name} className={`border-t border-line ${b.you ? "bg-accent/8 font-bold" : ""}`}>
                  <td className="px-4 py-2">
                    {b.name}
                    <div className="text-[11px] font-normal text-muted">{b.domain}</div>
                  </td>
                  <td className="px-2 py-2 tabular-nums">{pct(b.mentionRate)}</td>
                  <td className="px-2 py-2 tabular-nums">{pct(b.citationRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {top && !top.you && (
            <p className="border-t border-line p-4 text-sm text-muted">
              <b className="text-ink">Why {top.name} may lead:</b> its own pages are cited {pct(top.citationRate)} of the time, and it appears on the review and editorial sources AI quotes most (see slide 10). This is an observation, not proof of cause.
            </p>
          )}
        </div>
      </div>
    </Slide>
  );
}

/* 07 */
function Branded({ r, n, title }: P) {
  const b = rates(allResults(r.prompts.filter((p) => p.branded)));
  const nb = rates(allResults(r.prompts.filter((p) => !p.branded)));
  const col = (label: string, x: typeof b, qs: string[], dark?: boolean) => (
    <div className={`rounded-[22px] p-6 ${dark ? "bg-black text-white" : "bg-white"}`}>
      <div className={`text-[11px] font-bold tracking-[.16em] uppercase ${dark ? "text-accent" : "text-muted"}`}>{label}</div>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <Stat value={pct(x.mention)} label="Named" dark={dark} />
        <Stat value={pct(x.recommendation)} label="Recommended" dark={dark} />
        <Stat value={pct(x.citation)} label="Cited" dark={dark} />
      </div>
      <ul className={`mt-5 grid gap-1.5 text-sm ${dark ? "text-white/70" : "text-muted"}`}>
        {qs.slice(0, 3).map((q) => (
          <li key={q}>“{q}”</li>
        ))}
      </ul>
    </div>
  );
  const gap = b.mention - nb.mention;
  return (
    <Slide
      report={r}
      n={n}
      eyebrow="Branded vs non-branded"
      title={title ?? "Being found by name is not the same as being discovered."}
      lead={gap > 0.3 ? "AI knows you when customers already know your name, but rarely suggests you to people who don’t. Growth comes from the category questions." : "Your visibility holds up on category questions too: keep building on it."}
    >
      <div className="grid gap-5 @3xl:grid-cols-2">
        {col("Customers who know your name", b, r.prompts.filter((p) => p.branded).map((p) => p.text))}
        {col("Customers looking for a business like yours", nb, r.prompts.filter((p) => !p.branded).map((p) => p.text), true)}
      </div>
    </Slide>
  );
}

/* 08 */
function Prompts({ r, n, title }: P) {
  const engines = r.engines.filter((e) => e.status === "measured");
  const groups = (Object.keys(INTENT_LABEL) as Intent[]).filter((i) => r.prompts.some((p) => p.intent === i && !p.branded));
  return (
    <Slide report={r} n={n} eyebrow="Customer prompt intelligence" title={title ?? "The questions your potential customers are asking."}>
      <div className="grid gap-3 @3xl:grid-cols-2">
        {[groups.slice(0, Math.ceil(groups.length / 2)), groups.slice(Math.ceil(groups.length / 2))].map((half, h) => (
          <div key={h} className="overflow-x-auto rounded-2xl bg-white px-4 py-3">
            <table className="w-full table-fixed text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] text-muted">
                  <th className="pb-1 font-semibold">Question</th>
                  {engines.map((e) => (
                    <th key={e.id} className="w-9 pb-1 text-center" title={engineName(e.id)}>
                      <EngineLogo engine={e.id} className="mx-auto size-3.5" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {half.map((g) => (
                  <PromptGroup key={g} r={r} intent={g} engines={engines.map((e) => e.id)} />
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <i className="size-3 rounded bg-accent" /> Named every time
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-3 rounded bg-accent/40" /> Sometimes
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-3 rounded bg-black/[.07]" /> Never
        </span>
        <span>Generated from customer research, not verified search volumes.</span>
      </div>
    </Slide>
  );
}

function PromptGroup({ r, intent, engines }: { r: Report; intent: Intent; engines: string[] }) {
  const ps = r.prompts.filter((p) => p.intent === intent && !p.branded).slice(0, 3);
  return (
    <>
      <tr>
        <td colSpan={engines.length + 1} className="pt-2 pb-0.5 text-[11px] font-bold tracking-wider text-accent uppercase">
          {INTENT_LABEL[intent]}
        </td>
      </tr>
      {ps.map((p) => (
        <tr key={p.id} className="border-t border-line">
          <td className="truncate py-1 pr-2" title={p.text}>{p.text}</td>
          {engines.map((e) => {
            const v = p.results.filter((x) => x.engine === e && !x.failed);
            const share = v.length ? v.filter((x) => x.mentioned).length / v.length : -1;
            return (
              <td key={e} className="p-1">
                <div
                  className={`mx-auto h-4 w-7 rounded ${share < 0 ? "bg-[repeating-linear-gradient(45deg,#0000_0_4px,#0001_4px_8px)]" : share >= 0.99 ? "bg-accent" : share > 0 ? "bg-accent/40" : "bg-black/[.07]"}`}
                  title={share < 0 ? "No valid answer" : `${Math.round(share * 100)}% named`}
                />
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}

/* 09 */
function Missed({ r, n, title }: P) {
  const m = missed(r);
  const high = m.filter((x) => ["transactional", "commercial", "local"].includes(x.prompt.intent));
  const rivals = new Map<string, number>();
  m.forEach((x) => x.rivals.forEach(([c, k]) => rivals.set(c, (rivals.get(c) ?? 0) + k)));
  const ev = r.evidence.find((e) => !e.text.includes(r.prospect.name)) ?? r.evidence[0];
  return (
    <Slide report={r} n={n} eyebrow="Missed recommendations" title={title ?? "Here are the customer conversations you are missing."}>
      <div className="grid gap-8 @3xl:grid-cols-[260px_1fr]">
        <div className="grid content-start gap-6">
          <Stat value={m.length} label="Questions where rivals are named and you’re not" accent />
          <Stat value={high.length} label="Of them with buying intent" />
          <div>
            <div className="text-sm font-bold">Named instead of you</div>
            <div className="mt-2 grid gap-1 text-sm text-muted">
              {[...rivals.entries()]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([c, k]) => (
                  <div key={c}>
                    {c} <span className="text-faint">· {k} answers</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
        <div>
          <div className="grid gap-2">
            {m.slice(0, 5).map((x) => (
              <div key={x.prompt.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5">
                <span className="text-[15px]">“{x.prompt.text}”</span>
                <span className="shrink-0 text-xs text-muted">absent in {pct(x.absentRate)}</span>
              </div>
            ))}
          </div>
          {ev && (
            <div className="mt-4 rounded-2xl border border-line bg-cream p-4 text-sm leading-relaxed">
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-muted">
                <EngineLogo engine={ev.engine} className="size-4" /> {engineName(ev.engine)} · “{ev.prompt}”
              </div>
              <Highlighted text={ev.text} you={r.prospect.name} rivals={r.competitors.map((c) => c.name)} />
            </div>
          )}
        </div>
      </div>
    </Slide>
  );
}

/* 10 */
function Citations({ r, n, title }: P) {
  const st = sourceStats(r);
  const max = st.kinds[0]?.[1] ?? 1;
  const gaps = st.urls.filter((u) => u.source.kind !== "own" && u.source.kind !== "competitor" && u.competitors.size > 0 && u.withYou / u.count < 0.3).slice(0, 4);
  return (
    <Slide report={r} n={n} eyebrow="Citation intelligence" title={title ?? "These are the websites influencing AI’s recommendations."}>
      <div className="grid gap-8 @3xl:grid-cols-[1fr_1.15fr]">
        <div className="grid content-start gap-3">
          {st.kinds.map(([k, c]) => (
            <Bar key={k} value={c / max} you={k === "own"} muted={k === "competitor"} label={KIND_LABEL[k]} right={c} />
          ))}
          <p className="text-xs text-muted">{st.total} citations across {st.domains.length} websites in the collected answers.</p>
        </div>
        <div>
          <div className="text-sm font-bold">Cited alongside competitors, rarely with you</div>
          <div className="mt-2 grid gap-2">
            {gaps.map((g) => (
              <a key={g.source.url} href={g.source.url} target="_blank" rel="noopener noreferrer nofollow" className="block rounded-2xl bg-white px-4 py-3 hover:ring-1 hover:ring-accent">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{g.source.title ?? g.source.domain}</span>
                  <Pill>{g.count}× cited</Pill>
                </div>
                <div className="mt-0.5 truncate text-xs text-muted">
                  {hostOf(g.source.url)} · named you in {g.withYou} of {g.count} · with {[...g.competitors].slice(0, 2).join(", ")}
                </div>
              </a>
            ))}
          </div>
          <Evidence label="Most-cited domains">
            <ol className="grid gap-1">
              {st.domains.slice(0, 8).map((d) => (
                <li key={d.domain} className="flex justify-between gap-3">
                  <span>{d.domain}</span>
                  <span className="text-muted">
                    {d.count} · {KIND_LABEL[d.kind]}
                  </span>
                </li>
              ))}
            </ol>
          </Evidence>
        </div>
      </div>
    </Slide>
  );
}

/* 11 */
function Reputation({ r, n, title }: P) {
  const ans = rates(allResults(r.prompts)).sentiment;
  const total = Object.values(ans).reduce((a, b) => a + b, 0) || 1;
  const seg = [
    ["Positive", ans.positive, "#2E9E6B"],
    ["Neutral", ans.neutral, "#C9C4B8"],
    ["Mixed", ans.mixed, "#B26A00"],
    ["Negative", ans.negative, "#C0392B"],
  ] as const;
  let acc = 0;
  const grad = seg.map(([, v, c]) => `${c} ${(acc / total) * 360}deg ${((acc += v) / total) * 360}deg`).join(",");
  const src = r.sentiment.sources;
  const srcTotal = Object.values(src).reduce((a, b) => a + b, 0);
  return (
    <Slide report={r} n={n} eyebrow="Brand reputation" title={title ?? "What AI says about your reputation matters as much as visibility."}>
      <div className="grid gap-8 @3xl:grid-cols-[260px_1fr_1fr]">
        <div>
          <div className="relative mx-auto size-48 rounded-full" style={{ background: `conic-gradient(${grad})` }}>
            <div className="absolute inset-7 grid place-items-center rounded-full bg-cream2 text-center">
              <div>
                <div className="font-display text-3xl font-bold">{pct(ans.positive / total)}</div>
                <div className="text-xs text-muted">positive</div>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-1.5 text-xs">
            {seg.map(([l, v, c]) => (
              <span key={l} className="flex items-center gap-1.5">
                <i className="size-2.5 rounded-full" style={{ background: c }} /> {l} {Math.round((v / total) * 100)}%
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Tone of AI answers that named you ({total}).</p>
        </div>
        <div>
          <div className="text-sm font-bold">Trust signals AI repeats</div>
          <ul className="mt-2 grid gap-2">
            {r.sentiment.trust.map((t) => (
              <li key={t} className="rounded-xl bg-[#E6F4EC] px-3 py-2 text-sm">
                ✓ {t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="text-sm font-bold">Concerns that come up</div>
          <ul className="mt-2 grid gap-2">
            {r.sentiment.concerns.map((t) => (
              <li key={t} className="rounded-xl bg-[#FFF1DC] px-3 py-2 text-sm">
                {t}
              </li>
            ))}
          </ul>
          {srcTotal > 0 && (
            <p className="mt-3 text-xs text-muted">
              Separately, the cited third-party pages were {pct(src.positive / srcTotal)} positive, {pct(src.negative / srcTotal)} negative. Concerns are what sources and answers say, not established facts.
            </p>
          )}
        </div>
      </div>
    </Slide>
  );
}

/* 12 */
function Technical({ r, n, title }: P) {
  const t = r.technical;
  const c = (s: string) => t.filter((x) => x.status === s).length;
  const order = { fail: 0, warn: 1, pass: 2 } as const;
  return (
    <Slide report={r} n={n} eyebrow="Website AI-readiness" title={title ?? "Is your website built to be understood by AI?"}>
      <div className="grid gap-8 @3xl:grid-cols-[220px_1fr]">
        <div className="grid content-start gap-5">
          <Stat value={c("fail")} label="Critical issues" />
          <Stat value={c("warn")} label="Warnings" />
          <Stat value={c("pass")} label="Passed checks" />
          <p className="text-xs text-muted">Fixing these makes your site easier for AI to read. It doesn’t guarantee citations.</p>
        </div>
        <div className="grid content-start gap-2">
          {[...t]
            .sort((a, b) => order[a.status] - order[b.status])
            .slice(0, 6)
            .map((f) => (
              <div key={f.id} className="grid grid-cols-[auto_1fr] gap-3 rounded-2xl bg-white px-4 py-2.5">
                <span className={`mt-0.5 grid size-5 place-items-center rounded-full text-[11px] font-bold text-white ${f.status === "pass" ? "bg-good" : f.status === "warn" ? "bg-warn" : "bg-bad"}`}>{f.status === "pass" ? "✓" : "!"}</span>
                <div>
                  <div className="text-sm font-semibold">{f.label}</div>
                  <div className="text-xs text-muted">
                    {f.detail}
                    {f.fix && <span className="text-ink"> Fix: {f.fix}</span>}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </Slide>
  );
}

/* 13 */
function Content({ r, n, title }: P) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Slide report={r} n={n} eyebrow="Content gaps" title={title ?? "The content your competitors have — and you are missing."}>
      <div className="grid gap-2">
        {r.content.slice(0, 5).map((c, i) => (
          <div key={c.title} className="rounded-2xl bg-white px-4 py-3">
            <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
              <span className="font-semibold">{c.title}</span>
              <span className="flex flex-wrap gap-1.5">
                <Pill tone={PRIORITY_TONE[c.priority]}>{c.priority} priority</Pill>
                <Pill>{c.format}</Pill>
                <Pill>{EFFORT[c.effort]} effort</Pill>
              </span>
            </button>
            <div className="mt-1 text-xs text-muted">
              {c.cluster} · {INTENT_LABEL[c.intent]} · answers “{c.prompts[0]}”
            </div>
            {open === i && (
              <div className="mt-3 grid gap-3 border-t border-line pt-3 text-sm @3xl:grid-cols-2">
                <div>
                  <div className="font-bold">Content brief</div>
                  <ul className="mt-1 list-disc pl-5 text-muted">
                    {c.brief.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-bold">Competitor sources AI cites</div>
                  <ul className="mt-1 text-muted">
                    {c.competitorSources.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Tap a row for its content brief.</p>
    </Slide>
  );
}

/* 14 */
function Pages({ r, n, title }: P) {
  const ex = r.pageFixes.find((p) => p.before && p.after);
  return (
    <Slide report={r} n={n} eyebrow="Existing pages" title={title ?? "Your next visibility improvement may already be on your website."}>
      <div className="grid gap-6 @3xl:grid-cols-[1.2fr_1fr]">
        <div className="grid content-start gap-2">
          {r.pageFixes.map((p) => (
            <div key={p.url} className="rounded-2xl bg-white px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">{new URL(p.url).pathname}</span>
                <Pill tone={PRIORITY_TONE[p.priority]}>{p.priority}</Pill>
              </div>
              <div className="mt-1 text-sm">
                <span className="text-bad">{p.issue}.</span> {p.fix}
              </div>
              <div className="mt-1 text-xs text-muted">
                For “{p.prompt}” · suggested heading: “{p.heading}”
              </div>
            </div>
          ))}
        </div>
        {ex && (
          <div className="grid content-start gap-3">
            <div className="rounded-2xl border border-line bg-white p-4">
              <div className="text-[11px] font-bold text-muted uppercase">Before</div>
              <p className="mt-1 text-[15px]">{ex.before}</p>
            </div>
            <div className="rounded-2xl border border-accent/40 bg-white p-4">
              <div className="text-[11px] font-bold text-accent uppercase">After</div>
              <p className="mt-1 text-[15px]">{ex.after}</p>
            </div>
            <p className="text-xs text-muted">Suggestions only: nothing is changed on your site without your approval.</p>
          </div>
        )}
      </div>
    </Slide>
  );
}

/* 15 */
function OutreachSlide({ r, n, title }: P) {
  return (
    <Slide report={r} n={n} eyebrow="Authority & outreach" title={title ?? "Earn visibility from the sources AI already references."}>
      <div className="grid gap-3 @3xl:grid-cols-2">
        {r.outreach.slice(0, 4).map((o) => (
          <div key={o.url} className="rounded-2xl bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <a href={o.url} target="_blank" rel="noopener noreferrer nofollow" className="truncate font-semibold hover:text-accent">
                {o.site}
              </a>
              <span className="shrink-0 text-xs text-muted">with {o.competitors.slice(0, 2).join(", ")}</span>
            </div>
            <div className="mt-1 text-sm text-muted">{o.reason}</div>
            <div className="mt-2 text-sm">
              <b>Approach:</b> {o.approach}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">Legitimate listings, accurate information and genuine editorial coverage only: no paid reviews, spam or link schemes.</p>
    </Slide>
  );
}

/* 16 */
function GrowthSlide({ r, n, title }: P) {
  const s = summary(r);
  const [opps, setOpps] = useState<number>(r.growth.opportunities ?? 400);
  const [target, setTarget] = useState(Math.round(r.growth.targetRate * 100));
  const [ctr, setCtr] = useState(Math.round(r.growth.ctr * 100));
  const [conv, setConv] = useState(Math.round(r.growth.conversion * 100));
  const [value, setValue] = useState(r.growth.customerValue ?? 450);
  const known = r.growth.opportunities !== null && r.growth.customerValue !== null;
  const now = s.rates.mention;
  const calc = (t: number) => {
    const extra = Math.max(0, opps * (t - now));
    const visits = extra * (ctr / 100);
    const customers = visits * (conv / 100);
    return { visits, customers, revenue: customers * value };
  };
  const scenarios = [
    ["Conservative", Math.min(now + (target / 100 - now) * 0.5, 1)],
    ["Base", target / 100],
    ["Optimistic", Math.min(target / 100 + 0.15, 1)],
  ] as const;
  const field = (label: string, v: number, set: (x: number) => void, suffix = "") => (
    <label className="grid gap-1 text-xs">
      <span className="text-muted">{label}</span>
      <span className="flex items-center rounded-xl border border-line bg-white px-3">
        <input type="number" value={v} min={0} onChange={(e) => set(Number(e.target.value) || 0)} className="h-9 w-full bg-transparent text-sm font-semibold outline-none" />
        <span className="text-muted">{suffix}</span>
      </span>
    </label>
  );
  return (
    <Slide
      report={r}
      n={n}
      eyebrow="Growth opportunity model"
      title={title ?? "What could improved AI visibility mean for your business?"}
      lead={known ? undefined : "Enter your own numbers. The defaults are illustrative assumptions, not your data."}
    >
      <div className="grid gap-8 @3xl:grid-cols-[300px_1fr]">
        <div className="grid grid-cols-2 content-start gap-3">
          {field("AI questions a month (your estimate)", opps, setOpps)}
          {field("Target visibility", target, setTarget, "%")}
          {field("Click-through to your site", ctr, setCtr, "%")}
          {field("Visits that become customers", conv, setConv, "%")}
          {field("Average customer value", value, setValue, "$")}
          <div className="text-xs">
            <div className="text-muted">Visibility today</div>
            <div className="mt-2 font-display text-lg font-bold">{pct(now)}</div>
          </div>
        </div>
        <div className="grid gap-3 @3xl:grid-cols-3">
          {scenarios.map(([label, t]) => {
            const x = calc(t);
            return (
              <div key={label} className={`rounded-2xl p-5 ${label === "Base" ? "bg-black text-white" : "bg-white"}`}>
                <div className={`text-[11px] font-bold tracking-wider uppercase ${label === "Base" ? "text-accent" : "text-muted"}`}>{label}</div>
                <div className="mt-1 text-xs opacity-70">at {Math.round(t * 100)}% visibility</div>
                <div className="mt-4 font-display text-3xl font-bold">${Math.round(x.revenue).toLocaleString()}</div>
                <div className="text-xs opacity-70">projected extra revenue a month</div>
                <div className="mt-3 text-sm">
                  +{Math.round(x.visits)} visits · +{x.customers.toFixed(1)} customers
                </div>
              </div>
            );
          })}
          <p className="text-xs text-muted @3xl:col-span-3">Projections from the inputs above, not measured performance or a guarantee.</p>
        </div>
      </div>
    </Slide>
  );
}

/* 17 */
function Roadmap({ r, n, title }: P) {
  const phases = [
    [1, "Days 1–30", "Foundation"],
    [2, "Days 31–60", "Expansion"],
    [3, "Days 61–90", "Growth"],
  ] as const;
  return (
    <Slide report={r} n={n} eyebrow="30 / 60 / 90-day roadmap" title={title ?? "Your roadmap to becoming more visible in AI answers."}>
      <div className="relative grid gap-4 @3xl:grid-cols-3">
        <div className="absolute top-[13px] right-0 left-0 hidden h-0.5 bg-accent/25 @3xl:block" />
        {phases.map(([ph, days, name]) => (
          <div key={ph}>
            <div className="relative flex items-center gap-3">
              <span className="relative z-10 grid size-7 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white">{ph}</span>
              <span className="font-display font-bold">{name}</span>
              <span className="text-xs text-muted">{days}</span>
            </div>
            <div className="mt-3 grid gap-1.5">
              {r.roadmap
                .filter((a) => a.phase === ph)
                .map((a) => (
                  <div key={a.action} className="rounded-2xl bg-white px-3 py-2.5" title={`Why: ${a.evidence} · Measure: ${a.measure}`}>
                    <div className="text-[13px] leading-snug font-semibold">{a.action}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Pill tone={PRIORITY_TONE[a.priority]}>{a.priority}</Pill>
                      <Pill>{a.owner}</Pill>
                      <Pill>{a.due}</Pill>
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-muted @3xl:hidden">
                      Why: {a.evidence} · Measure: {a.measure}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </Slide>
  );
}

/* 18 */
function Close({ r, n, title, body }: P) {
  const s = summary(r);
  const m = missed(r);
  const actions = r.roadmap.filter((a) => a.priority === "high").length;
  return (
    <Slide report={r} n={n} eyebrow="Next steps" tone="dark" title={title ?? "Be the brand AI discovers, understands and recommends."}>
      <div className="grid gap-8 @3xl:grid-cols-[1fr_300px] @3xl:items-end">
        <div>
          <div className="grid grid-cols-3 gap-6">
            <Stat value={s.score} label="Visibility today" dark accent />
            <Stat value={m.length} label="Opportunities found" dark />
            <Stat value={actions} label="Priority actions" dark />
          </div>
          <p className="mt-7 max-w-[56ch] text-[17px] leading-relaxed text-white/80">
            {body ?? `${r.prospect.name} already has what customers value. The work now is making sure AI can see it: fix what AI gets wrong, answer the questions customers ask, and earn a place on the sources AI trusts. Visibloom does that work and re-checks every week.`}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/scan" className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent2">
              Start growing with Visibloom
            </Link>
            <a href="/plans" className="inline-flex h-12 items-center rounded-full border border-white/25 px-6 font-semibold text-white hover:border-white">
              Unlock your full growth roadmap
            </a>
          </div>
        </div>
        <div className="hidden h-[280px] @3xl:block">
          <BloomMascot mood="high" openness={0.95} className="size-full" />
        </div>
      </div>
    </Slide>
  );
}

export const SLIDES: Record<SlideId, { label: string; render: (p: P) => ReactNode }> = {
  cover: { label: "Cover", render: (p) => <Cover {...p} /> },
  summary: { label: "Executive summary", render: (p) => <Summary {...p} /> },
  journey: { label: "Discovery journey", render: (p) => <Journey {...p} /> },
  perception: { label: "How AI sees you", render: (p) => <Perception {...p} /> },
  platforms: { label: "AI platforms", render: (p) => <Platforms {...p} /> },
  competitors: { label: "Competitors", render: (p) => <Competitors {...p} /> },
  branded: { label: "Branded vs category", render: (p) => <Branded {...p} /> },
  prompts: { label: "Customer questions", render: (p) => <Prompts {...p} /> },
  missed: { label: "Missed conversations", render: (p) => <Missed {...p} /> },
  citations: { label: "Citation sources", render: (p) => <Citations {...p} /> },
  sentiment: { label: "Reputation", render: (p) => <Reputation {...p} /> },
  technical: { label: "Website readiness", render: (p) => <Technical {...p} /> },
  content: { label: "Content gaps", render: (p) => <Content {...p} /> },
  pages: { label: "Existing pages", render: (p) => <Pages {...p} /> },
  outreach: { label: "Outreach", render: (p) => <OutreachSlide {...p} /> },
  growth: { label: "Growth model", render: (p) => <GrowthSlide {...p} /> },
  roadmap: { label: "90-day roadmap", render: (p) => <Roadmap {...p} /> },
  close: { label: "Next steps", render: (p) => <Close {...p} /> },
};

export const useVisibleSlides = (r: Report) => useMemo(() => r.slides.filter((s) => !s.hidden && s.id in SLIDES) as { id: SlideId; title?: string; body?: string; notes?: string }[], [r]);
// Kept for the editor: the score function slides use.
export { score as visibilityScore };
