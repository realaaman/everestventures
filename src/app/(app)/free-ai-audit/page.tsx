import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader } from "@/components/app/brand-header";
import { EngineLogo } from "@/components/app/engine-logo";
import { AuditForm } from "./form";

export const metadata: Metadata = {
  title: "Free AI visibility audit",
  description: "See what ChatGPT, Google’s AI, Gemini, Perplexity and Claude say about your business, which competitors they recommend instead, and what to fix first. Free, no card.",
  alternates: { canonical: "/free-ai-audit" },
};

const ENGINES = ["chatgpt", "google_aio", "google_ai_mode", "gemini", "perplexity", "claude"] as const;

export default function FreeAuditPage() {
  return (
    <div className="min-h-dvh">
      <BrandHeader
        right={
          <div className="flex items-center gap-2">
            <Link href="/report/sample" className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold hover:text-accent sm:inline-flex">
              Sample report
            </Link>
            <Link href="/login" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
              Sign in
            </Link>
          </div>
        }
      />

      <main className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-accent/10 blur-3xl" />
        <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-12 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:py-20">
          <section>
            <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Free tool · AI visibility audit</p>
            <h1 className="mt-4 font-display text-[40px] leading-[1.02] font-bold sm:text-[56px]">
              Find out if AI recommends you, <span className="text-accent">and what to fix first.</span>
            </h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted">
              We ask the AI assistants your customers use the questions they really ask, then show you who gets recommended, the sites AI trusts, and the first fixes to make.
            </p>
            <ul className="mt-7 grid gap-3 text-[15px]">
              {[
                "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude in one run",
                "A few minutes, with no card needed",
                "A report you can share, emailed to you when it’s ready",
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">✓</span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap items-center gap-2">
              {ENGINES.map((e) => (
                <span key={e} className="grid size-10 place-items-center rounded-full bg-white shadow-sm">
                  <EngineLogo engine={e} className="size-5" />
                </span>
              ))}
            </div>
            <Link href="/report/sample" className="mt-8 inline-flex h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-5 text-sm font-semibold hover:border-accent">
              See a sample report →
            </Link>
          </section>

          <section className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-35px_rgba(21,19,15,.35)] sm:p-8">
            <h2 className="font-display text-2xl font-bold">Run a free audit</h2>
            <p className="mt-1 text-sm text-muted">Takes a few minutes. We’ll email you the report.</p>
            <AuditForm />
          </section>
        </div>

        <div className="mx-auto max-w-[1180px] px-5 pb-20">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["1", "Confirm your business", "We read your website and you confirm what you sell and where your customers are, so the questions are right."],
              ["2", "We ask every AI", "Each customer question goes to every platform more than once, because AI answers change between asks."],
              ["3", "Get your report", "Your score, who AI names instead of you, the sites it cites, and a ranked list of fixes."],
            ].map(([n, t, d]) => (
              <div key={n} className="rounded-[22px] bg-white/70 p-6">
                <div className="font-display text-sm font-bold text-accent">0{n}</div>
                <div className="mt-1 font-display text-lg font-bold">{t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
