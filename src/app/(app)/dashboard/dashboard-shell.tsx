"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { Reveal, confetti } from "@/components/app/motion";
import {
  BloomMascot,
  BloomMark,
  CompetitorCard,
  ExampleCard,
  PlatformCard,
  ScoreCard,
  StatTiles,
  TrendCard,
  scoreLabel,
  type ExampleAnswer,
  type HistoryPoint,
} from "@/components/report/overview";
import type { Business, EngineId, ScanReport } from "@/lib/scan/types";
import type { FixStatus } from "./actions";

export type DashFix = { id: string; title: string; detail: string | null; lever: string; impact: number | null; effort: string | null; status: string; created_at: string };
export type DashScan = { id: string; score: number | null; status: string; share_token: string; created_at: string; finished_at: string | null; is_sample: boolean };
type LocItem = { id: string; name: string; city: string | null; plan: string; score: number | null };

type Props = {
  email: string;
  orgName: string;
  locations: LocItem[];
  selected: { id: string; name: string; city: string | null; plan: string; placeId: string | null } | null;
  scans: DashScan[];
  report: ScanReport | null;
  business: Business | null;
  engines: EngineId[];
  history: HistoryPoint[];
  example: ExampleAnswer | null;
  fixes: DashFix[];
  setFixStatus: (id: string, status: FixStatus) => Promise<{ ok: boolean }>;
};

const NAV = [
  { id: "overview", label: "Overview", icon: <IconHome /> },
  { id: "fixes", label: "Fix list", icon: <IconCheck /> },
  { id: "engines", label: "AI platforms", icon: <IconSpark /> },
  { id: "competitors", label: "Competitors", icon: <IconPeople /> },
  { id: "website", label: "Website", icon: <IconGlobe /> },
  { id: "history", label: "Scan history", icon: <IconClock /> },
];

export function DashboardShell(p: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("overview");

  // Highlight the menu item for the section in view.
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-30% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [p.report]);

  const sidebar = (
    <Sidebar
      {...p}
      active={active}
      onNavigate={() => setMenuOpen(false)}
    />
  );

  return (
    <div className="relative flex min-h-dvh overflow-x-clip">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(60%_50%_at_80%_0%,rgba(255,170,110,.30),rgba(239,235,227,0)_70%),radial-gradient(40%_40%_at_10%_100%,rgba(231,217,244,.6),rgba(239,235,227,0)_70%)]" />

      {/* Desktop: fixed menu on the left */}
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 lg:block">{sidebar}</aside>

      {/* Phones/tablets: slide-in menu */}
      <div className={`fixed inset-0 z-40 lg:hidden ${menuOpen ? "" : "pointer-events-none"}`} aria-hidden={!menuOpen}>
        <div className={`absolute inset-0 bg-black/30 transition-opacity ${menuOpen ? "opacity-100" : "opacity-0"}`} onClick={() => setMenuOpen(false)} />
        <div className={`absolute inset-y-0 left-0 w-[280px] max-w-[85vw] shadow-2xl transition-transform duration-300 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>{sidebar}</div>
      </div>

      <div className="min-w-0 flex-1">
        <TopBar {...p} onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-[1240px] space-y-6 px-4 pt-2 pb-16 sm:px-6 lg:px-8">
          {!p.selected ? <EmptyState /> : <Content {...p} />}
        </main>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- sidebar */

function Sidebar({ email, orgName, locations, selected, active, onNavigate }: Props & { active: string; onNavigate: () => void }) {
  const [switching, setSwitching] = useState(false);
  return (
    <nav className="flex h-full flex-col border-r border-line/80 bg-cream2/90 px-4 py-5 backdrop-blur">
      <Link href="/" className="flex items-center gap-2 px-2 font-display text-xl font-bold tracking-tight">
        <BloomMark className="size-7 text-accent" />
        Visibloom
      </Link>

      {/* Location switcher */}
      {selected && (
        <div className="relative mt-6">
          <button
            onClick={() => setSwitching((s) => !s)}
            className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white px-3 py-2.5 text-left shadow-sm hover:border-accent/40"
            aria-expanded={switching}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-black font-display text-sm font-bold text-white">{selected.name.slice(0, 1)}</span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm">{selected.name}</b>
              <span className="block truncate text-xs text-muted">{[selected.city, `${selected.plan} plan`].filter(Boolean).join(" · ")}</span>
            </span>
            <svg viewBox="0 0 24 24" className={`size-4 text-muted transition ${switching ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {switching && (
            <ul className="pop absolute inset-x-0 top-full z-10 mt-2 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-xl">
              {locations.map((l) => (
                <li key={l.id}>
                  <Link
                    href={`/dashboard?loc=${l.id}`}
                    onClick={() => {
                      setSwitching(false);
                      onNavigate();
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm hover:bg-cream2 ${l.id === selected.id ? "bg-accent/10 font-semibold" : ""}`}
                  >
                    <span className="truncate">{l.name}</span>
                    <span className="shrink-0 font-display font-bold">{l.score ?? "—"}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/scan" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-accent hover:bg-cream2">
                  + Add a location
                </Link>
              </li>
            </ul>
          )}
        </div>
      )}

      <p className="mt-6 px-3 text-[11px] font-bold tracking-[.14em] text-faint uppercase">{orgName}</p>
      <ul className="mt-2 space-y-0.5">
        {NAV.map((n) => (
          <li key={n.id}>
            <a
              href={`#${n.id}`}
              onClick={onNavigate}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${
                active === n.id ? "bg-white text-ink shadow-sm" : "text-muted hover:bg-white/60 hover:text-ink"
              }`}
            >
              {active === n.id && <span className="absolute top-2 bottom-2 left-0 w-1 rounded-full bg-accent" />}
              <span className={active === n.id ? "text-accent" : "text-faint group-hover:text-ink"}>{n.icon}</span>
              {n.label}
            </a>
          </li>
        ))}
      </ul>

      <Link
        href="/scan"
        onClick={onNavigate}
        className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-black text-sm font-semibold text-white hover:bg-accent"
      >
        <span aria-hidden>+</span> New scan
      </Link>

      <div className="mt-auto space-y-4 pt-6">
        {selected?.plan === "free" && (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#FF8A3D] via-accent to-[#D9501A] p-4 text-white">
            <div aria-hidden className="absolute -top-8 -right-8 size-24 rounded-full bg-white/20 blur-xl glow" />
            <p className="relative text-sm font-bold">Let us fix it for you</p>
            <p className="relative mt-1 text-xs text-white/85">Pro does the fixes, monthly re-scans and your AI-ready website.</p>
            <Link href="/#pricing" className="relative mt-3 inline-flex h-8 items-center rounded-full bg-white px-3.5 text-xs font-bold text-accent">
              See plans
            </Link>
          </div>
        )}
        <form action="/auth/signout" method="post" className="flex items-center gap-3 rounded-2xl px-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lilac font-display text-sm font-bold">{(email || "?").slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0 flex-1 truncate text-xs text-muted">{email}</span>
          <button className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-white hover:text-ink" title="Sign out">
            Sign out
          </button>
        </form>
      </div>
    </nav>
  );
}

/* ----------------------------------------------------------------- top bar */

function TopBar({ selected, scans, onMenu }: Props & { onMenu: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [greeting, setGreeting] = useState("Welcome back");
  useEffect(() => {
    const h = new Date().getHours();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the local hour is only known in the browser
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
  }, []);
  const latest = scans[0];
  const running = latest && (latest.status === "running" || latest.status === "queued");

  const rescan = async () => {
    if (!selected?.placeId) return router.push("/scan");
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/scans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ placeId: selected.placeId }) });
      const d = (await res.json()) as { token?: string; error?: string };
      if (d.token) router.push(`/scan/${d.token}`);
      else setErr(d.error ?? "Couldn’t start a scan.");
    } catch {
      setErr("Couldn’t start a scan.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-cream/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <button onClick={onMenu} className="grid size-10 place-items-center rounded-xl border border-line bg-white lg:hidden" aria-label="Open menu">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted sm:text-sm">{greeting} 👋</p>
          <p className="truncate font-display text-lg font-bold sm:text-xl">{selected?.name ?? "Your dashboard"}</p>
        </div>
        {running && (
          <Link href={`/scan/${latest.share_token}`} className="hidden items-center gap-2 rounded-full bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent sm:inline-flex">
            <span className="size-2 rounded-full bg-accent pulse-ring" /> Scan running
          </Link>
        )}
        {latest?.status === "done" && (
          <Link href={`/scan/${latest.share_token}`} className="hidden h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-accent/50 md:inline-flex">
            Full report
          </Link>
        )}
        {selected && (
          <button onClick={rescan} disabled={busy || running} className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(242,100,30,.9)] hover:bg-accent2 disabled:opacity-60">
            <svg viewBox="0 0 24 24" className={`size-4 ${busy ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" />
            </svg>
            <span className="hidden sm:inline">Re-scan</span>
          </button>
        )}
      </div>
      {err && <p className="mx-auto max-w-[1240px] px-4 pb-2 text-sm text-bad sm:px-6 lg:px-8">{err}</p>}
    </header>
  );
}

/* ----------------------------------------------------------------- content */

function Content(p: Props) {
  const { report, business, engines, history, scans } = p;
  const ring = useRef<HTMLDivElement>(null);
  const latest = scans[0];
  const running = latest && (latest.status === "running" || latest.status === "queued");

  if (!report || !business) {
    return (
      <section id="overview" className="scroll-mt-24 rounded-[22px] border border-white/70 bg-white/80 p-8 text-center shadow-sm">
        <div className="mx-auto h-56 max-w-[280px]">
          <BloomMascot mood="scanning" openness={0.3} className="size-full" />
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold">{running ? "Your first scan is running" : "No finished scan yet"}</h1>
        <p className="mx-auto mt-2 max-w-md text-muted">
          {running ? "We’re asking every AI your customers’ questions. This takes 2–4 minutes." : "Run a scan to see how AI recommends your business."}
        </p>
        <Link href={running ? `/scan/${latest.share_token}` : "/scan"} className="mt-5 inline-flex h-12 items-center rounded-full bg-black px-6 font-semibold text-white hover:bg-accent">
          {running ? "Watch it live" : "Run a scan"}
        </Link>
      </section>
    );
  }

  const score = report.score;
  const openFixes = p.fixes.filter((f) => f.status === "todo" || f.status === "in_progress");

  return (
    <>
      <Hero score={score} history={history} business={business} topFix={openFixes.sort((a, b) => (b.impact ?? 0) - (a.impact ?? 0))[0]} fixes={p.fixes} sample={latest?.is_sample} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,.62fr)_minmax(0,1fr)]">
        <ScoreCard score={score} named={report.namedCount} answered={report.answeredCount} pct={100} done failed={false} ring={ring} progress="" />
        <div id="engines" className="scroll-mt-24">
          <PlatformCard engines={engines} scores={report.engineScores} progress={() => ({ got: 1, need: 1 })} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,.82fr)_minmax(0,1fr)]">
        <TrendCard history={history} score={score} />
        <StatTiles report={report} history={history} totalFixes={p.fixes.length} />
      </div>

      <div id="fixes" className="scroll-mt-24">
        <FixBoard fixes={p.fixes} setFixStatus={p.setFixStatus} />
      </div>

      <div id="competitors" className={`grid scroll-mt-24 gap-6 ${p.example ? "lg:grid-cols-[minmax(0,.82fr)_minmax(0,1fr)]" : ""}`}>
        <CompetitorCard report={report} you={business.name} />
        {p.example && <ExampleCard example={p.example} business={business.name} />}
      </div>

      <div id="website" className="scroll-mt-24">
        <WebsiteCard business={business} />
      </div>
      <div id="history" className="scroll-mt-24">
        <HistoryCard scans={scans} />
      </div>
    </>
  );
}

function Hero({ score, history, business, topFix, fixes, sample }: { score: number; history: HistoryPoint[]; business: Business; topFix?: DashFix; fixes: DashFix[]; sample?: boolean }) {
  const label = scoreLabel(score);
  const prev = history.length > 1 ? history[history.length - 2].score : null;
  const delta = prev === null ? null : score - prev;
  const done = fixes.filter((f) => f.status === "done" || f.status === "verified").length;
  const mood = score >= 70 ? "high" : score >= 40 ? "mid" : "low";
  return (
    <section id="overview" className="reveal in relative grid scroll-mt-24 items-center gap-4 overflow-hidden rounded-[26px] bg-black p-6 text-white sm:p-8 md:grid-cols-[1fr_260px]">
      <div aria-hidden className="pointer-events-none absolute -top-24 right-0 size-80 rounded-full bg-accent/50 blur-3xl glow" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-[#8c48ff]/25 blur-3xl glow" />
      <div className="relative min-w-0">
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${label.cls.replace("bg-", "bg-white/10 ").split(" ").slice(0, 1).join(" ")} bg-white/10`}>
          <span className="size-2 rounded-full bg-accent pulse-ring" />
          {sample ? "Demo data" : "Live from your latest scan"}
        </span>
        <h1 className="mt-4 font-display text-[clamp(26px,3.6vw,40px)] leading-[1.08] font-bold text-balance">
          Your AI visibility is <span className="text-accent2">{score}</span>
          <span className="text-white/50">/100</span>
          {delta !== null && delta !== 0 && (
            <span className={`ml-3 inline-flex translate-y-[-4px] items-center rounded-full px-2.5 py-1 align-middle text-sm ${delta > 0 ? "bg-good/25 text-[#7ee0ae]" : "bg-bad/25 text-[#ff9b8f]"}`}>
              {delta > 0 ? "▲" : "▼"} {Math.abs(delta)} since last scan
            </span>
          )}
        </h1>
        <p className="mt-3 max-w-[46ch] text-white/70">
          {label.word}. {business.name} is named in {score >= 70 ? "most" : score >= 40 ? "some" : "few"} AI answers. You&rsquo;ve completed {done} of {fixes.length} fixes.
        </p>
        {fixes.length > 0 && (
          <div className="mt-4 h-2 max-w-sm overflow-hidden rounded-full bg-white/10">
            <div className="bar-grow in h-full rounded-full bg-gradient-to-r from-accent to-accent2" style={{ width: `${Math.max(3, (done / fixes.length) * 100)}%`, ["--d" as string]: "400ms" }} />
          </div>
        )}
        {topFix && (
          <a href="#fixes" className="group mt-5 flex max-w-xl items-center gap-3 rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/10 transition hover:bg-white/15">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-white">
              <IconBolt />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-white/60">Your next best move</span>
              <b className="block truncate text-[15px]">{topFix.title}</b>
            </span>
            <span className="text-white/60 transition group-hover:translate-x-1" aria-hidden>
              →
            </span>
          </a>
        )}
      </div>
      <div className="relative mx-auto h-[200px] w-full max-w-[260px] md:h-[250px]">
        <div aria-hidden className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,#FF9A57_0%,rgba(255,154,87,0)_70%)]" />
        <BloomMascot mood={mood} openness={Math.max(0.08, score / 100)} className="size-full" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- fix board */

const TABS = [
  { id: "todo", label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "done", label: "Done" },
] as const;
const LEVER: Record<string, string> = { citations: "Citations", reviews: "Reviews", listings: "Listings", content: "Content", technical: "Website", profile: "Google profile" };

function FixBoard({ fixes: initial, setFixStatus }: { fixes: DashFix[]; setFixStatus: Props["setFixStatus"] }) {
  const [fixes, setFixes] = useState(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("todo");
  const [open, setOpen] = useState<string | null>(null);
  const [, start] = useTransition();
  const counts = useMemo(
    () => ({
      todo: fixes.filter((f) => f.status === "todo").length,
      in_progress: fixes.filter((f) => f.status === "in_progress").length,
      done: fixes.filter((f) => f.status === "done" || f.status === "verified").length,
    }),
    [fixes],
  );
  const shown = fixes
    .filter((f) => (tab === "done" ? f.status === "done" || f.status === "verified" : f.status === tab))
    .sort((a, b) => (b.impact ?? 0) - (a.impact ?? 0));
  const total = counts.todo + counts.in_progress + counts.done;

  const move = (f: DashFix, status: FixStatus, el?: HTMLElement | null) => {
    const before = f.status;
    setFixes((xs) => xs.map((x) => (x.id === f.id ? { ...x, status } : x)));
    if (status === "done" && el) {
      const r = el.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2, 70);
    }
    start(async () => {
      const res = await setFixStatus(f.id, status).catch(() => ({ ok: false }));
      if (!res.ok) setFixes((xs) => xs.map((x) => (x.id === f.id ? { ...x, status: before } : x)));
    });
  };

  return (
    <Reveal as="section" className="scroll-mt-24 rounded-[22px] border border-white/70 bg-white/85 p-5 shadow-[0_24px_50px_-36px_rgba(21,19,15,.45)] backdrop-blur sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">Your fix list</h2>
          <p className="mt-1 text-sm text-muted">Work through these, most impact first. Mark each one as you go; your next scan measures the lift.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative size-12">
            <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15" fill="none" stroke="#F1E9DF" strokeWidth="4" />
              <circle cx="18" cy="18" r="15" fill="none" stroke="#2E9E6B" strokeWidth="4" strokeLinecap="round" strokeDasharray={94.2} strokeDashoffset={94.2 - (94.2 * counts.done) / Math.max(1, total)} className="transition-[stroke-dashoffset] duration-700" />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-[11px] font-bold">{total ? Math.round((counts.done / total) * 100) : 0}%</span>
          </div>
          <span className="text-sm text-muted">
            <b className="text-ink">{counts.done}</b> of {total} done
          </span>
        </div>
      </div>

      <div className="mt-5 flex gap-1 rounded-2xl bg-cream2 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-white shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {t.label}
            <span className={`rounded-full px-1.5 text-xs ${tab === t.id ? "bg-accent text-white" : "bg-line/70"}`}>{counts[t.id]}</span>
          </button>
        ))}
      </div>

      {total === 0 ? (
        <p className="mt-5 rounded-xl bg-cream2 p-4 text-sm text-muted">Your fixes appear here after a real scan finishes. Demo scans don&rsquo;t create fixes.</p>
      ) : shown.length === 0 ? (
        <p className="mt-5 rounded-xl bg-cream2 p-6 text-center text-sm text-muted">
          {tab === "done" ? "Nothing finished yet. Start with a quick win!" : tab === "in_progress" ? "Nothing in progress. Pick a fix from To do." : "All fixes started. Nice work! 🎉"}
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {shown.map((f, i) => (
            <FixRow key={f.id} f={f} i={i} open={open === f.id} onToggle={() => setOpen(open === f.id ? null : f.id)} onMove={move} />
          ))}
        </ul>
      )}
    </Reveal>
  );
}

function FixRow({ f, i, open, onToggle, onMove }: { f: DashFix; i: number; open: boolean; onToggle: () => void; onMove: (f: DashFix, s: FixStatus, el?: HTMLElement | null) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const done = f.status === "done" || f.status === "verified";
  return (
    <li ref={ref} className={`pop rounded-2xl border transition ${open ? "border-accent/30 bg-white shadow-md" : "border-transparent bg-cream2 hover:border-line"}`} style={{ ["--d" as string]: `${Math.min(i, 8) * 50}ms` }}>
      <div className="flex items-center gap-3 p-3.5 sm:gap-4">
        <button
          onClick={() => onMove(f, done ? "todo" : "done", ref.current)}
          className={`grid size-8 shrink-0 place-items-center rounded-full border-2 transition ${done ? "border-good bg-good text-white" : "border-line bg-white text-transparent hover:border-good hover:text-good/60"}`}
          aria-label={done ? `Mark “${f.title}” as not done` : `Mark “${f.title}” as done`}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3.2" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button onClick={onToggle} className="min-w-0 flex-1 text-left" aria-expanded={open}>
          <span className={`block truncate font-semibold ${done ? "text-muted line-through" : ""}`}>{f.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full bg-white px-2 py-0.5 text-muted">{LEVER[f.lever] ?? f.lever}</span>
            {f.effort === "low" && <span className="rounded-full bg-good/10 px-2 py-0.5 text-good">Quick win</span>}
            {f.status === "in_progress" && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-accent">In progress</span>}
          </span>
        </button>
        <div className="hidden shrink-0 text-right sm:block" title="Estimated impact on your AI visibility">
          <p className="font-display text-lg leading-none font-bold">{f.impact ?? "—"}</p>
          <p className="text-[10px] text-faint">impact</p>
        </div>
        <button onClick={onToggle} className={`grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-white ${open ? "rotate-180" : ""}`} aria-label="Details">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      {open && (
        <div className="typein border-t border-line/70 px-4 pt-3 pb-4 sm:pl-[60px]">
          <p className="text-sm leading-relaxed text-muted">{f.detail || "No extra detail for this fix."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {f.status === "todo" && (
              <button onClick={() => onMove(f, "in_progress")} className="h-9 rounded-full bg-black px-4 text-sm font-semibold text-white hover:bg-accent">
                Start this fix
              </button>
            )}
            {!done && (
              <button onClick={() => onMove(f, "done", ref.current)} className="h-9 rounded-full bg-good px-4 text-sm font-semibold text-white hover:brightness-110">
                Mark as done
              </button>
            )}
            {f.status !== "todo" && (
              <button onClick={() => onMove(f, "todo")} className="h-9 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-cream2">
                Move back to To do
              </button>
            )}
            {!done && (
              <button onClick={() => onMove(f, "dismissed")} className="h-9 rounded-full px-3 text-sm font-semibold text-muted hover:text-bad">
                Not relevant
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/* ------------------------------------------------------- website & history */

function WebsiteCard({ business }: { business: Business }) {
  const site = business.site;
  const checks = site?.checks ?? [];
  const passed = checks.filter((c) => c.ok).length;
  const pct = checks.length ? Math.round((passed / checks.length) * 100) : 0;
  return (
    <Reveal as="section" className="scroll-mt-24 rounded-[22px] border border-white/70 bg-white/85 p-6 shadow-[0_24px_50px_-36px_rgba(21,19,15,.45)] sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">Your website, as AI sees it</h2>
          <p className="mt-1 text-sm text-muted">
            {site ? `${site.origin.replace(/^https?:\/\/(www\.)?/, "")} · ${site.pagesRead} pages read` : "We couldn’t find a website for this business."}
          </p>
        </div>
        {checks.length > 0 && (
          <div className="flex items-center gap-3">
            <ScoreMini value={pct} />
            <span className="text-sm text-muted">
              <b className="text-ink">{passed}</b>/{checks.length} checks passed
            </span>
          </div>
        )}
      </div>
      {checks.length > 0 && (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[...checks].sort((a, z) => Number(a.ok) - Number(z.ok) || z.weight - a.weight).map((c, i) => (
            <li key={c.id} className="pop flex items-center gap-2.5 rounded-xl bg-cream2 px-3 py-2.5 text-sm" style={{ ["--d" as string]: `${Math.min(i, 12) * 35}ms` }}>
              <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${c.ok ? "bg-good/15 text-good" : "bg-bad/10 text-bad"}`}>{c.ok ? "✓" : "!"}</span>
              <span className="truncate">{c.title}</span>
            </li>
          ))}
        </ul>
      )}
    </Reveal>
  );
}

function ScoreMini({ value }: { value: number }) {
  const c = 2 * Math.PI * 15;
  const color = value >= 70 ? "#2E9E6B" : value >= 40 ? "#F2641E" : "#C0392B";
  return (
    <div className="relative size-12">
      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15" fill="none" stroke="#F1E9DF" strokeWidth="4" />
        <circle cx="18" cy="18" r="15" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[11px] font-bold">{value}%</span>
    </div>
  );
}

function HistoryCard({ scans }: { scans: DashScan[] }) {
  return (
    <Reveal as="section" className="scroll-mt-24 rounded-[22px] border border-white/70 bg-white/85 p-6 shadow-[0_24px_50px_-36px_rgba(21,19,15,.45)] sm:p-7">
      <h2 className="font-display text-xl font-bold">Scan history</h2>
      <ul className="mt-4 divide-y divide-line/70">
        {scans.slice(0, 12).map((s) => (
          <li key={s.id}>
            <Link href={`/scan/${s.share_token}`} className="group flex items-center gap-4 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cream2 font-display font-bold">{s.score ?? "—"}</span>
              <span className="min-w-0 flex-1">
                <b className="block text-sm">{new Date(s.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</b>
                <span className="text-xs text-muted">
                  {s.status === "done" ? "Finished" : s.status === "failed" ? "Failed" : "Running"}
                  {s.is_sample ? " · demo" : ""}
                </span>
              </span>
              <span className="flex -space-x-1.5" aria-hidden>
                {(["chatgpt", "gemini", "perplexity"] as EngineId[]).map((e) => (
                  <span key={e} className="grid size-6 place-items-center rounded-full border border-white bg-white shadow-sm">
                    <EngineLogo engine={e} className="size-3.5" />
                  </span>
                ))}
              </span>
              <span className="text-sm font-semibold text-accent transition group-hover:translate-x-1">View →</span>
            </Link>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

function EmptyState() {
  return (
    <section id="overview" className="grid items-center gap-6 rounded-[26px] bg-black p-8 text-white md:grid-cols-[1.2fr_1fr]">
      <div>
        <h1 className="font-display text-[clamp(28px,4vw,40px)] leading-[1.05] font-bold">Let&rsquo;s see what AI says about you</h1>
        <p className="mt-3 max-w-[52ch] text-white/70">
          Find your business and we&rsquo;ll ask ChatGPT, Google&rsquo;s AI, Gemini, Perplexity, Claude and Grok the questions your customers ask.
        </p>
        <Link href="/scan" className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent2">
          Run my free scan
        </Link>
      </div>
      <div className="mx-auto h-60 w-full max-w-[280px]">
        <BloomMascot mood="scanning" openness={0.4} className="size-full" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ icons */

function I({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}
function IconHome() {
  return <I><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1Z" /></I>;
}
function IconCheck() {
  return <I><rect x="4" y="4" width="16" height="16" rx="4" /><path d="m8.5 12.5 2.5 2.5 5-5.5" /></I>;
}
function IconSpark() {
  return <I><path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" /></I>;
}
function IconPeople() {
  return <I><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.8a3.3 3.3 0 0 1 0 6.4M18.5 14.8c1.8.8 2.8 2.6 3 5.2" /></I>;
}
function IconGlobe() {
  return <I><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5Z" /></I>;
}
function IconClock() {
  return <I><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></I>;
}
function IconBolt() {
  return <I><path d="M13 3 5 13.5h6L10 21l8-10.5h-6Z" /></I>;
}
