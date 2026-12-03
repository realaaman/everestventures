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
    .select("role, orgs(id, name, locations(id, name, city, plan))")
    .limit(1);

  const org = memberships?.[0]?.orgs as unknown as
    | { id: string; name: string; locations: { id: string; name: string; city: string | null; plan: string }[] }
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
            <button
              disabled
              className="mt-6 h-12 rounded-full bg-black px-6 font-semibold text-[#FBF7F0] opacity-60"
              title="Arrives with the scan (milestone 1)"
            >
              Run my free scan
            </button>
            <p className="mt-2 text-xs text-faint">The scan arrives in the next milestone.</p>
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
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {locations.map((l) => (
            <li key={l.id} className="rounded-card border border-line bg-card p-6">
              <p className="font-display text-lg font-bold">{l.name}</p>
              <p className="text-sm text-muted">
                {l.city ?? "—"} · {l.plan} plan
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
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
