import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-cream2/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5">
          <Link href="/" className="font-display text-lg font-bold tracking-tight">
            Visibloom<span className="text-accent">.</span>
          </Link>
          <Suspense fallback={<span className="h-4 w-40 animate-pulse rounded bg-line" />}>
            <Account />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-[1180px] px-5 py-10">
        {isSupabaseConfigured ? (
          <Suspense fallback={<DashboardSkeleton />}>
            <Overview />
          </Suspense>
        ) : (
          <p className="rounded-card bg-card p-6 text-muted">Supabase isn&rsquo;t configured yet.</p>
        )}
      </main>
    </div>
  );
}

async function Account() {
  if (!isSupabaseConfigured) return null;
  const user = await requireUser();
  return (
    <form action="/auth/signout" method="post" className="flex items-center gap-4 text-sm">
      <span className="hidden text-muted sm:inline">{user.email}</span>
      <button className="rounded-full border border-line bg-white px-4 py-2 font-semibold hover:bg-cream">
        Sign out
      </button>
    </form>
  );
}

async function Overview() {
  await requireUser();
  const supabase = await supabaseServer();
  const { data: memberships } = await supabase
    .from("org_members")
    .select("role, orgs(id, name, locations(id, name, city, plan, scans(score, status, share_token, created_at, is_sample), fixes(id, title, lever, impact, effort, status)))")
    .limit(1);

  const org = memberships?.[0]?.orgs as unknown as
    | {
        id: string;
        name: string;
        locations: {
          id: string;
          name: string;
          city: string | null;
          plan: string;
          scans: { score: number | null; status: string; share_token: string; created_at: string; is_sample: boolean }[];
          fixes: { id: string; title: string; lever: string; impact: number | null; effort: string | null; status: string }[];
        }[];
      }
    | undefined;
  const locations = org?.locations ?? [];

  return (
    <>
      <p className="text-sm font-semibold text-muted">{org?.name ?? "Your business"}</p>
      <h1 className="mt-1 text-[clamp(28px,4vw,40px)] leading-[1.05] font-bold">
        {locations.length ? "Your AI visibility" : "Let’s see what AI says about you"}
      </h1>

      {locations.length === 0 ? (
        <section className="mt-8 grid gap-6 rounded-card border border-line bg-card p-8 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <h2 className="text-xl font-bold">Add your first location</h2>
            <p className="mt-2 max-w-[52ch] text-muted">
              Find your business on Google and we&rsquo;ll ask ChatGPT, Gemini, Perplexity and
              Google&rsquo;s AI the questions your customers ask, then show you who they recommend.
            </p>
            <Link
              href="/scan"
              className="mt-6 inline-flex h-12 items-center rounded-full bg-black px-6 font-semibold text-[#FBF7F0] hover:bg-accent"
            >
              Run my free scan
            </Link>
          </div>
          <ol className="space-y-3 text-sm">
            {["Find your business", "We ask 4 AI engines", "See your score & fixes"].map((s, i) => (
              <li key={s} className="flex items-center gap-3 rounded-xl bg-cream2 p-3">
                <span className="grid size-7 place-items-center rounded-full bg-accent font-display text-xs font-bold text-white">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <>
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {locations.map((l) => {
            const latest = [...(l.scans ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
            return (
              <li key={l.id} className="flex items-center justify-between gap-4 rounded-card border border-line bg-card p-6">
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold">{l.name}</p>
                  <p className="text-sm text-muted">
                    {l.city ?? "—"} · {l.plan} plan
                    {latest?.is_sample ? " · demo scan" : ""}
                  </p>
                  {latest && (
                    <Link href={`/scan/${latest.share_token}`} className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">
                      {latest.status === "done" ? "View latest report" : "Scan in progress…"}
                    </Link>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-4xl font-bold leading-none">{latest?.score ?? "—"}</p>
                  <p className="mt-1 text-xs text-faint">AI visibility</p>
                </div>
              </li>
            );
          })}
        </ul>
        <FixPanel locations={locations} />
        </>
      )}
    </>
  );
}

function FixPanel({
  locations,
}: {
  locations: { id: string; name: string; fixes: { id: string; title: string; lever: string; impact: number | null; effort: string | null; status: string }[] }[];
}) {
  const open = locations
    .flatMap((l) => (l.fixes ?? []).map((f) => ({ ...f, location: l.name })))
    .filter((f) => f.status === "todo" || f.status === "in_progress")
    .sort((a, b) => (b.impact ?? 0) - (a.impact ?? 0));
  const multi = locations.length > 1;
  return (
    <section className="mt-8 rounded-card border border-line bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Your fix list</h2>
          <p className="mt-1 text-sm text-muted">What to change so AI names you, most impact first.</p>
        </div>
        <span className="text-sm text-faint">{open.length} open</span>
      </div>
      {open.length === 0 ? (
        <p className="mt-5 rounded-xl bg-cream2 p-4 text-sm text-muted">
          Your fixes appear here after a real scan finishes. Demo scans don&rsquo;t create fixes.
        </p>
      ) : (
        <ol className="mt-5 space-y-2">
          {open.slice(0, 8).map((f, n) => (
            <li key={f.id} className="flex items-center gap-4 rounded-xl bg-cream2 px-4 py-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent font-display text-xs font-bold text-white">{n + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{f.title}</p>
                {multi && <p className="text-xs text-faint">{f.location}</p>}
              </div>
              {f.effort === "low" && <span className="hidden rounded-full bg-good/10 px-2 py-0.5 text-[11px] font-semibold text-good sm:inline">Quick win</span>}
              <span className="shrink-0 font-display font-bold">{f.impact ?? "—"}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-busy>
      <div className="h-4 w-32 animate-pulse rounded bg-line" />
      <div className="h-10 w-80 animate-pulse rounded bg-line" />
      <div className="h-48 animate-pulse rounded-card bg-card" />
    </div>
  );
}
