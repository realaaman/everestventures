import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { exampleAnswer } from "@/lib/scan/store";
import type { Business, EngineId, ScanReport } from "@/lib/scan/types";
import { supabaseServer } from "@/lib/supabase/server";
import { isBillingConfigured } from "@/lib/billing/authorize-net";
import { creditBalance, creditHistory, ensureStarterCredits } from "@/lib/billing/credits";
import { isAdminEmail } from "@/lib/admin";
import { orgPlan } from "@/lib/billing/org-plan";
import { domainsConfigured } from "@/lib/sites/domains";
import { promptsToWin } from "@/lib/sites/automation";
import { publicUrl, sitesRoot } from "@/lib/sites/store";
import type { SiteRow } from "@/lib/sites/types";
import { setFixStatus } from "./actions";
import type { EngineIssue } from "./types";
import type { WebsiteData } from "./website";
import type { Sub } from "./billing";
import { DashboardShell } from "./dashboard-shell";
import type { DashFix, DashScan } from "./types";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage({ searchParams }: { searchParams: Promise<{ loc?: string; view?: string; checkout?: string }> }) {
  if (!isSupabaseConfigured) {
    return <p className="m-10 rounded-card bg-card p-6 text-muted">Supabase isn&rsquo;t configured yet.</p>;
  }
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

type Loc = {
  id: string;
  name: string;
  city: string | null;
  category: string | null;
  plan: string;
  google_place_id: string | null;
  created_at: string;
  scans: DashScan[];
  fixes: DashFix[];
};

async function Dashboard({ searchParams }: { searchParams: Promise<{ loc?: string; view?: string; checkout?: string }> }) {
  const { loc: wanted, view, checkout } = await searchParams;
  const user = await requireUser(view && /^[a-z]+$/.test(view) ? `/dashboard?view=${view}` : "/dashboard");
  const supabase = await supabaseServer();
  const { data: claims } = await supabase.auth.getClaims();
  const meta = (claims?.claims?.user_metadata ?? {}) as { full_name?: string; name?: string };
  const { data: memberships } = await supabase
    .from("org_members")
    .select(
      "role, orgs(id, name, org_members(user_id), locations(id, name, city, category, plan, google_place_id, created_at, scans(id, score, status, share_token, created_at, finished_at, is_sample, engine_scores:report->engineScores, named:report->namedCount, answered:report->answeredCount, competitors:report->competitors), fixes(id, title, detail, lever, impact, effort, status, created_at, done_at)))",
    )
    .limit(1);
  const role = (memberships?.[0]?.role as string | undefined) ?? "owner";
  const org = memberships?.[0]?.orgs as unknown as { id: string; name: string; org_members: { user_id: string }[]; locations: Loc[] } | undefined;
  const locations = org?.locations ?? [];
  const loc = locations.find((l) => l.id === wanted) ?? locations[0];

  // The selected location's latest finished scan: the full report behind the dashboard.
  const scans: DashScan[] = [...(loc?.scans ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const latestDone = scans.find((s) => s.status === "done");
  let report: ScanReport | null = null;
  let business: Business | null = null;
  let engines: EngineId[] = [];
  let example = null;
  if (latestDone) {
    const { data: s } = await supabase.from("scans").select("report, business, engines, scan_prompts(id, text, position)").eq("id", latestDone.id).maybeSingle();
    report = (s?.report as ScanReport | null) ?? null;
    business = (s?.business as Business | null) ?? null;
    engines = (s?.engines as EngineId[] | null) ?? [];
    const prompts = [...((s?.scan_prompts as { id: string; text: string; position: number }[] | null) ?? [])].sort((a, b) => a.position - b.position);
    example = await exampleAnswer(latestDone.id, prompts).catch(() => null);
  }

  // Engines that failed in the latest scan, with what their API said.
  let engineIssues: EngineIssue[] = [];
  if (latestDone && !latestDone.is_sample) {
    const { data: ans } = await supabase.from("scan_answers").select("engine, error").eq("scan_id", latestDone.id);
    const by = new Map<string, { failed: number; total: number; error: string | null }>();
    for (const a of ans ?? []) {
      const r = by.get(a.engine as string) ?? { failed: 0, total: 0, error: null };
      r.total++;
      if (a.error) {
        r.failed++;
        r.error ??= a.error as string;
      }
      by.set(a.engine as string, r);
    }
    engineIssues = [...by.entries()].filter(([, r]) => r.failed > 0 && r.failed >= r.total / 2).map(([engine, r]) => ({ engine: engine as EngineId, ...r, error: r.error ?? "" }));
  }

  // The selected business's website.
  let website: WebsiteData | null = null;
  if (loc) {
    const { data: siteRow } = await supabase.from("sites").select("*").eq("location_id", loc.id).maybeSingle();
    const site = (siteRow as SiteRow | null) ?? null;
    website = {
      site,
      url: site ? publicUrl(site) : null,
      tier: loc.plan === "growth" ? "growth" : loc.plan === "pro" ? "pro" : "free",
      toWin: promptsToWin(report, site?.content.pages ?? []),
      hasScan: Boolean(latestDone),
      domainsReady: domainsConfigured(),
      sitesRoot: sitesRoot(),
    };
  }
  const history = scans
    .filter((s) => s.status === "done" && !s.is_sample && s.score !== null)
    .map((s) => ({ date: s.finished_at ?? s.created_at, score: s.score as number }))
    .reverse();

  const { data: subs } = await supabase.from("subscriptions").select("location_id, plan, billing_interval, status, current_period_end, amount").order("created_at", { ascending: false });

  // Credits (starter credits are granted once per org).
  let credits: { balance: number; history: { delta: number; reason: string; created_at: string }[] } | null = null;
  if (org?.id) {
    await ensureStarterCredits(org.id);
    const balance = await creditBalance(org.id).catch(() => null);
    if (balance !== null) credits = { balance, history: await creditHistory(org.id) };
  }

  const admin = isAdminEmail(user.email);
  const accountPlan = org?.id ? await orgPlan(org.id).catch(() => "free" as const) : "free";
  const fullName = meta.full_name || meta.name || "";
  return (
    <DashboardShell
      view={view ?? "overview"}
      name={fullName}
      role={role}
      members={org?.org_members?.length ?? 1}
      clients={locations.map((l) => ({ id: l.id, name: l.name, city: l.city, category: l.category, plan: l.plan, createdAt: l.created_at, scans: [...l.scans].sort((a, b) => b.created_at.localeCompare(a.created_at)), fixes: l.fixes }))}
      email={user.email ?? ""}
      orgName={org?.name ?? "Your business"}
      locations={locations.map((l) => ({ id: l.id, name: l.name, city: l.city, plan: l.plan, score: [...l.scans].sort((a, b) => b.created_at.localeCompare(a.created_at)).find((s) => s.status === "done")?.score ?? null }))}
      selected={loc ? { id: loc.id, name: loc.name, city: loc.city, plan: loc.plan, placeId: loc.google_place_id } : null}
      scans={scans}
      report={report}
      business={business}
      engines={engines}
      history={history}
      example={example}
      fixes={loc?.fixes ?? []}
      setFixStatus={setFixStatus}
      subs={(subs ?? []) as Sub[]}
      checkout={checkout && /^VB[0-9A-F]{10,16}$/.test(checkout) ? checkout : null}
      billingReady={isBillingConfigured()}
      credits={credits}
      admin={admin}
      accountPlan={accountPlan}
      engineIssues={engineIssues}
      website={website}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex min-h-dvh">
      <div className="hidden w-[264px] shrink-0 border-r border-line bg-cream2 lg:block" />
      <div className="flex-1 space-y-5 p-8" aria-busy>
        <div className="h-10 w-72 animate-pulse rounded-xl bg-line" />
        <div className="h-56 animate-pulse rounded-[22px] bg-white/70" />
        <div className="grid gap-5 md:grid-cols-2">
          <div className="h-52 animate-pulse rounded-[22px] bg-white/70" />
          <div className="h-52 animate-pulse rounded-[22px] bg-white/70" />
        </div>
        <Link href="/" className="sr-only">
          Home
        </Link>
      </div>
    </div>
  );
}
