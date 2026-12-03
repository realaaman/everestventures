"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { hasLocalSchema as isLocalSchema, type Fix } from "@/lib/scan/fixes";
import { ENGINE_LABELS, type Business, type EngineId, type ScanReport } from "@/lib/scan/types";

type Cell = { done: number; scored: number; named: number; best: number | null; failed: number };
type Data = {
  status: "queued" | "running" | "done" | "failed";
  sample: boolean;
  business: Business;
  engines: EngineId[];
  done: number;
  total: number;
  grid: { text: string; cells: Record<EngineId, Cell> }[];
  report: ScanReport | null;
  error: string | null;
  claimed: boolean;
};

const SHORT: Record<EngineId, string> = { chatgpt: "ChatGPT", gemini: "Gemini", perplexity: "Perplexity", google_aio: "Google AI" };

function scoreWord(s: number) {
  if (s >= 70) return { word: "AI recommends you", tone: "text-good" };
  if (s >= 40) return { word: "Sometimes recommended", tone: "text-warn" };
  return { word: "Mostly invisible to AI", tone: "text-bad" };
}

export function ScanResults({ token, signedIn }: { token: string; signedIn: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [notFound, setNotFound] = useState(false);
  const sound = useSyncExternalStore(subscribeSound, readSound, () => false);
  const played = useRef(false);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const res = await fetch(`/api/scans/${token}`, { cache: "no-store" });
        if (res.status === 404) return setNotFound(true);
        const d = (await res.json()) as Data;
        if (stop) return;
        setData(d);
        if (d.status === "done" || d.status === "failed") return;
      } catch {
        /* transient; keep polling */
      }
      timer = setTimeout(tick, 1500);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [token]);

  // The "you won" moment: fanfare on reveal, only if the visitor turned sound on.
  useEffect(() => {
    if (data?.status !== "done" || played.current || !sound) return;
    played.current = true;
    const a = new Audio("/audio/win.mp3");
    a.volume = 0.5;
    a.play().catch(() => {});
  }, [data?.status, sound]);

  if (notFound) {
    return (
      <div className="rounded-card bg-card p-8">
        <h1 className="text-2xl font-bold">We couldn&rsquo;t find that scan</h1>
        <p className="mt-2 text-muted">The link may be mistyped. You can start a new one.</p>
        <Link href="/scan" className="mt-5 inline-flex h-11 items-center rounded-full bg-black px-5 font-semibold text-[#FBF7F0]">
          Run a free scan
        </Link>
      </div>
    );
  }
  if (!data) return <Skeleton />;

  const b = data.business;
  const done = data.status === "done" && data.report;
  const pct = data.total ? Math.min(100, Math.round((data.done / data.total) * 100)) : 0;
  const score = done ? data.report!.score : null;
  const verdict = score !== null ? scoreWord(score) : null;

  return (
    <div className="space-y-6">
      {data.sample && (
        <p className="rounded-2xl border border-[#d9c6ee] bg-lilac/70 px-5 py-3 text-sm">
          <b>Demo scan with sample answers.</b> The AI engines aren&rsquo;t connected yet, so these answers are
          simulated to show how the report works. They are not what AI really says about this business.
        </p>
      )}

      {/* Hero card: business + score */}
      <section className="grid gap-6 rounded-card border border-line bg-card p-6 shadow-[0_30px_60px_-40px_rgba(21,19,15,.45)] sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                data.status === "failed" ? "bg-bad/10 text-bad" : done ? "bg-good/10 text-good" : "bg-accent/10 text-accent"
              }`}
            >
              {data.status === "failed" ? "Scan failed" : done ? "Scan complete" : "Live scan"}
            </span>
            {b.rating ? (
              <span className="text-xs text-muted">
                {b.rating.toFixed(1)}★ · {b.reviewCount ?? 0} Google reviews
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 text-[clamp(26px,4vw,38px)] leading-[1.08] font-bold text-balance">{b.name}</h1>
          <p className="mt-1 text-muted">
            {b.category} · {[b.neighborhood, b.city, b.region].filter(Boolean).join(", ")}
          </p>

          {done ? (
            <p className="mt-5 text-lg">
              <b className={verdict!.tone}>{verdict!.word}.</b> Named in{" "}
              <b>
                {data.report!.namedCount} of {data.report!.answeredCount}
              </b>{" "}
              AI answers.
            </p>
          ) : data.status === "failed" ? (
            <p className="mt-5 text-bad">{data.error ?? "Something went wrong."}</p>
          ) : (
            <div className="mt-5">
              <p className="flex items-center gap-2 text-sm text-muted">
                <span className="size-3.5 animate-spin rounded-full border-2 border-line border-t-accent" />
                Asking {data.engines.map((e) => SHORT[e]).join(", ")} the questions your customers ask…
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-faint">
                {data.done} of {data.total} answers in
              </p>
            </div>
          )}

          {done && (
            <div className="mt-5 flex flex-wrap gap-2">
              {data.engines.map((e) => (
                <span key={e} className="rounded-full bg-cream2 px-3 py-1.5 text-sm">
                  {ENGINE_LABELS[e]} <b className="ml-1">{data.report!.engineScores[e] ?? "—"}</b>
                </span>
              ))}
            </div>
          )}
        </div>
        <ScoreRing score={score} />
      </section>

      {/* Prompt × engine grid */}
      <section className="rounded-card border border-line bg-card p-6 sm:p-8">
        <h2 className="text-xl font-bold">The questions we asked</h2>
        <p className="mt-1 text-sm text-muted">
          Each question was asked {data.total && data.grid.length ? Math.round(data.total / (data.grid.length * data.engines.length)) : 2}{" "}
          times per AI. A tick means AI named you; the number is your best rank.
        </p>
        {/* Phones: one card per question, all engines visible */}
        <ul className="mt-5 space-y-2 sm:hidden">
          {data.grid.map((row) => (
            <li key={row.text} className="rounded-xl bg-cream2 p-3">
              <p className="text-sm">{row.text}</p>
              <div className="mt-2 grid grid-cols-4 gap-1 text-center">
                {data.engines.map((e) => (
                  <div key={e}>
                    <p className="text-[11px] text-faint">{SHORT[e].replace(" AI", "")}</p>
                    <div className="mt-1">
                      <CellBadge cell={row.cells[e]} />
                    </div>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="scroll mt-5 -mx-2 hidden overflow-x-auto px-2 sm:block">
          <table className="w-full min-w-[620px] border-separate border-spacing-y-1.5 text-sm">
            <thead>
              <tr className="text-left text-xs text-faint">
                <th className="pb-1 font-medium">Customer question</th>
                {data.engines.map((e) => (
                  <th key={e} className="w-[100px] pb-1 text-center font-medium">
                    {SHORT[e]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.grid.map((row) => (
                <tr key={row.text}>
                  <td className="rounded-l-xl bg-cream2 px-3 py-2.5">{row.text}</td>
                  {data.engines.map((e, i) => (
                    <td key={e} className={`bg-cream2 px-1 text-center ${i === data.engines.length - 1 ? "rounded-r-xl" : ""}`}>
                      <CellBadge cell={row.cells[e]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {done && data.report!.fixes && data.report!.fixes.length > 0 && (
        <FixList
          fixes={data.report!.fixes}
          prompts={data.grid.map((g) => g.text)}
          full={data.claimed && signedIn}
          saveHref={signedIn ? `/scan/${token}/claim` : `/login?next=${encodeURIComponent(`/scan/${token}/claim`)}`}
          sample={data.sample}
        />
      )}

      {done && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-card border border-line bg-card p-6 sm:p-8">
            <h2 className="text-xl font-bold">Who AI recommends instead</h2>
            <p className="mt-1 text-sm text-muted">Share of AI answers that name each business.</p>
            <ul className="mt-5 space-y-3">
              {data.report!.competitors.slice(0, 6).map((c) => (
                <li key={c.name}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="shrink-0 text-muted">{Math.round(c.share * 100)}%</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-cream">
                    <div className="h-full rounded-full bg-ink/80" style={{ width: `${Math.max(4, c.share * 100)}%` }} />
                  </div>
                </li>
              ))}
              {data.report!.competitors.length === 0 && <li className="text-sm text-muted">No other businesses were named.</li>}
            </ul>
          </section>

          <section className="rounded-card border border-line bg-card p-6 sm:p-8">
            <h2 className="text-xl font-bold">Where AI gets its answers</h2>
            <p className="mt-1 text-sm text-muted">Websites the AIs cited. Being listed on these is how you get named.</p>
            <ul className="mt-5 divide-y divide-line text-sm">
              {data.report!.sources.slice(0, 7).map((s) => (
                <li key={s.domain} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="truncate font-semibold">{s.domain}</span>
                  <span className="shrink-0 text-muted">
                    cited {s.citations}× {s.mentionsTarget > 0 ? <span className="text-good">· named you {s.mentionsTarget}×</span> : null}
                  </span>
                </li>
              ))}
              {data.report!.sources.length === 0 && <li className="py-2.5 text-muted">No sources were cited.</li>}
            </ul>
          </section>
        </div>
      )}

      {done && b.site && <WebsiteFindings site={b.site} />}

      {done && (
        <section className="flex flex-col items-start gap-4 rounded-card bg-black p-6 text-[#FBF7F0] sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-xl font-bold">Want AI to recommend you?</h2>
            <p className="mt-1 text-[#cfc9bd]">Save this report and get your personalised fix list, free.</p>
          </div>
          {data.claimed && signedIn ? (
            <Link href="/dashboard" className="inline-flex h-12 shrink-0 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent2">
              Go to my dashboard
            </Link>
          ) : (
            <Link
              href={signedIn ? `/scan/${token}/claim` : `/login?next=${encodeURIComponent(`/scan/${token}/claim`)}`}
              className="inline-flex h-12 shrink-0 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent2"
            >
              Save my report
            </Link>
          )}
        </section>
      )}

      <div className="flex items-center justify-between gap-4 text-xs text-faint">
        <button
          onClick={() => writeSound(!sound)}
          className="shrink-0 whitespace-nowrap rounded-full border border-line px-3 py-1.5 hover:bg-card"
        >
          {sound ? "Sound on" : "Sound off"}
        </button>
        <span>Results vary between AI answers; that&rsquo;s why we ask each question more than once.</span>
      </div>
    </div>
  );
}

// Sound preference, remembered per browser.
const SOUND_KEY = "vb-sound";
function readSound() {
  try {
    return localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
}
function subscribeSound(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("vb-sound", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("vb-sound", cb);
  };
}
function writeSound(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event("vb-sound"));
}

function CellBadge({ cell }: { cell?: Cell }) {
  if (!cell || cell.done === 0) {
    return <span className="inline-block size-2 animate-pulse rounded-full bg-faint/60" aria-label="Waiting" />;
  }
  if (cell.scored === 0) {
    return (
      <span className="text-xs text-faint" title={cell.failed ? "No answer (AI showed no overview or the request failed)" : ""}>
        —
      </span>
    );
  }
  if (cell.named === 0) {
    return (
      <span className="inline-grid size-7 place-items-center rounded-full bg-bad/10 font-bold text-bad" aria-label="Not named">
        ✕
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-good/10 px-2 py-1 text-xs font-bold text-good" aria-label={`Named in ${cell.named} of ${cell.scored}`}>
      ✓{cell.best ? ` #${cell.best}` : ""}
      {cell.scored > 1 && cell.named < cell.scored ? <span className="font-medium text-muted">{cell.named}/{cell.scored}</span> : null}
    </span>
  );
}

function ScoreRing({ score }: { score: number | null }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (score === null) return;
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 1200);
      setShown(Math.round(score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [score]);
  const c = 2 * Math.PI * 52;
  const color = score === null ? "#EDE8DF" : score >= 70 ? "#2E9E6B" : score >= 40 ? "#F2641E" : "#C0392B";
  return (
    <svg viewBox="0 0 128 128" className="mx-auto size-[150px] md:size-[170px]" role="img" aria-label={score === null ? "Score pending" : `AI visibility score ${score} out of 100`}>
      <circle cx="64" cy="64" r="52" fill="none" stroke="#EDE8DF" strokeWidth="12" />
      <circle
        cx="64" cy="64" r="52" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (c * shown) / 100} transform="rotate(-90 64 64)"
        className={score === null ? "animate-pulse" : ""}
      />
      <text x="64" y="66" textAnchor="middle" className="font-display" fontSize="34" fontWeight="700" fill="#15130F">
        {score === null ? "…" : shown}
      </text>
      <text x="64" y="86" textAnchor="middle" fontSize="11" fill="#8A877E">
        / 100
      </text>
    </svg>
  );
}

function WebsiteFindings({ site }: { site: NonNullable<Business["site"]> }) {
  const host = site.origin.replace(/^https?:\/\/(www\.)?/, "");
  const checks = site.checks;
  if (!checks?.length) {
    // Scans from before the full audit (or a site we couldn't read).
    const hasLocal = isLocalSchema(site.schemaTypes);
    const items = [
      site.error ? { ok: false, text: site.error } : { ok: true, text: `We read ${site.pagesRead} page${site.pagesRead === 1 ? "" : "s"} of ${host}` },
      site.blockedBots.length
        ? { ok: false, text: `Your robots.txt blocks ${site.blockedBots.join(", ")}, so these AI search tools can't read your site` }
        : { ok: true, text: "AI search crawlers are allowed to read your site" },
      ...(site.error ? [] : [hasLocal
        ? { ok: true, text: "Your site has business details marked up for AI (schema.org)" }
        : { ok: false, text: "Your site has no local-business markup (schema.org) that AI can quote" }]),
    ];
    return (
      <section className="rounded-card border border-line bg-card p-6 sm:p-8">
        <h2 className="text-xl font-bold">Your website, as AI sees it</h2>
        <ul className="mt-4 space-y-2.5 text-sm">
          {items.map((i) => (
            <li key={i.text} className="flex gap-3">
              <Dot ok={i.ok} />
              {i.text}
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const failed = [...checks.filter((c) => !c.ok)].sort((a, z) => z.weight - a.weight);
  const passed = checks.filter((c) => c.ok);
  return (
    <section className="rounded-card border border-line bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Your website, as AI sees it</h2>
          <p className="mt-1 text-sm text-muted">
            We read {site.pagesRead} page{site.pagesRead === 1 ? "" : "s"} of {host} and ran {checks.length} checks.
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${failed.length ? "bg-warn/10 text-warn" : "bg-good/10 text-good"}`}>
          {passed.length}/{checks.length} passed
        </span>
      </div>
      {failed.length > 0 && (
        <ul className="mt-5 space-y-2">
          {failed.map((c) => (
            <li key={c.id} className="flex gap-3 rounded-xl bg-cream2 p-3.5 text-sm">
              <Dot ok={false} />
              <div className="min-w-0">
                <p className="font-semibold">{c.title}</p>
                <p className="mt-0.5 text-muted">{c.detail}</p>
                {c.pages?.length ? <p className="mt-1 truncate text-xs text-faint">Pages: {c.pages.join(", ")}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      {passed.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold text-muted">What&rsquo;s already good ({passed.length})</summary>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {passed.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Dot ok />
                {c.title}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Dot({ ok }: { ok: boolean }) {
  return (
    <span className={`mt-0.5 inline-grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${ok ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>
      {ok ? "✓" : "!"}
    </span>
  );
}

const LEVER_LABEL: Record<Fix["lever"], string> = {
  citations: "Citations",
  reviews: "Reviews",
  listings: "Listings",
  content: "Content",
  technical: "Website",
  profile: "Google profile",
};
const EFFORT_LABEL = { low: "Quick win", medium: "Some work", high: "Bigger project" } as const;

function FixList({ fixes, prompts, full, saveHref, sample }: { fixes: Fix[]; prompts: string[]; full: boolean; saveHref: string; sample: boolean }) {
  const shown = full ? fixes : fixes.slice(0, 3);
  const hidden = fixes.length - shown.length;
  return (
    <section className="rounded-card border border-line bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Your fix list</h2>
          <p className="mt-1 text-sm text-muted">
            What to change so AI names you, most impact first{sample ? " (based on the demo answers)" : ""}.
          </p>
        </div>
        <span className="text-sm text-faint">{fixes.length} fixes</span>
      </div>
      <ol className="mt-5 space-y-3">
        {shown.map((f, n) => {
          const helps = f.promptIndexes.length && f.promptIndexes.length < prompts.length ? f.promptIndexes.map((i) => prompts[i]).filter(Boolean) : [];
          return (
            <li key={f.key} className="flex gap-3 rounded-xl bg-cream2 p-3.5 sm:gap-4 sm:p-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white sm:size-8">{n + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{f.title}</h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-muted">{LEVER_LABEL[f.lever]}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${f.effort === "low" ? "bg-good/10 text-good" : "bg-white text-muted"}`}>
                    {EFFORT_LABEL[f.effort]}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">{f.detail}</p>
                {helps.length > 0 && (
                  <p className="mt-2 text-xs text-faint">
                    Helps with: {helps.slice(0, 3).map((h) => `“${h}”`).join(", ")}
                    {helps.length > 3 ? ` and ${helps.length - 3} more` : ""}
                  </p>
                )}
              </div>
              <div className="hidden shrink-0 text-right sm:block" title="Estimated impact on your AI visibility">
                <p className="font-display text-lg font-bold leading-none">{f.impact}</p>
                <p className="mt-1 text-[11px] text-faint">impact</p>
              </div>
            </li>
          );
        })}
      </ol>
      {hidden > 0 && (
        <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-dashed border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            <b className="text-ink">{hidden} more fix{hidden === 1 ? "" : "es"}</b> in your full list. Save the report to see them and track progress.
          </p>
          <Link href={saveHref} className="inline-flex h-10 shrink-0 items-center rounded-full bg-black px-5 text-sm font-semibold text-[#FBF7F0] hover:bg-accent">
            See all fixes
          </Link>
        </div>
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="h-56 animate-pulse rounded-card bg-card" />
      <div className="h-80 animate-pulse rounded-card bg-card" />
    </div>
  );
}
