"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/app/logo";
import { BloomMascot, type ExampleAnswer, type HistoryPoint } from "@/components/report/overview";
import type { Business, EngineId, ScanReport } from "@/lib/scan/types";
import { removeDemoClient, type FixStatus } from "./actions";
import { TodaysBrief, TrafficCard } from "./brief";
import type { Brief } from "@/lib/brief";
import type { Traffic } from "@/lib/traffic";
import { ClientsView, CompetitorsView, ExecutiveOverview, RANGES, RecentReports, TasksView, card, type RangeId } from "./executive";
import { BillingView, type BillingSetup, type Credits, type Sub } from "./billing";
import type { OrgTier } from "@/lib/billing/org-plan";
import { PagesView, type PagesData } from "./pages-view";
import { EmptyState, FixBoard, HistoryCard, LocationView } from "./location-view";
import type { Client, DashFix, DashScan, EngineIssue } from "./types";
import { AdminView } from "./admin";
import { CalendarView } from "./calendar";
import { GrowthView } from "./growth";
import { WebsiteView, type WebsiteData } from "./website";
import { ENGINE_LABELS } from "@/lib/scan/types";

type LocItem = { id: string; name: string; city: string | null; plan: string; score: number | null };

type Props = {
  view: string;
  name: string;
  role: string;
  members: number;
  clients: Client[];
  email: string;
  orgName: string;
  locations: LocItem[];
  selected: { id: string; name: string; city: string | null; plan: string; placeId: string | null; setup: string } | null;
  scans: DashScan[];
  report: ScanReport | null;
  business: Business | null;
  engines: EngineId[];
  history: HistoryPoint[];
  example: ExampleAnswer | null;
  fixes: DashFix[];
  setFixStatus: (id: string, status: FixStatus) => Promise<{ ok: boolean }>;
  subs: Sub[];
  checkout: string | null;
  billingReady: boolean;
  credits: Credits | null;
  admin: boolean;
  accountPlan: OrgTier;
  billingSetup: BillingSetup;
  engineIssues: EngineIssue[];
  website: WebsiteData | null;
  brief: Brief | null;
  traffic: Traffic | null;
  appUrl: string;
  pages: PagesData | null;
};

type NavItem = { id: string; label: string; icon: ReactNode; badge?: number; tone?: "accent"; soon?: boolean };

const VIEWS: Record<string, { eyebrow: string; title?: string }> = {
  overview: { eyebrow: "Executive dashboard" },
  visibility: { eyebrow: "AI visibility" },
  clients: { eyebrow: "Operations", title: "Clients" },
  reports: { eyebrow: "Reports", title: "All reports" },
  competitors: { eyebrow: "Competitors", title: "Who AI picks instead" },
  recommendations: { eyebrow: "Recommendations", title: "Fix list" },
  tasks: { eyebrow: "Operations", title: "Tasks" },
  billing: { eyebrow: "Settings", title: "Billing & plans" },
  website: { eyebrow: "Website" },
  pages: { eyebrow: "SEO autopilot", title: "SEO pages" },
  growth: { eyebrow: "Growth tools", title: "Keywords, backlinks & Google profile" },
  admin: { eyebrow: "Visibloom team", title: "Admin" },
  calendar: { eyebrow: "Visibloom team", title: "Calendar" },
};

export function DashboardShell(p: Props) {
  const view = VIEWS[p.view] && ((p.view !== "admin" && p.view !== "calendar") || p.admin) ? p.view : "overview";
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [range, setRange] = useState<RangeId>("30");

  const openTasks = p.clients.flatMap((c) => c.fixes).filter((f) => f.status === "todo" || f.status === "in_progress").length;
  const nav: { title: string; items: NavItem[] }[] = [
    {
      title: "Main",
      items: [
        { id: "overview", label: "Overview", icon: <IconGrid /> },
        { id: "visibility", label: "AI Visibility", icon: <IconEye /> },
        { id: "reports", label: "Reports", icon: <IconDoc /> },
        { id: "competitors", label: "Competitors", icon: <IconPeople /> },
        { id: "recommendations", label: "Recommendations", icon: <IconBulb /> },
        { id: "website", label: "Website", icon: <IconGlobe /> },
        { id: "growth", label: "Growth tools", icon: <IconBulb /> },
        { id: "pages", label: "SEO pages", icon: <IconDoc />, badge: p.pages?.drafts.filter((d) => d.status === "pending").length || undefined, tone: "accent" },
      ],
    },
    {
      title: "Operations",
      items: [
        { id: "clients", label: "Clients", icon: <IconBuilding />, badge: p.clients.length },
        { id: "tasks", label: "Tasks", icon: <IconCheck />, badge: openTasks, tone: "accent" },
        { id: "team", label: "Team", icon: <IconTeam />, soon: true },
        { id: "integrations", label: "Integrations", icon: <IconPlug />, soon: true },
      ],
    },
    {
      title: "Coming soon",
      items: [
        { id: "social", label: "Social Media Automation", icon: <IconPlug />, soon: true },
        { id: "email-sms", label: "Email & SMS Marketing Automation", icon: <IconCal />, soon: true },
      ],
    },
    {
      title: "Settings",
      items: [
        { id: "billing", label: "Billing", icon: <IconCard /> },
        { id: "settings", label: "Settings", icon: <IconGear />, soon: true },
        ...(p.admin ? [{ id: "calendar", label: "Calendar", icon: <IconCal /> }, { id: "admin", label: "Admin", icon: <IconShield />, tone: "accent" as const }] : []),
      ],
    },
  ];

  // ⌘K / Ctrl+K opens search.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const sidebar = <Sidebar {...p} view={view} nav={nav} onNavigate={() => setMenuOpen(false)} />;
  const first = (p.name || p.email.split("@")[0] || "there").split(" ")[0];
  const firstName = first.charAt(0).toUpperCase() + first.slice(1);

  return (
    <div className="relative flex min-h-dvh overflow-x-clip bg-[#FBF7F2]">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(55%_45%_at_85%_0%,rgba(255,170,110,.22),rgba(251,247,242,0)_70%),radial-gradient(40%_40%_at_30%_100%,rgba(255,214,186,.35),rgba(251,247,242,0)_70%)]" />

      <aside className="sticky top-0 z-20 hidden h-dvh w-[272px] shrink-0 lg:block">{sidebar}</aside>

      <div className={`fixed inset-0 z-40 lg:hidden ${menuOpen ? "" : "pointer-events-none"}`} aria-hidden={!menuOpen}>
        <div className={`absolute inset-0 bg-black/30 transition-opacity ${menuOpen ? "opacity-100" : "opacity-0"}`} onClick={() => setMenuOpen(false)} />
        <div className={`absolute inset-y-0 left-0 w-[284px] max-w-[85vw] shadow-2xl transition-transform duration-300 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>{sidebar}</div>
      </div>

      <div className="relative min-w-0 flex-1">
        <TopBar {...p} onMenu={() => setMenuOpen(true)} onSearch={() => setSearchOpen(true)} />
        <main className="mx-auto max-w-[1320px] space-y-6 px-4 pt-4 pb-16 sm:px-6 lg:px-9">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-[.16em] text-accent uppercase">{VIEWS[view].eyebrow}</p>
              <h1 className="mt-1.5 font-display text-[28px] leading-tight font-bold sm:text-[34px]">
                {view === "overview" ? (
                  <>
                    Welcome back, {firstName} <span className="inline-block">👋</span>
                  </>
                ) : view === "visibility" ? (
                  (p.selected?.name ?? "AI visibility")
                ) : view === "website" ? (
                  `${p.selected?.name ?? "Your"} website`
                ) : (
                  VIEWS[view].title
                )}
              </h1>
            </div>
            {view === "overview" && (
              <label className="relative">
                <span className="sr-only">Period</span>
                <select
                  value={range}
                  onChange={(e) => setRange(e.target.value as RangeId)}
                  className={`${card} h-11 appearance-none rounded-2xl pr-10 pl-10 text-sm font-semibold outline-none focus:ring-2 focus:ring-accent/30`}
                >
                  {RANGES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <IconCal className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
                <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </label>
            )}
            {(view === "visibility" || view === "website" || view === "growth") && p.locations.length > 1 && <LocationPicker {...p} view={view} />}
          </div>

          {(view === "overview" || view === "visibility") && p.engineIssues.length > 0 && <EngineIssues issues={p.engineIssues} admin={p.admin} />}

          {view === "admin" && p.admin ? (
            <AdminView />
          ) : view === "calendar" && p.admin ? (
            <CalendarView />
          ) : p.clients.length === 0 ? (
            <EmptyState />
          ) : view === "overview" ? (
            <>
              {p.selected && (p.brief || p.traffic) && (
                <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                  {p.brief ? <TodaysBrief brief={p.brief} business={p.selected.name} locationId={p.selected.id} /> : <div />}
                  <TrafficCard traffic={p.traffic} locationId={p.selected.id} appUrl={p.appUrl} hasSite={Boolean(p.website?.site?.published)} compact />
                </div>
              )}
              <ExecutiveOverview clients={p.clients} members={p.members} range={range} />
            </>
          ) : view === "visibility" ? (
            <LocationView scans={p.scans} report={p.report} business={p.business} engines={p.engines} history={p.history} example={p.example} fixes={p.fixes} setFixStatus={p.setFixStatus} locationId={p.selected?.id} />
          ) : view === "clients" ? (
            <ClientsView clients={p.clients} canDelete={p.role === "owner"} />
          ) : view === "reports" ? (
            <RecentReports clients={p.clients} title="Every report" />
          ) : view === "competitors" ? (
            <CompetitorsView clients={p.clients} />
          ) : view === "recommendations" ? (
            <>
              {p.locations.length > 1 && (
                <div className="flex justify-end">
                  <LocationPicker {...p} view="recommendations" />
                </div>
              )}
              <FixBoard key={p.selected?.id} fixes={p.fixes} setFixStatus={p.setFixStatus} />
              <HistoryCard scans={p.scans} />
            </>
          ) : view === "website" ? (
            p.website && p.selected ? (
              <>
                <WebsiteView key={p.selected.id} data={p.website} locationId={p.selected.id} locationName={p.selected.name} />
                <TrafficCard traffic={p.traffic} locationId={p.selected.id} appUrl={p.appUrl} hasSite={Boolean(p.website.site?.published)} />
              </>
            ) : (
              <EmptyState />
            )
          ) : view === "growth" ? (
            p.selected ? <GrowthView key={p.selected.id} locationId={p.selected.id} business={p.selected.name} /> : <EmptyState />
          ) : view === "pages" ? (
            p.pages && p.selected ? <PagesView key={p.selected.id} data={p.pages} locationId={p.selected.id} /> : <EmptyState />
          ) : view === "billing" ? (
            <BillingView clients={p.clients} subs={p.subs} checkout={p.checkout} ready={p.billingReady} setup={p.billingSetup} />
          ) : (
            <TasksView clients={p.clients} />
          )}
        </main>
      </div>

      {searchOpen && <SearchPalette clients={p.clients} nav={nav} onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

/** Engines that mostly failed in the latest scan: say so, with what their API said. */
function EngineIssues({ issues, admin }: { issues: EngineIssue[]; admin: boolean }) {
  return (
    <div className="rounded-[20px] border border-warn/25 bg-[#FFF6E5] p-5">
      <p className="font-semibold text-[#7A4B00]">
        {issues.map((i) => ENGINE_LABELS[i.engine]).join(", ")} didn&rsquo;t answer in your latest scan, so {issues.length > 1 ? "they aren't" : "it isn't"} in your score.
      </p>
      {admin ? (
        <ul className="mt-2 space-y-1 font-mono text-xs break-words text-[#7A4B00]/90">
          {issues.map((i) => (
            <li key={i.engine}>
              <b>{ENGINE_LABELS[i.engine]}</b> ({i.failed}/{i.total} failed): {i.error}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-[#7A4B00]/80">We&rsquo;re on it. Re-scan later to include them.</p>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- sidebar */

function Sidebar({ view, nav, selected, onNavigate }: Props & { view: string; nav: { title: string; items: NavItem[] }[]; onNavigate: () => void }) {
  return (
    <nav className="flex h-full flex-col overflow-y-auto border-r border-[#F0E6DB] bg-white/80 px-4 py-6 backdrop-blur">
      <Link href="/dashboard" className="px-3" onClick={onNavigate}>
        <Logo />
      </Link>

      <div className="mt-6 space-y-5">
        {nav.map((g) => (
          <div key={g.title}>
            <p className="px-3 text-[11px] font-bold tracking-[.16em] text-faint uppercase">{g.title}</p>
            <ul className="mt-2 space-y-0.5">
              {g.items.map((n) => {
                const active = view === n.id;
                const inner = (
                  <>
                    <span className={active ? "text-accent" : "text-muted group-hover:text-ink"}>{n.icon}</span>
                    <span className="flex-1">{n.label}</span>
                    {n.soon && <span className="rounded-full bg-cream2 px-2 py-0.5 text-[10px] font-bold tracking-wide text-faint uppercase">Soon</span>}
                    {!!n.badge && (
                      <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold ${n.tone === "accent" ? "bg-accent text-white" : "bg-cream2 text-muted"}`}>{n.badge}</span>
                    )}
                  </>
                );
                const cls = `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${
                  active ? "bg-accent/10 font-semibold text-accent" : n.soon ? "cursor-default text-muted/70" : "text-ink/80 hover:bg-cream2 hover:text-ink"
                }`;
                return (
                  <li key={n.id}>
                    {n.soon ? (
                      <span className={cls} title="Coming soon">
                        {inner}
                      </span>
                    ) : (
                      <Link href={`/dashboard?view=${n.id}${selected && (n.id === "visibility" || n.id === "recommendations") ? `&loc=${selected.id}` : ""}`} onClick={onNavigate} className={cls} aria-current={active ? "page" : undefined}>
                        {inner}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-6">
        {selected?.plan === "free" ? (
          <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#FFF1E6] to-[#FFE2CC] p-4 pr-24">
            <p className="font-display text-[17px] font-bold">Upgrade to Pro</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">We do the fixes, monthly re-scans and your AI-ready website.</p>
            <Link href={`/dashboard?view=billing&loc=${selected.id}`} onClick={onNavigate} className="mt-3 inline-flex h-9 items-center rounded-full bg-accent px-4 text-xs font-bold text-white shadow-[0_10px_24px_-12px_rgba(212,80,15,.9)] hover:bg-accent2">
              Upgrade now
            </Link>
            <div className="absolute -right-3 -bottom-3 size-28">
              <BloomMascot mood="high" openness={0.9} className="size-full" />
            </div>
          </div>
        ) : (
          <Link href="/scan" onClick={onNavigate} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-black text-sm font-semibold text-white hover:bg-accent">
            + New scan
          </Link>
        )}
      </div>
    </nav>
  );
}

function LocationPicker({ locations, selected, view }: Props) {
  const router = useRouter();
  return (
    <label className="relative">
      <span className="sr-only">Client</span>
      <select
        value={selected?.id ?? ""}
        onChange={(e) => router.push(`/dashboard?view=${view}&loc=${e.target.value}`)}
        className={`${card} h-11 max-w-[280px] appearance-none rounded-2xl pr-10 pl-4 text-sm font-semibold outline-none focus:ring-2 focus:ring-accent/30`}
      >
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
            {l.score !== null ? ` · ${l.score}` : ""}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}

/* ----------------------------------------------------------------- top bar */

function TopBar({ name, email, role, clients, selected, scans, view, credits, admin, onMenu, onSearch }: Props & { onMenu: () => void; onSearch: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState<"bell" | "me" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("mousedown", on);
    return () => document.removeEventListener("mousedown", on);
  }, []);

  const events = clients
    .flatMap((c) => c.scans.map((s) => ({ s, c })))
    .sort((a, b) => b.s.created_at.localeCompare(a.s.created_at))
    .slice(0, 6);
  const [now] = useState(Date.now);
  const fresh = events.filter(({ s }) => now - Date.parse(s.finished_at ?? s.created_at) < 3 * 86_400_000).length;
  const latest = scans[0];
  const running = latest && (latest.status === "running" || latest.status === "queued");

  const rescan = async () => {
    if (!selected?.placeId) return router.push("/scan");
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/scans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ placeId: selected.placeId }) });
      const d = (await res.json()) as { token?: string; error?: string; needCredits?: boolean; setup?: string };
      if (d.token) router.push(`/scan/${d.token}`);
      else if (d.setup) router.push(d.setup);
      else if (d.needCredits) router.push("/dashboard?view=billing&need=credits");
      else setErr(d.error ?? "Couldn’t start a scan.");
    } catch {
      setErr("Couldn’t start a scan.");
    } finally {
      setBusy(false);
    }
  };

  const removeDemo = async () => {
    if (!selected || !confirm(`Remove “${selected.name}”? It's a made-up demo business, so nothing real is lost.`)) return;
    setBusy(true);
    const r = await removeDemoClient(selected.id);
    setBusy(false);
    if (r.ok) {
      router.push("/dashboard");
      router.refresh();
    } else setErr("Couldn’t remove it.");
  };

  const display = name || email.split("@")[0];
  return (
    <header className="sticky top-0 z-30 bg-[#FBF7F2]/80 backdrop-blur-md">
      <div ref={ref} className="mx-auto flex max-w-[1320px] items-center gap-3 px-4 py-4 sm:px-6 lg:px-9">
        <button onClick={onMenu} className="grid size-11 shrink-0 place-items-center rounded-2xl border border-line bg-white lg:hidden" aria-label="Open menu">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </button>

        <button onClick={onSearch} className={`${card} flex h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl px-4 text-left text-[15px] text-faint hover:border-accent/30 md:max-w-[520px]`}>
          <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className="flex-1 truncate">Search clients, tasks…</span>
          <kbd className="hidden rounded-lg border border-line bg-cream2 px-2 py-0.5 font-sans text-xs text-muted sm:block">⌘ K</kbd>
        </button>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {view === "visibility" && selected?.placeId?.startsWith("sample-") && (
            <button onClick={removeDemo} disabled={busy} className="hidden h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-bad/40 hover:text-bad disabled:opacity-60 sm:inline-flex" title="This business was made up for the demo">
              Demo business · Remove
            </button>
          )}
          {view === "visibility" && selected && !selected.placeId?.startsWith("sample-") && (
            <Link href={selected.setup} className="hidden h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-accent/40 sm:inline-flex" title="Read the website again, confirm the facts and choose new questions. The next scan uses them.">
              Redo setup
            </Link>
          )}
          {view === "visibility" && selected && !selected.placeId?.startsWith("sample-") && (
            <button onClick={rescan} disabled={busy || running} className="hidden h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(212,80,15,.9)] hover:bg-accent2 disabled:opacity-60 sm:inline-flex">
              <svg viewBox="0 0 24 24" className={`size-4 ${busy ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" />
              </svg>
              {running ? "Scanning…" : "Re-scan"}
            </button>
          )}

          {credits && admin && (
            <Link href="/dashboard?view=billing" className={`${card} flex h-12 items-center gap-2 rounded-2xl px-3.5 text-sm font-semibold hover:border-accent/40`} title="Internal AI usage pool (team only)">
              <svg viewBox="0 0 24 24" className="size-5 text-accent" fill="currentColor" aria-hidden>
                <path d="M13 2 4.5 13.2h6.3L9.6 22 19.5 9.8h-6.6Z" />
              </svg>
              <span className="tabular-nums">{credits.balance.toLocaleString("en-US")}</span>
              <span className="hidden font-normal text-muted sm:inline">credits</span>
            </Link>
          )}
          <div className="relative">
            <button onClick={() => setOpen(open === "bell" ? null : "bell")} className={`${card} relative grid size-12 place-items-center rounded-2xl`} aria-label="Notifications">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" />
              </svg>
              {fresh > 0 && <span className="absolute top-2.5 right-2.5 size-2.5 rounded-full bg-accent ring-2 ring-white" />}
            </button>
            {open === "bell" && (
              <div className="pop absolute top-14 right-0 z-40 w-[320px] overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-2xl">
                <p className="px-3 pt-1 pb-2 text-xs font-bold tracking-wider text-muted uppercase">Recent activity</p>
                {events.length === 0 && <p className="px-3 pb-3 text-sm text-muted">Nothing yet.</p>}
                {events.map(({ s, c }) => (
                  <Link key={s.id} href={`/scan/${s.share_token}`} className="flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-cream2">
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${s.status === "done" ? "bg-good" : s.status === "failed" ? "bg-bad" : "bg-accent"}`} />
                    <span className="min-w-0 text-sm">
                      <b className="block truncate">{c.name}</b>
                      <span className="text-muted">
                        {s.status === "done" ? `Report ready · score ${s.score ?? "—"}` : s.status === "failed" ? "Scan failed" : "Scan running"} · {ago(s.finished_at ?? s.created_at)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button onClick={() => setOpen(open === "me" ? null : "me")} className="flex items-center gap-3 rounded-2xl px-1.5 py-1 hover:bg-white/70" aria-label="Account">
              <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-[#FFB27D] to-accent font-display text-base font-bold text-white">{display.slice(0, 1).toUpperCase()}</span>
              <span className="hidden text-left md:block">
                <b className="block max-w-[160px] truncate text-[15px]">{display}</b>
                <span className="block text-xs text-muted capitalize">{role === "owner" ? (clients.length > 1 ? "Agency owner" : "Owner") : role}</span>
              </span>
              <svg viewBox="0 0 24 24" className="hidden size-4 text-muted md:block" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {open === "me" && (
              <div className="pop absolute top-14 right-0 z-40 w-60 overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-2xl">
                <p className="truncate px-3 py-2 text-xs text-muted">{email}</p>
                <Link href="/scan" className="block rounded-xl px-3 py-2 text-sm hover:bg-cream2">
                  New scan
                </Link>
                <Link href="/dashboard?view=billing" className="block rounded-xl px-3 py-2 text-sm hover:bg-cream2">
                  Billing & plans
                </Link>
                <form action="/auth/signout" method="post">
                  <button className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-bad hover:bg-bad/5">Sign out</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
      {err && <p className="mx-auto max-w-[1320px] px-4 pb-2 text-sm text-bad sm:px-6 lg:px-9">{err}</p>}
    </header>
  );
}

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
}

/* ----------------------------------------------------------------- search */

function SearchPalette({ clients, nav, onClose }: { clients: Client[]; nav: { title: string; items: NavItem[] }[]; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const items = useMemo(() => {
    const all = [
      ...nav.flatMap((g) => g.items.filter((n) => !n.soon).map((n) => ({ k: `n${n.id}`, label: n.label, sub: "Go to", href: `/dashboard?view=${n.id}` }))),
      ...clients.map((c) => ({ k: `c${c.id}`, label: c.name, sub: [c.category, c.city].filter(Boolean).join(" · ") || "Client", href: `/dashboard?view=visibility&loc=${c.id}` })),
      ...clients.flatMap((c) =>
        c.fixes.filter((f) => f.status === "todo" || f.status === "in_progress").map((f) => ({ k: `f${f.id}`, label: f.title, sub: `Task · ${c.name}`, href: `/dashboard?view=recommendations&loc=${c.id}` })),
      ),
    ];
    const t = q.trim().toLowerCase();
    return (t ? all.filter((x) => `${x.label} ${x.sub}`.toLowerCase().includes(t)) : all).slice(0, 9);
  }, [q, clients, nav]);
  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-start bg-black/25 px-4 pt-[12vh] backdrop-blur-sm" onClick={onClose}>
      <div className="pop mx-auto w-full max-w-[560px] overflow-hidden rounded-3xl border border-line bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setI(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setI((x) => Math.min(items.length - 1, x + 1));
            if (e.key === "ArrowUp") setI((x) => Math.max(0, x - 1));
            if (e.key === "Enter" && items[i]) go(items[i].href);
          }}
          placeholder="Search clients, tasks, pages…"
          className="h-14 w-full border-b border-line px-5 text-base outline-none"
        />
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-4 text-sm text-muted">No matches.</li>}
          {items.map((x, j) => (
            <li key={x.k}>
              <button onMouseEnter={() => setI(j)} onClick={() => go(x.href)} className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left ${i === j ? "bg-accent/10" : ""}`}>
                <b className="truncate text-sm">{x.label}</b>
                <span className="shrink-0 text-xs text-muted">{x.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ icons */

const ico = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function S({ children, className = "size-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...ico} aria-hidden>
      {children}
    </svg>
  );
}
const IconGrid = () => (
  <S>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
  </S>
);
const IconEye = () => (
  <S>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </S>
);
const IconDoc = () => (
  <S>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </S>
);
const IconPeople = () => (
  <S>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.8a3.3 3.3 0 0 1 0 6.4M18.5 14.8c1.8.8 2.8 2.6 3 5.2" />
  </S>
);
const IconBulb = () => (
  <S>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" />
  </S>
);
const IconBuilding = () => (
  <S>
    <path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6M8 10h.01M12 10h.01M16 10h.01" />
  </S>
);
const IconCheck = () => (
  <S>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <path d="m8 12 3 3 5-6" />
  </S>
);
const IconTeam = () => (
  <S>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.6-3.6 3.3-5.5 7-5.5s6.4 1.9 7 5.5" />
  </S>
);
const IconPlug = () => (
  <S>
    <path d="M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0ZM12 17v4" />
  </S>
);
const IconCard = () => (
  <S>
    <rect x="3" y="5.5" width="18" height="13" rx="3" />
    <path d="M3 10h18M7 15h4" />
  </S>
);
const IconGear = () => (
  <S>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </S>
);
function IconCal({ className }: { className?: string }) {
  return (
    <S className={className}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </S>
  );
}
const IconGlobe = () => (
  <S>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
  </S>
);
const IconShield = () => (
  <S>
    <path d="M12 3 5 6v5c0 4.4 3 8.3 7 10 4-1.7 7-5.6 7-10V6Z" />
    <path d="m9 12 2 2 4-4" />
  </S>
);
