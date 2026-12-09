import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader } from "@/components/app/brand-header";

export const metadata: Metadata = {
  title: "See how Visibloom works (90 seconds)",
  description: "A 90-second look at how Visibloom gets your local business recommended by Google and AI, and what happens next.",
  alternates: { canonical: "/watch" },
};

const STEPS = [
  { n: "1", t: "We check what AI says about you", d: "We ask ChatGPT, Gemini, Perplexity and Google AI the questions your customers ask, and see whether your name comes up." },
  { n: "2", t: "We fix what they get wrong", d: "Wrong hours, missing services and thin reviews are the usual reasons AI skips a business. We fix them and answer the questions customers ask." },
  { n: "3", t: "We re-check every week", d: "You see what changed, what moved you up, and what to do next. No guessing." },
];

export default function WatchPage() {
  return (
    <div className="min-h-dvh">
      <BrandHeader
        right={
          <Link href="/scan" className="inline-flex h-10 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-black">
            Free scan
          </Link>
        }
      />
      <main className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[480px] rounded-full bg-accent/10 blur-3xl" />
        <div className="relative mx-auto max-w-[920px] px-5 py-10 sm:py-16">
          <p className="text-center text-xs font-bold tracking-[.14em] text-accent uppercase">90-second overview</p>
          <h1 className="mx-auto mt-3 max-w-[760px] text-center font-display text-4xl leading-tight font-bold sm:text-5xl">
            Customers are asking AI who to hire. Make sure it&rsquo;s you.
          </h1>

          <div className="mt-8 overflow-hidden rounded-[22px] bg-ink shadow-2xl">
            <video className="aspect-video w-full" controls playsInline preload="metadata" poster="/video/visibloom-explainer-poster.jpg" src="/video/visibloom-explainer.mp4">
              Your browser can&rsquo;t play this video.
            </video>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-[22px] border border-line bg-white p-6">
                <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-bold text-white">{s.n}</span>
                <p className="mt-4 font-display text-lg font-bold">{s.t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.d}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/book" className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-white shadow-[0_12px_28px_-14px_rgba(212,80,15,.9)] hover:bg-accent2">
              Book a strategy call
            </Link>
            <Link href="/scan" className="inline-flex h-12 items-center rounded-full border border-line bg-white px-6 font-semibold hover:border-accent/40">
              Get your free AI scan
            </Link>
          </div>
          <p className="mt-6 text-center text-xs text-muted">Free 30-minute call. No card needed for the scan.</p>
        </div>
      </main>
    </div>
  );
}
