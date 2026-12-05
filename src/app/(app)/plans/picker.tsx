"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/app/logo";
import { CoverageControls, PlanTable, coverageNeed, type Coverage } from "@/components/billing/coverage";
import { CADENCES, DEFAULT_CADENCE, PLANS, TRIAL_DAYS, planFor } from "@/lib/billing/plans";
import type { EngineId } from "@/lib/scan/types";

const ALL: EngineId[] = ["chatgpt", "google_aio", "google_ai_mode", "gemini", "perplexity"];

export function PlansPicker() {
  const q = useSearchParams();
  const num = (v: string | null, lo: number, hi: number, d: number) => (v && /^\d+$/.test(v) ? Math.min(hi, Math.max(lo, Number(v))) : d);
  const [available, setAvailable] = useState<EngineId[]>(ALL);
  const [c, setC] = useState<Coverage>(() => ({
    engines: (q.get("e")?.split(",").filter(Boolean) as EngineId[] | undefined) ?? ALL,
    questions: num(q.get("q"), 3, 200, 20),
    businesses: num(q.get("b"), 1, 100, 1),
    everyDays: CADENCES.find((x) => String(x.days) === q.get("d"))?.days ?? DEFAULT_CADENCE,
    interval: q.get("i") === "year" ? "year" : "month",
  }));
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((h: { engines?: EngineId[] }) => {
        if (!h.engines?.length) return;
        setAvailable(h.engines);
        setC((x) => ({ ...x, engines: x.engines.filter((e) => h.engines!.includes(e)).length ? x.engines.filter((e) => h.engines!.includes(e)) : h.engines! }));
      })
      .catch(() => {});
  }, []);

  const plan = planFor(coverageNeed(c));
  const p = PLANS[plan];
  const price = c.interval === "month" ? p.month : p.year;
  const href = `/dashboard?${new URLSearchParams({ view: "billing", plan, q: String(c.questions), e: c.engines.join(","), b: String(c.businesses), d: String(c.everyDays), i: c.interval })}`;

  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,42%)_minmax(0,1fr)]">
      <section className="flex flex-col bg-cream2 px-5 pt-6 pb-10 sm:px-10 xl:px-16">
        <Link href="/" className="w-fit" aria-label="Visibloom home">
          <Logo size="sm" />
        </Link>
        <div className="mx-auto w-full max-w-[540px] py-10">
          <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">{TRIAL_DAYS} days free on every plan</p>
          <h1 className="mt-3 font-display text-[clamp(32px,4vw,44px)] leading-[1.04] font-bold tracking-[-.02em]">Choose your AI coverage</h1>
          <p className="mt-3 text-[17px] text-muted">More platforms, more questions, more checks. Pick what you need and we&rsquo;ll match the plan.</p>
          <div className="mt-7">
            <CoverageControls value={c} onChange={setC} available={available} />
          </div>
          <Link
            href={href}
            className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-accent px-8 text-base font-bold text-white shadow-[0_16px_34px_-16px_rgba(212,80,15,.95)] transition hover:bg-accent2"
          >
            Start {TRIAL_DAYS}-day free trial · {p.name} ${price}/mo
          </Link>
          <p className="mt-3 text-center text-sm text-muted">$0 today · cancel any time before day {TRIAL_DAYS} and pay nothing</p>
          <p className="mt-5 flex items-start gap-2.5 rounded-2xl bg-white/70 p-4 text-sm text-muted">
            <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0 text-good" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z" />
              <path d="m8.5 12 2.5 2.5 4.5-5" />
            </svg>
            <span>
              <b className="text-ink">90-day money-back guarantee.</b> If your organic traffic doesn&rsquo;t grow within 90 days, you get a full refund.
            </span>
          </p>
        </div>
      </section>
      <section
        className="px-5 py-10 sm:px-10 lg:flex lg:items-center lg:border-l lg:border-line xl:px-16"
        style={{ backgroundColor: "#efebe3", backgroundImage: "radial-gradient(rgb(21 19 15 / .09) 1px, transparent 1px)", backgroundSize: "22px 22px" }}
      >
        <div className="mx-auto w-full max-w-[820px]">
          <PlanTable value={c} trial onInterval={(interval) => setC({ ...c, interval })} />
        </div>
      </section>
    </div>
  );
}
