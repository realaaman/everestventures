"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { Reveal, confetti } from "@/components/app/motion";
import { hasLocalSchema as isLocalSchema, type Fix } from "@/lib/scan/fixes";
import { AuditSummary, CompetitorCard, DarkCta, EmailGate, ExampleCard, InsightsCard, PlatformCard, RecommendationsSection, ReportBar, ReportHero, ScoreCard, TrendCard, type ExampleAnswer, type HistoryPoint } from "@/components/report/overview";
import { ENGINE_SHORT, type Business, type EngineId, type ScanReport } from "@/lib/scan/types";

type Cell = { done: number; scored: number; named: number; best: number | null; failed: number };
type Data = {
  status: "queued" | "running" | "done" | "failed";
  sample: boolean;
  business: Business;
  engines: EngineId[];
  done: number;
  total: number;
  grid: { text: string; basis?: string; cells: Record<EngineId, Cell> }[];
  research?: { status: "pending" | "done" | "skipped"; by: string[]; summary: string; sources: { url: string; title?: string }[] } | null;
  report: ScanReport | null;
  error: string | null;
  claimed: boolean;
  full: boolean;
  totalFixes: number;
  createdAt?: string;
  gated?: boolean;
  needsEmail?: boolean;
  history?: HistoryPoint[];
  example?: ExampleAnswer | null;
};

export function ScanResults({ token, signedIn }: { token: string; signedIn: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [tick, setTick] = useState(0);
  const router = useRouter();
  const [rescanning, setRescanning] = useState(false);
  const [rescanErr, setRescanErr] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0); // bump to fetch again (after the email unlocks the report)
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
  }, [token, nonce]);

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
  const runs = data.grid.length && data.engines.length ? Math.max(1, Math.round(data.total / (data.grid.length * data.engines.length))) : 2;
  const mood = data.status === "failed" ? "low" : !done ? "scanning" : score! >= 70 ? "high" : score! >= 40 ? "mid" : "low";
  const saveHref = signedIn ? `/scan/${token}/claim` : `/login?next=${encodeURIComponent(`/scan/${token}/claim`)}`;
  const lockedRows = data.grid.filter((g) => !g.text).length;

  // Speech bubble while scanning: which AI we're asking, and what.
  const visibleQs = data.grid.map((g) => g.text).filter(Boolean);
  const askEngine = data.engines[tick % Math.max(1, data.engines.length)];
  const askQ = visibleQs.length ? visibleQs[tick % visibleQs.length] : "";
  const gated = data.status === "done" && Boolean(data.gated);
  const researching = data.research?.status === "pending" && data.status !== "failed";
  const bubble = gated
    ? "Your report is ready! Pop in your email to see it."
    : !done
    ? data.status === "failed"
      ? "Oh no, something went wrong."
      : researching
        ? "Reading Reddit, forums and Google to learn how your customers really ask…"
        : askEngine
        ? `Asking ${ENGINE_SHORT[askEngine]}${askQ ? `: “${askQ}”` : " a customer question…"}`
        : "Getting ready…"
    : score! >= 70
      ? "AI loves you! Let’s keep it that way."
      : score! >= 40
        ? "You’re on AI’s radar. Let’s get you to the top."
        : "AI barely knows you yet. I’ve got a plan.";

  const progressOf = (e: EngineId) => ({ got: data.grid.reduce((s, g) => s + (g.cells[e]?.done ?? 0), 0), need: data.grid.length * runs });
  const actionHref = data.full ? "/dashboard" : saveHref;
  // Owners can ask every AI again from here (same questions, so results compare).
  const canRescan = signedIn && data.full && Boolean(b.placeId) && !b.placeId!.startsWith("sample-") && data.status !== "running" && data.status !== "queued";
  const rescan = async () => {
    setRescanning(true);
    setRescanErr(null);
    try {
      const res = await fetch("/api/scans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ placeId: b.placeId }) });
      const d = (await res.json()) as { token?: string; error?: string; needCredits?: boolean; setup?: string };
      if (d.token) router.push(`/scan/${d.token}`);
      else if (d.setup) router.push(d.setup);
      else if (d.needCredits) router.push("/dashboard?view=billing&need=credits");
      else setRescanErr(d.error ?? "Couldn’t start a scan.");
    } catch {
      setRescanErr("Couldn’t start a scan.");
    }
    setRescanning(false);
  };

  return (
    <div className="relative space-y-6">
      <ReportBar date={data.createdAt} full={data.full} onRescan={canRescan ? rescan : undefined} rescanning={rescanning} />
      {rescanErr && <p className="rounded-2xl bg-bad/10 px-4 py-2.5 text-sm font-medium text-bad">{rescanErr}</p>}

      {data.sample && (
        <Reveal className="rounded-2xl border border-[#d9c6ee] bg-lilac/70 px-5 py-3 text-sm">
          <b>Demo scan with sample answers.</b> The AI engines aren&rsquo;t connected yet, so these answers are
          simulated to show how the report works. They are not what AI really says about this business.
          {canRescan && (
            <button onClick={rescan} disabled={rescanning} className="ml-1 font-semibold text-accent underline underline-offset-2 disabled:opacity-60">
              {rescanning ? "Starting a real scan…" : "Run a real scan now →"}
            </button>
          )}
          {!canRescan && b.placeId?.startsWith("sample-") && (
            <Link href="/scan" className="ml-1 font-semibold text-accent underline underline-offset-2">Scan your real business →</Link>
          )}
        </Reveal>
      )}

      <ReportHero
        business={b}
        engines={data.engines}
        mood={mood}
        openness={score === null ? 0.3 : Math.max(0.08, score / 100)}
        celebrate={done && score! >= 40 ? 1 : 0}
        bubble={bubble}
        scanning={!done && !gated && data.status !== "failed"}
        full={data.full}
      />

      {(gated || (data.needsEmail && (data.status === "running" || data.status === "queued"))) && (
        <EmailGate token={token} business={b.name} done={gated} onUnlocked={() => setNonce((n) => n + 1)} />
      )}
      {gated && <LockedPreview />}

      {data.status === "failed" && (
        <div className="rounded-2xl border border-bad/30 bg-bad/5 px-5 py-4 text-sm text-bad">
          {data.error ?? "Something went wrong."}{" "}
          <Link href="/scan" className="font-semibold underline">
            Try again
          </Link>
        </div>
      )}

      {researching && <ResearchPending />}

      {done && <AuditSummary report={report!} />}

      {!gated && (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,.62fr)_minmax(0,1fr)]">
        <ScoreCard
          score={score}
          named={report?.namedCount ?? 0}
          answered={report?.answeredCount ?? 0}
          pct={pct}
          done={done}
          failed={data.status === "failed"}
          ring={ring}
          progress={`${data.done} of ${data.total} AI answers in · real AI with live web search takes 1–3 minutes`}
        />
        <PlatformCard engines={data.engines} scores={report ? report.engineScores : null} progress={progressOf} />
      </div>
      )}

      {done && (
        <>
          {data.full && (
            <div className={`grid gap-6 ${data.example ? "lg:grid-cols-[minmax(0,.82fr)_minmax(0,1fr)]" : ""}`}>
              <TrendCard history={data.history ?? []} score={report!.score} />
              {data.example && <ExampleCard example={data.example} business={b.name} />}
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <CompetitorCard report={report!} you={b.name} tracked={b.competitors} />
            <InsightsCard report={report!} business={b} engines={data.engines} title="Search insights" />
          </div>
          <RecommendationsSection fixes={report!.fixes ?? []} hidden={Math.max(0, data.totalFixes - (report!.fixes?.length ?? 0))} href={actionHref} />
          <DarkCta href={actionHref} full={data.full} />
        </>
      )}

      {/* ---- The detail behind the summary ---- */}

      {/* Prompt × engine grid */}
      {!gated && (
      <Reveal as="section" className="rounded-card border border-line bg-card p-6 sm:p-8">

        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">The questions we asked</h2>
            <p className="mt-1 text-sm text-muted">
              {data.research?.status === "done" ? "Written for your business from what real customers ask online. " : ""}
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
              <QuestionText text={row.text} basis={row.basis} />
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
                      <QuestionText text={row.text} basis={row.basis} />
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
        {data.research?.status === "done" && !researching && <ResearchNote research={data.research} />}
      </Reveal>
      )}

      {/* Full fix list */}
      {report?.fixes && report.fixes.length > 0 && (
        <FixList fixes={report.fixes} total={data.totalFixes} prompts={data.grid.map((g) => g.text)} full={data.full} saveHref={saveHref} sample={data.sample} />
      )}

      {done && (
        <div>
          <Reveal as="section" className="rounded-card border border-line bg-card p-6 sm:p-8">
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

function QuestionText({ text, basis }: { text: string; basis?: string }) {
  if (text)
    return (
      <span className="block">
        <span className="text-sm">{text}</span>
        {basis && <span className="mt-0.5 block text-xs text-faint">{basis}</span>}
      </span>
    );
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

// What sits behind the email gate: the report's shape, blurred.
function LockedPreview() {
  return (
    <div aria-hidden className="pointer-events-none relative select-none">
      <div className="grid gap-6 blur-[6px] lg:grid-cols-[minmax(0,.62fr)_minmax(0,1fr)]">
        <div className="h-56 rounded-[22px] bg-white/80 p-7">
          <div className="h-5 w-40 rounded bg-line" />
          <div className="mt-6 flex items-center gap-6">
            <div className="size-32 rounded-full border-[10px] border-accent/70" />
            <div className="space-y-2">
              <div className="h-8 w-40 rounded-xl bg-accent/20" />
              <div className="h-3 w-48 rounded bg-line" />
              <div className="h-3 w-36 rounded bg-line" />
            </div>
          </div>
        </div>
        <div className="grid h-56 grid-cols-4 gap-4 rounded-[22px] bg-white/80 p-7">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-20 rounded bg-line" />
              <div className="h-6 w-14 rounded bg-ink/20" />
              <div className="h-1.5 rounded-full bg-accent/40" style={{ width: `${30 + ((i * 17) % 60)}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 h-64 rounded-[22px] bg-white/70 blur-[6px]" />
    </div>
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

function ResearchPending() {
  return (
    <Reveal className="rounded-card border border-line bg-card p-6 sm:p-7">
      <div className="flex items-start gap-4">
        <span className="mt-1 inline-block size-3 shrink-0 animate-pulse rounded-full bg-accent" aria-hidden />
        <div>
          <h2 className="text-lg font-bold">Researching what your customers actually ask</h2>
          <p className="mt-1 max-w-[62ch] text-sm text-muted">
            Before we ask any AI about you, Claude and Perplexity search Reddit, Quora, forums, Google&rsquo;s
            &ldquo;People also ask&rdquo; and your competitors&rsquo; FAQs. Then we write questions for your business,
            in your customers&rsquo; own words. This takes about a minute.
          </p>
        </div>
      </div>
    </Reveal>
  );
}

function ResearchNote({ research }: { research: NonNullable<Data["research"]> }) {
  const host = (u: string) => {
    try {
      return new URL(u).hostname.replace(/^www\./, "");
    } catch {
      return u;
    }
  };
  return (
    <div className="mt-6 rounded-2xl bg-cream2 p-5">
      <h3 className="text-sm font-bold">How we chose these questions</h3>
      <p className="mt-1 text-sm text-muted">
        {research.by.length ? `${research.by.join(" and ")} researched the web` : "We researched"} for how people look for a business like yours.
        {research.summary ? ` ${research.summary}` : ""}
      </p>
      {research.sources.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {research.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-block max-w-[260px] truncate rounded-full border border-line bg-card px-3 py-1 text-xs hover:border-accent" title={s.title ?? s.url}>
                {s.title ? `${s.title} · ${host(s.url)}` : host(s.url)}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
