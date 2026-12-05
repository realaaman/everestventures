import Link from "next/link";
import { EngineLogo } from "@/components/app/engine-logo";
import { TOOL_PAGES } from "@/lib/tools";

const ENGINES = ["chatgpt", "google_aio", "google_ai_mode", "gemini", "perplexity", "claude"] as const;

/** Below the live progress: what Visibloom does beyond one check, and more free tools. */
export function GeoWaitExtras() {
  const tools = TOOL_PAGES.filter((t) => t.slug !== "geo-rank-tracker");
  return (
    <div className="mx-auto grid max-w-[1180px] gap-6 px-5 pb-16">
      <section className="relative overflow-hidden rounded-[32px] bg-black p-7 text-white sm:p-10">
        <div aria-hidden className="absolute -right-24 -bottom-24 size-72 rounded-full bg-accent/30 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Beyond one check</p>
            <h2 className="mt-2 max-w-[22ch] font-display text-[30px] leading-tight font-bold sm:text-[38px]">Don’t just see the gap. Let Visibloom close it.</h2>
            <p className="mt-3 max-w-[54ch] text-white/70">Visibloom tracks your prompts on every major AI engine, then does the fixing for you: answer pages, listings, FAQ content and a fast, AI-readable website built from your reviews.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/plans" className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold hover:bg-accent2">
                Start your 7-day free trial
              </Link>
              <Link href="/report/sample" className="inline-flex h-12 items-center rounded-full bg-white/10 px-6 font-semibold hover:bg-white/20">
                See a full sample report
              </Link>
            </div>
          </div>
          <ul className="grid gap-3 text-[15px]">
            {[
              ["Continuous tracking", "Your prompts re-checked on a schedule, with history and alerts."],
              ["Done-for-you fixes", "Pages and content written for the questions you’re losing."],
              ["Six AI engines", "ChatGPT, Google AI Overviews, AI Mode, Gemini, Perplexity and Claude."],
              ["Agency-ready reports", "White-label decks your clients can present."],
            ].map(([k, d]) => (
              <li key={k} className="flex gap-3 rounded-2xl bg-white/5 p-4">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold">✓</span>
                <span>
                  <b>{k}</b>
                  <span className="block text-sm text-white/60">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-8 flex flex-wrap items-center gap-2 border-t border-white/10 pt-6 text-sm text-white/60">
          Tracks
          {ENGINES.map((e) => (
            <span key={e} className="grid size-9 place-items-center rounded-full bg-white">
              <EngineLogo engine={e} className="size-5" />
            </span>
          ))}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-bold">More free AI visibility tools</h2>
          <Link href="/free-tools" className="text-sm font-semibold text-accent hover:underline">
            All free tools →
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/free-ai-audit" className="rounded-[22px] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">Most popular</p>
            <p className="mt-1 font-display text-lg font-bold">Free AI Visibility Audit</p>
            <p className="mt-1 text-sm text-muted">Your score on every AI engine, competitors and a ranked fix list.</p>
          </Link>
          {tools.slice(0, 8).map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="rounded-[22px] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center gap-2">
                {t.engine ? <EngineLogo engine={t.engine} className="size-5" /> : <span className="grid size-5 place-items-center rounded-full bg-accent text-[9px] font-bold text-white">{t.badge ?? "vs"}</span>}
                <p className="font-display text-lg font-bold">{t.label}</p>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{t.lead}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
