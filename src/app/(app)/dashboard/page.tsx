import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { exampleAnswer } from "@/lib/scan/store";
import type { Business, EngineId, ScanReport } from "@/lib/scan/types";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { isBillingConfigured } from "@/lib/billing/authorize-net";
import { creditBalance, creditHistory, ensureStarterCredits } from "@/lib/billing/credits";
import { isAdminEmail } from "@/lib/admin";
import { orgPlan } from "@/lib/billing/org-plan";
import { domainsConfigured } from "@/lib/sites/domains";
import { promptsToWin } from "@/lib/sites/automation";
import { publicUrl, sitesRoot } from "@/lib/sites/store";
import type { SiteRow } from "@/lib/sites/types";
import { SITE_TIERS, tierOf } from "@/lib/sites/tiers";
import type { PagesData } from "./pages-view";
import { setFixStatus } from "./actions";
import type { EngineIssue } from "./types";
import type { WebsiteData } from "./website";
import type { BillingSetup, Sub } from "./billing";
import { trialAvailable } from "@/lib/billing/service";
import { SALE_PLANS, isSalePlan } from "@/lib/billing/plans";
import { DashboardShell } from "./dashboard-shell";
import { buildBrief, type Brief } from "@/lib/brief";
import { summarizeTraffic, type Traffic, type ViewRow } from "@/lib/traffic";
import { siteUrl } from "@/lib/env";
import type { DashFix, DashScan } from "./types";

export const metadata: Metadata = { title: "Dashboard" };

type Params = { loc?: string; view?: string; checkout?: string; plan?: string; q?: string; e?: string; b?: string; d?: string; i?: string };

export default function DashboardPage({ searchParams }: { searchParams: Promise<Params> }) {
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

async function Dashboard({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const { loc: wanted, view, checkout } = params;
  // Keep a picked plan through sign-in, so checkout opens when they land.
  const keep = new URLSearchParams();
  if (view && /^[a-z]+$/.test(view)) keep.set("view", view);
  for (const k of ["plan", "q", "e", "b", "d", "i"] as const) if (params[k] && /^[a-z0-9_,]{1,80}$/.test(params[k]!)) keep.set(k, params[k]!);
  const user = await requireUser(keep.size ? `/dashboard?${keep}` : "/dashboard");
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
      tier: tierOf(loc.plan),
      toWin: promptsToWin(report, site?.content.pages ?? []),
      hasScan: Boolean(latestDone),
      domainsReady: domainsConfigured(),
      sitesRoot: sitesRoot(),
    };
  }
  // SEO pages: drafts waiting for approval, and what's been published or approved.
  let pages: PagesData | null = null;
  if (loc) {
    const { data: drafts, error: draftsError } = await supabase.from("page_drafts").select("id, source, status, page, created_at").eq("location_id", loc.id).neq("status", "rejected").order("created_at", { ascending: false }).limit(200);
    const { data: flag } = await supabase.from("locations").select("autopublish_pages").eq("id", loc.id).maybeSingle();
    const { allowance, usage } = await import("@/lib/billing/usage");
    const [allow, use] = org?.id ? await Promise.all([allowance(org.id), usage(org.id)]) : [null, null];
    const site = website?.site;
    const { connectionsFor } = await import("@/lib/integrations");
    const links = await connectionsFor(loc.id);
    pages = {
      links,
      paid: tierOf(loc.plan) !== "free",
      ready: !draftsError,
      drafts: (drafts ?? []) as PagesData["drafts"],
      autopublish: Boolean((flag as { autopublish_pages?: boolean } | null)?.autopublish_pages),
      limit: allow?.articles ?? SITE_TIERS[tierOf(loc.plan)].pagesPerMonth,
      used: use?.articles ?? 0,
      siteUrl: site?.published ? website?.url ?? null : null,
      business: loc.name,
    };
  }
  const history = scans
    .filter((s) => s.status === "done" && !s.is_sample && s.score !== null)
    .map((s) => ({ date: s.finished_at ?? s.created_at, score: s.score as number }))
    .reverse();

  // trial_ends_at arrives with the credit-pool migration; read without it until then.
  const withTrial = await supabase.from("subscriptions").select("location_id, plan, billing_interval, status, current_period_end, amount, trial_ends_at").order("created_at", { ascending: false });
  const subs: Sub[] = withTrial.error
    ? (((await supabase.from("subscriptions").select("location_id, plan, billing_interval, status, current_period_end, amount").order("created_at", { ascending: false })).data ?? []) as Sub[])
    : ((withTrial.data ?? []) as Sub[]);

  // Credits (starter credits are granted once per org).
  let credits: { balance: number; history: { delta: number; reason: string; created_at: string }[] } | null = null;
  if (org?.id) {
    await ensureStarterCredits(org.id);
    const balance = await creditBalance(org.id).catch(() => null);
    if (balance !== null) credits = { balance, history: await creditHistory(org.id) };
  }

  // Billing: live pricing, what the account may use and has used, and its add-ons.
  const { getPricing } = await import("@/lib/billing/pricing");
  const { allowance, usage } = await import("@/lib/billing/usage");
  // These don't depend on each other, so they run together (one round trip, not four).
  const [pricing, [billAllow, billUse, addonRows], trialOk, accountPlan] = await Promise.all([
    getPricing(),
    org?.id
      ? Promise.all([allowance(org.id).catch(() => null), usage(org.id).catch(() => null), supabaseAdmin().from("plan_addons").select("id, addon, status, price, current_period_end").eq("org_id", org.id).neq("status", "canceled").order("created_at")])
      : Promise.resolve([null, null, { data: null }] as [null, null, { data: null }]),
    org?.id ? trialAvailable(org.id).catch(() => false) : Promise.resolve(false),
    org?.id ? orgPlan(org.id).catch(() => "free" as const) : Promise.resolve("free" as const),
  ]);
  const setup: BillingSetup = {
    trialOk,
    want: isSalePlan(params.plan) ? params.plan : undefined,
    interval: params.i === "year" ? "year" : "month",
    plans: SALE_PLANS.map((id) => ({ id, plan: pricing.plans[id] })),
    promo: pricing.promo,
    addons: pricing.addons,
    allowance: billAllow,
    usage: billUse,
    active: ((addonRows as { data: unknown }).data ?? []) as BillingSetup["active"],
    owner: role === "owner",
  };

  // Website traffic (the last 8 weeks) and today's brief for the selected business.
  const today = new Date().toISOString().slice(0, 10);
  let traffic: Traffic | null = null;
  if (loc) {
    const since = new Date(Date.parse(today) - 56 * 86_400_000).toISOString().slice(0, 10);
    const { data: rows, error } = await supabase.from("site_views").select("day, property, source, path, views").eq("location_id", loc.id).gte("day", since);
    if (!error) traffic = summarizeTraffic((rows ?? []) as ViewRow[], today);
  }
  let brief: Brief | null = null;
  if (report && latestDone && !latestDone.is_sample) {
    const prevScan = scans.filter((x) => x.status === "done" && !x.is_sample && x.id !== latestDone.id)[0];
    const { data: prev } = prevScan ? await supabase.from("scans").select("report").eq("id", prevScan.id).maybeSingle() : { data: null };
    const weekAgo = Date.parse(today) - 7 * 86_400_000;
    brief = buildBrief({
      latest: report,
      prev: (prev?.report as ScanReport | null) ?? null,
      prevAt: prevScan ? (prevScan.finished_at ?? prevScan.created_at) : null,
      fixes: loc?.fixes ?? [],
      traffic,
      siteActions: (website?.site?.automation ?? []).filter((r) => Date.parse(r.at) >= weekAgo).flatMap((r) => r.actions),
    });
  }

  const admin = isAdminEmail(user.email);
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
      selected={loc ? { id: loc.id, name: loc.name, city: loc.city, plan: loc.plan, placeId: loc.google_place_id, setup: `/scan?q=${encodeURIComponent(business?.website ?? [loc.name, loc.city].filter(Boolean).join(" "))}` } : null}
      scans={scans}
      report={report}
      business={business}
      engines={engines}
      history={history}
      example={example}
      fixes={loc?.fixes ?? []}
      setFixStatus={setFixStatus}
      subs={subs}
      checkout={checkout && /^VB[0-9A-F]{10,16}$/.test(checkout) ? checkout : null}
      billingReady={isBillingConfigured()}
      credits={credits}
      billingSetup={setup}
      admin={admin}
      accountPlan={accountPlan}
      engineIssues={engineIssues}
      website={website}
      brief={brief}
      traffic={traffic}
      appUrl={siteUrl()}
      pages={pages}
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
