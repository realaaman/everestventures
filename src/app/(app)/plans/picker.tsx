"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/app/logo";
import { GuaranteeNote, IntervalToggle, PricingCards, TrialNote, type SalePlan } from "@/components/billing/pricing-cards";
import { TRIAL_DAYS, type Interval, type Promo } from "@/lib/billing/plans";

export function PlansPicker({ plans, promo }: { plans: SalePlan[]; promo?: Promo }) {
  const q = useSearchParams();
  const [interval, setInterval] = useState<Interval>(q.get("i") === "year" ? "year" : "month");
  const href = (plan: string) => `/dashboard?${new URLSearchParams({ view: "billing", plan, i: interval })}`;

  return (
    <div className="min-h-dvh px-5 pt-6 pb-16 sm:px-10" style={{ backgroundColor: "#efebe3", backgroundImage: "radial-gradient(rgb(21 19 15 / .09) 1px, transparent 1px)", backgroundSize: "22px 22px" }}>
      <Link href="/" className="block w-fit" aria-label="Visibloom home">
        <Logo size="sm" />
      </Link>
      <div className="mx-auto max-w-[1100px] pt-10">
        <div className="mx-auto max-w-[720px] text-center">
          <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">{TRIAL_DAYS}-day free trial on every plan</p>
          <h1 className="mt-3 font-display text-[clamp(32px,4.4vw,50px)] leading-[1.04] font-bold tracking-[-.02em]">More Growth. More Visibility. Less Cost.</h1>
          <p className="mt-3 text-[17px] text-muted">
            Get discovered on Google, recommended by AI, and attract more customers. Everything your business needs to grow, in one powerful platform.
          </p>
          <div className="mt-6">
            <IntervalToggle value={interval} onChange={setInterval} />
          </div>
        </div>
        <div className="mt-10">
          <PricingCards plans={plans} interval={interval} trial href={href} promo={promo} />
        </div>
        <div className="mx-auto mt-10 grid max-w-[900px] gap-4">
          <TrialNote days={TRIAL_DAYS} className="rounded-2xl bg-white/70 p-4" />
          <GuaranteeNote />
        </div>
      </div>
    </div>
  );
}
