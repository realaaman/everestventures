"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { Reveal, confetti } from "@/components/app/motion";
import { hasLocalSchema as isLocalSchema, type Fix } from "@/lib/scan/fixes";
import { ENGINE_LABELS, ENGINE_SHORT, type Business, type EngineId, type ScanReport } from "@/lib/scan/types";

// three.js only loads in the browser, after the page is usable.
const BloomMascot = dynamic(() => import("@/components/app/bloom-mascot").then((m) => m.BloomMascot), {
  ssr: false,
  loading: () => <div className="mx-auto size-40 animate-pulse rounded-full bg-accent/15" />,
});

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
  full: boolean;
  totalFixes: number;
};

function scoreWord(s: number) {
  if (s >= 70) return { word: "AI recommends you", tone: "text-good" };
  if (s >= 40) return { word: "Sometimes recommended", tone: "text-warn" };
  return { word: "Mostly invisible to AI", tone: "text-bad" };
}

export function ScanResults({ token, signedIn }: { token: string; signedIn: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [tick, setTick] = useState(0);
  const sound = useSyncExternalStore(subscribeSound, readSound, () => false);
  const celebrated = useRef(false);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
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
      timer = setTimeout(poll, 1500);
    };
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [token]);

  // Rotates the mascot's speech bubble while the scan runs.
  const running = data?.status === "running" || data?.status === "queued";
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setTick((t) => t + 1), 2200);
    return () => clearInterval(iv);
  }, [running]);

  // The "you won" moment: confetti for a decent score, fanfare if sound is on.
  useEffect(() => {
    if (data?.status !== "done" || !data.report || celebrated.current) return;
    celebrated.current = true;
    const s = data.report.score;
    if (s >= 40) {
      const r = ring.current?.getBoundingClientRect();
      setTimeout(() => confetti(r ? r.left + r.width / 2 : undefined, r ? r.top + r.height / 3 : undefined, s >= 70 ? 200 : 110), 900);
    }
    if (sound) {
      const a = new Audio("/audio/win.mp3");
      a.volume = 0.5;
      a.play().catch(() => {});
    }
  }, [data?.status, data?.report, sound]);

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
  const report = data.status === "done" ? data.report : null;
  const done = Boolean(report);
  const pct = data.total ? Math.min(100, Math.round((data.done / data.total) * 100)) : 0;
  const score = report ? report.score : null;
  const verdict = score !== null ? scoreWord(score) : null;
  const runs = data.grid.length && data.engines.length ? Math.max(1, Math.round(data.total / (data.grid.length * data.engines.length))) : 2;
  const mood = data.status === "failed" ? "low" : !done ? "scanning" : score! >= 70 ? "high" : score! >= 40 ? "mid" : "low";
  const saveHref = signedIn ? `/scan/${token}/claim` : `/login?next=${encodeURIComponent(`/scan/${token}/claim`)}`;
  const lockedRows = data.grid.filter((g) => !g.text).length;

  // Speech bubble while scanning: which AI we're asking, and what.
  const visibleQs = data.grid.map((g) => g.text).filter(Boolean);
  const askEngine = data.engines[tick % Math.max(1, data.engines.length)];
  const askQ = visibleQs.length ? visibleQs[tick % visibleQs.length] : "";
  const bubble = !done
    ? data.status === "failed"
      ? "Oh no, something went wrong."
      : askEngine
        ? `Asking ${ENGINE_SHORT[askEngine]}${askQ ? `: “${askQ}”` : " a customer question…"}`
        : "Getting ready…"
    : score! >= 70
      ? "AI loves you! Let’s keep it that way."
      : score! >= 40
        ? "You’re on AI’s radar. Let’s get you to the top."
        : "AI barely knows you yet. I’ve got a plan.";

  return (
    <div className="space-y-6">
      {data.sample && (
        <Reveal className="rounded-2xl border border-[#d9c6ee] bg-lilac/70 px-5 py-3 text-sm">
          <b>Demo scan with sample answers.</b> The AI engines aren&rsquo;t connected yet, so these answers are
          simulated to show how the report works. They are not what AI really says about this business.
        </Reveal>
      )}

      {/* Hero: business, verdict, live engines + Bloom and the score */}
      <section className="reveal in relative grid gap-6 overflow-hidden rounded-card border border-line bg-card p-6 shadow-[0_30px_60px_-40px_rgba(21,19,15,.45)] sm:p-8 md:grid-cols-[1fr_300px] md:items-center">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-lilac/60 blur-3xl glow" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 left-10 size-64 rounded-full bg-accent/10 blur-3xl glow" />
        <div className="relative min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                data.status === "failed" ? "bg-bad/10 text-bad" : done ? "bg-good/10 text-good" : "bg-accent/10 text-accent"
              }`}
            >
              {!done && data.status !== "failed" && <span className="size-1.5 rounded-full bg-accent pulse-ring" />}
              {data.status === "failed" ? "Scan failed" : done ? "Scan complete" : "Live scan"}
            </span>
            {b.rating ? (
              <span className="text-xs text-muted">
                {b.rating.toFixed(1)}★ · {b.reviewCount ?? 0} Google reviews
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 text-[clamp(26px,4vw,40px)] leading-[1.06] font-bold text-balance">{b.name}</h1>
          <p className="mt-1 text-muted">
            {b.category} · {[b.neighborhood, b.city, b.region].filter(Boolean).join(", ")}
          </p>

          {done ? (
            <p className="mt-5 text-lg">
              <b className={verdict!.tone}>{verdict!.word}.</b> Named in{" "}
              <b>
                {report!.namedCount} of {report!.answeredCount}
              </b>{" "}
              AI answers.
            </p>
          ) : data.status === "failed" ? (
            <p className="mt-5 text-bad">{data.error ?? "Something went wrong."}</p>
          ) : (
            <div className="mt-5">
              <div className="relative h-2.5 overflow-hidden rounded-full bg-cream" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-[width] duration-700" style={{ width: `${Math.max(4, pct)}%` }} />
                <div className="absolute inset-0 shimmer opacity-30 mix-blend-multiply" />
              </div>
              <p className="mt-1.5 text-xs text-faint">
                {data.done} of {data.total} AI answers in · real AI with live web search takes 1–3 minutes
              </p>
            </div>
          )}

          <ul className="mt-5 flex flex-wrap gap-2">
            {data.engines.map((e, i) => {
              const got = data.grid.reduce((s, g) => s + (g.cells[e]?.done ?? 0), 0);
              const need = data.grid.length * runs;
              const finished = done || got >= need;
              return (
                <li
                  key={e}
                  className={`pop inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${finished ? "border-line bg-cream2" : "border-accent/30 bg-white"}`}
                  style={{ ["--d" as string]: `${i * 70}ms` }}
                  title={ENGINE_LABELS[e]}
                >
                  <span className={`relative grid size-6 place-items-center rounded-full bg-white ${finished ? "" : "pulse-ring"}`}>
                    <EngineLogo engine={e} className="size-4" />
                  </span>
                  <span className="font-medium">{ENGINE_SHORT[e]}</span>
                  {done ? (
                    <b className="tabular-nums">{report!.engineScores[e] ?? "—"}</b>
                  ) : finished ? (
                    <span className="text-good">✓</span>
                  ) : (
                    <span className="tabular-nums text-xs text-faint">
                      {got}/{need}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative mx-auto flex w-full max-w-[300px] flex-col items-center">
          <div className="relative mb-1 w-full">
            <p key={bubble} className="typein relative mx-auto w-fit max-w-[280px] rounded-2xl bg-black px-4 py-2.5 text-center text-[13px] leading-snug text-[#FBF7F0] shadow-lg">
              {bubble}
              <span aria-hidden className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-black" />
            </p>
          </div>
          <BloomMascot mood={mood} openness={score === null ? 0.3 : Math.max(0.08, score / 100)} celebrate={done && score! >= 40 ? 1 : 0} className="h-[200px] w-full sm:h-[230px]" />
          <div ref={ring} className="-mt-4">
            <ScoreRing score={score} />
          </div>
        </div>
      </section>

      {/* Fix list: the reason to sign up */}
      {report?.fixes && report.fixes.length > 0 && (
        <FixList fixes={report.fixes} total={data.totalFixes} prompts={data.grid.map((g) => g.text)} full={data.full} saveHref={saveHref} sample={data.sample} />
      )}

      {/* Prompt × engine grid */}
      <Reveal as="section" className="rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">The questions we asked</h2>
            <p className="mt-1 text-sm text-muted">
              Each question was asked {runs} time{runs === 1 ? "" : "s"} per AI. A tick means AI named you; the number is your best rank.
            </p>
          </div>
          <span className="text-sm text-faint">
            {data.grid.length} questions · {data.engines.length} AI{data.engines.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Phones: one card per question, all engines visible */}
        <ul className="mt-5 space-y-2 sm:hidden">
          {data.grid.map((row, i) => (
            <li key={i} className="rounded-xl bg-cream2 p-3">
              <QuestionText text={row.text} />
              <div className="mt-2 grid gap-1 text-center" style={{ gridTemplateColumns: `repeat(${data.engines.length}, minmax(0,1fr))` }}>
                {data.engines.map((e) => (
                  <div key={e} className="flex flex-col items-center gap-1">
                    <EngineLogo engine={e} className="size-3.5 opacity-80" />
                    <CellBadge cell={row.cells[e]} compact />
                  </div>
                ))}
              </div>
              {i === 2 && lockedRows > 0 && <LockBanner count={lockedRows} href={saveHref} />}
            </li>
          ))}
        </ul>
        <div className="scroll mt-5 -mx-2 hidden overflow-x-auto px-2 sm:block">
          <table className="w-full border-separate border-spacing-y-1.5 text-sm" style={{ minWidth: 300 + data.engines.length * 82 }}>
            <thead>
              <tr className="text-left text-xs text-faint">
                <th className="pb-1 font-medium">Customer question</th>
                {data.engines.map((e) => (
                  <th key={e} className="w-[82px] pb-1 text-center font-medium">
                    <span className="inline-flex flex-col items-center gap-1">
                      <EngineLogo engine={e} className="size-4" />
                      {ENGINE_SHORT[e]}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.grid.map((row, i) => (
                <FragmentRow key={i} show={i === 2 && lockedRows > 0} cols={data.engines.length + 1} banner={<LockBanner count={lockedRows} href={saveHref} />}>
                  <tr>
                    <td className="rounded-l-xl bg-cream2 px-3 py-2.5">
                      <QuestionText text={row.text} />
                    </td>
                    {data.engines.map((e, j) => (
                      <td key={e} className={`bg-cream2 px-1 text-center ${j === data.engines.length - 1 ? "rounded-r-xl" : ""}`}>
                        <CellBadge cell={row.cells[e]} />
                      </td>
                    ))}
                  </tr>
                </FragmentRow>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      {done && (
        <div className="grid gap-6 md:grid-cols-2">
          <Reveal as="section" className="rounded-card border border-line bg-card p-6 sm:p-8">
            <h2 className="text-xl font-bold">Who AI recommends instead</h2>
            <p className="mt-1 text-sm text-muted">Share of AI answers that name each business.</p>
            <ul className="mt-5 space-y-3">
              {report!.competitors.slice(0, 6).map((c, i) => (
                <li key={c.name}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="shrink-0 text-muted tabular-nums">{Math.round(c.share * 100)}%</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-cream">
                    <div className="bar-grow h-full rounded-full bg-gradient-to-r from-ink to-ink/70" style={{ width: `${Math.max(4, c.share * 100)}%`, ["--d" as string]: `${200 + i * 120}ms` }} />
                  </div>
                </li>
              ))}
              {report!.competitors.length === 0 && <li className="text-sm text-muted">No other businesses were named.</li>}
            </ul>
          </Reveal>

          <Reveal as="section" delay={120} className="rounded-card border border-line bg-card p-6 sm:p-8">
            <h2 className="text-xl font-bold">Where AI gets its answers</h2>
            <p className="mt-1 text-sm text-muted">Websites the AIs cited. Being listed on these is how you get named.</p>
            <ul className="mt-5 divide-y divide-line text-sm">
              {report!.sources.slice(0, 7).map((s) => (
                <li key={s.domain} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://www.google.com/s2/favicons?domain=${s.domain}&sz=32`} alt="" className="size-4 rounded-sm" loading="lazy" />
                    <span className="truncate font-semibold">{s.domain}</span>
                  </span>
                  <span className="shrink-0 text-muted">
                    cited {s.citations}× {s.mentionsTarget > 0 ? <span className="text-good">· named you {s.mentionsTarget}×</span> : null}
                  </span>
                </li>
              ))}
              {report!.sources.length === 0 && <li className="py-2.5 text-muted">No sources were cited.</li>}
            </ul>
          </Reveal>
        </div>
      )}

      {done && b.site && <WebsiteFindings site={b.site} full={data.full} saveHref={saveHref} />}

      {done && !data.full && (
        <Reveal as="section" className="relative flex flex-col items-start gap-4 overflow-hidden rounded-card bg-black p-6 text-[#FBF7F0] sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div aria-hidden className="pointer-events-none absolute -top-16 right-10 size-56 rounded-full bg-accent/30 blur-3xl glow" />
          <div className="relative">
            <h2 className="text-xl font-bold">Want AI to recommend you?</h2>
            <p className="mt-1 text-[#cfc9bd]">
              Save this report (free) to unlock every question, every fix{data.totalFixes ? ` (${data.totalFixes})` : ""} and what each AI actually said.
            </p>
          </div>
          <Link href={saveHref} className="relative inline-flex h-12 shrink-0 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent2 pulse-ring">
            Unlock my full report
          </Link>
        </Reveal>
      )}
      {done && data.full && (
        <Reveal as="section" className="flex flex-col items-start gap-4 rounded-card bg-black p-6 text-[#FBF7F0] sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-xl font-bold">Your full report is saved</h2>
            <p className="mt-1 text-[#cfc9bd]">Track your score and work through your fixes from your dashboard.</p>
          </div>
          <Link href="/dashboard" className="inline-flex h-12 shrink-0 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent2">
            Go to my dashboard
          </Link>
        </Reveal>
      )}

      <div className="flex items-center justify-between gap-4 text-xs text-faint">
        <button onClick={() => writeSound(!sound)} className="shrink-0 whitespace-nowrap rounded-full border border-line px-3 py-1.5 hover:bg-card">
          {sound ? "Sound on" : "Sound off"}
        </button>
        <span>Results vary between AI answers; that&rsquo;s why we ask each question more than once.</span>
      </div>
    </div>
  );
}

function FragmentRow({ children, show, cols, banner }: { children: React.ReactNode; show: boolean; cols: number; banner: React.ReactNode }) {
  return (
    <>
      {children}
      {show && (
        <tr>
          <td colSpan={cols} className="pt-1">
            {banner}
          </td>
        </tr>
      )}
    </>
  );
}

function QuestionText({ text }: { text: string }) {
  if (text) return <span className="text-sm">{text}</span>;
  return (
    <span className="flex items-center gap-2 text-sm">
      <LockIcon />
      <span className="locked-text text-muted" aria-hidden>
        Which local business should I choose near me?
      </span>
      <span className="sr-only">Locked question</span>
    </span>
  );
}

function LockBanner({ count, href }: { count: number; href: string }) {
  return (
    <div className="mt-2 flex flex-col items-start gap-3 rounded-xl border border-dashed border-accent/40 bg-accent/5 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-center gap-2 text-sm">
        <LockIcon />
        <span>
          <b>{count} more question{count === 1 ? "" : "s"}</b> your customers ask are in your full report.
        </span>
      </p>
      <Link href={href} className="inline-flex h-9 shrink-0 items-center rounded-full bg-black px-4 text-sm font-semibold text-[#FBF7F0] hover:bg-accent">
        Unlock free
      </Link>
    </div>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" strokeLinecap="round" />
    </svg>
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

function CellBadge({ cell, compact = false }: { cell?: Cell; compact?: boolean }) {
  if (!cell || cell.done === 0) {
    return <span className="inline-block size-2 animate-pulse rounded-full bg-faint/60" aria-label="Waiting" />;
  }
  const key = `${cell.done}-${cell.named}`; // re-pop when the cell changes
  if (cell.scored === 0) {
    return (
      <span key={key} className="pop text-xs text-faint" title={cell.failed ? "No answer (AI showed no overview or the request failed)" : ""}>
        —
      </span>
    );
  }
  if (cell.named === 0) {
    return (
      <span key={key} className={`pop inline-grid place-items-center rounded-full bg-bad/10 font-bold text-bad ${compact ? "size-6 text-xs" : "size-7"}`} aria-label="Not named">
        ✕
      </span>
    );
  }
  return (
    <span key={key} className={`pop inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-good/10 font-bold text-good ${compact ? "px-1.5 py-0.5 text-[11px]" : "px-1.5 py-1 text-xs"}`} aria-label={`Named in ${cell.named} of ${cell.scored}`}>
      ✓{cell.best ? `${compact ? "" : " "}#${cell.best}` : ""}
      {!compact && cell.scored > 1 && cell.named < cell.scored ? <span className="text-[10px] font-medium text-muted">{cell.named}/{cell.scored}</span> : null}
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
      const k = Math.min(1, (t - start) / 1400);
      setShown(Math.round(score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [score]);
  const c = 2 * Math.PI * 52;
  const color = score === null ? "#EDE8DF" : score >= 70 ? "#2E9E6B" : score >= 40 ? "#F2641E" : "#C0392B";
  return (
    <div className="relative">
      {score === null && <div aria-hidden className="sweep absolute inset-2 rounded-full border-2 border-transparent border-t-accent/60" />}
      <svg viewBox="0 0 128 128" className="relative size-[132px] drop-shadow-[0_10px_20px_rgba(21,19,15,.12)]" role="img" aria-label={score === null ? "Score pending" : `AI visibility score ${score} out of 100`}>
        <circle cx="64" cy="64" r="58" fill="#fff" />
        <circle cx="64" cy="64" r="52" fill="none" stroke="#EDE8DF" strokeWidth="11" />
        <circle
          cx="64" cy="64" r="52" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * shown) / 100} transform="rotate(-90 64 64)"
        />
        <text x="64" y="68" textAnchor="middle" className="font-display" fontSize="34" fontWeight="700" fill="#15130F">
          {score === null ? "…" : shown}
        </text>
        <text x="64" y="88" textAnchor="middle" fontSize="11" fill="#8A877E">
          / 100
        </text>
      </svg>
    </div>
  );
}

function WebsiteFindings({ site, full, saveHref }: { site: NonNullable<Business["site"]>; full: boolean; saveHref: string }) {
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
      ...(site.error
        ? []
        : [hasLocal ? { ok: true, text: "Your site has business details marked up for AI (schema.org)" } : { ok: false, text: "Your site has no local-business markup (schema.org) that AI can quote" }]),
    ];
    return (
      <Reveal as="section" className="rounded-card border border-line bg-card p-6 sm:p-8">
        <h2 className="text-xl font-bold">Your website, as AI sees it</h2>
        <ul className="mt-4 space-y-2.5 text-sm">
          {items.map((i) => (
            <li key={i.text} className="flex gap-3">
              <Dot ok={i.ok} />
              {i.text}
            </li>
          ))}
        </ul>
      </Reveal>
    );
  }
  const failed = [...checks.filter((c) => !c.ok)].sort((a, z) => Number(!a.detail) - Number(!z.detail) || z.weight - a.weight);
  const passed = checks.filter((c) => c.ok);
  const lockedCount = failed.filter((c) => !c.detail).length;
  const pctPassed = Math.round((passed.length / checks.length) * 100);
  return (
    <Reveal as="section" className="rounded-card border border-line bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Your website, as AI sees it</h2>
          <p className="mt-1 text-sm text-muted">
            We read {site.pagesRead} page{site.pagesRead === 1 ? "" : "s"} of {host} and ran {checks.length} checks.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-28 overflow-hidden rounded-full bg-cream">
            <div className="bar-grow h-full rounded-full bg-gradient-to-r from-good to-[#5cc48f]" style={{ width: `${pctPassed}%`, ["--d" as string]: "300ms" }} />
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${failed.length ? "bg-warn/10 text-warn" : "bg-good/10 text-good"}`}>
            {passed.length}/{checks.length} passed
          </span>
        </div>
      </div>
      {failed.length > 0 && (
        <ul className="mt-5 space-y-2">
          {failed.map((c, i) => (
            <li key={c.id} className="pop flex gap-3 rounded-xl bg-cream2 p-3.5 text-sm" style={{ ["--d" as string]: `${i * 60}ms` }}>
              {c.detail ? <Dot ok={false} /> : <LockIcon />}
              <div className="min-w-0">
                <p className="font-semibold">{c.title}</p>
                {c.detail ? (
                  <>
                    <p className="mt-0.5 text-muted">{c.detail}</p>
                    {c.pages?.length ? <p className="mt-1 truncate text-xs text-faint">Pages: {c.pages.join(", ")}</p> : null}
                  </>
                ) : (
                  <p className="mt-0.5 text-faint">What we found and how to fix it is in your full report.</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {!full && lockedCount > 0 && (
        <Link href={saveHref} className="mt-3 inline-flex text-sm font-semibold text-accent hover:underline">
          Unlock all {failed.length} website fixes →
        </Link>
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
    </Reveal>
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

function FixList({ fixes, total, prompts, full, saveHref, sample }: { fixes: Fix[]; total: number; prompts: string[]; full: boolean; saveHref: string; sample: boolean }) {
  const hidden = Math.max(0, total - fixes.length);
  return (
    <Reveal as="section" className="rounded-card border border-line bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Your fix list</h2>
          <p className="mt-1 text-sm text-muted">What to change so AI names you, most impact first{sample ? " (based on the demo answers)" : ""}.</p>
        </div>
        <span className="text-sm text-faint">{total || fixes.length} fixes</span>
      </div>
      <ol className="mt-5 space-y-3">
        {fixes.map((f, n) => {
          const helps = f.promptIndexes.length && f.promptIndexes.length < prompts.length ? f.promptIndexes.map((i) => prompts[i]).filter(Boolean) : [];
          return (
            <li key={f.key} className="pop flex gap-3 rounded-xl bg-cream2 p-3.5 sm:gap-4 sm:p-4" style={{ ["--d" as string]: `${n * 90}ms` }}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white sm:size-8">{n + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{f.title}</h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-muted">{LEVER_LABEL[f.lever]}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${f.effort === "low" ? "bg-good/10 text-good" : "bg-white text-muted"}`}>{EFFORT_LABEL[f.effort]}</span>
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
        {!full &&
          Array.from({ length: Math.min(2, hidden) }, (_, i) => (
            <li key={`locked-${i}`} aria-hidden className="flex gap-4 rounded-xl bg-cream2 p-4 opacity-70">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-line" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/2 rounded shimmer" />
                <div className="h-3 w-5/6 rounded shimmer" />
              </div>
            </li>
          ))}
      </ol>
      {!full && hidden > 0 && (
        <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-dashed border-accent/40 bg-accent/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm">
            <LockIcon />
            <span>
              <b>{hidden} more fix{hidden === 1 ? "" : "es"}</b> in your full list. Save the report (free) to see them and track progress.
            </span>
          </p>
          <Link href={saveHref} className="inline-flex h-10 shrink-0 items-center rounded-full bg-black px-5 text-sm font-semibold text-[#FBF7F0] hover:bg-accent">
            See all fixes
          </Link>
        </div>
      )}
    </Reveal>
  );
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="h-72 rounded-card shimmer" />
      <div className="h-80 rounded-card shimmer" />
    </div>
  );
}
