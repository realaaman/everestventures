"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TRIAL_DAYS, featureGroups, perMonthYearly, promoLive, promoPrice, type Interval, type PaidPlan, type Plan, type Promo } from "@/lib/billing/plans";

export type SalePlan = { id: PaidPlan; plan: Plan };

const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

/** Monthly / yearly switch. Yearly is two months free. */
export function IntervalToggle({ value, onChange }: { value: Interval; onChange: (i: Interval) => void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-line bg-white p-1 text-sm font-semibold" role="group" aria-label="Billing period">
      {(["month", "year"] as const).map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          aria-pressed={value === i}
          className={`flex items-center gap-2 rounded-full px-4 py-2 transition ${value === i ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
        >
          {i === "month" ? "Monthly" : "Yearly"}
          {i === "year" && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${value === i ? "bg-accent text-white" : "bg-accent/10 text-accent"}`}>Get 2 Months Free</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * The three plans. Pro is the most prominent card. Either `onPick` (opens
 * checkout in place) or `href` (links on, e.g. from the public pricing page).
 */
export function PricingCards({
  plans,
  interval,
  current,
  trial,
  busy,
  onPick,
  href,
  promo,
}: {
  plans: SalePlan[];
  interval: Interval;
  current?: string | null;
  trial?: boolean;
  busy?: string | null;
  onPick?: (id: PaidPlan) => void;
  href?: (id: PaidPlan) => string;
  /** The launch offer: a discount on the first monthly charges. */
  promo?: Promo;
}) {
  const [trialEnd, setTrialEnd] = useState<string | null>(null);
  const [offerOn, setOfferOn] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- whether the offer is still running depends on the visitor's clock
    setOfferOn(Boolean(promo && promoLive(promo, Date.now())));
  }, [promo]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the date depends on the visitor's clock
    setTrialEnd(new Date(Date.now() + TRIAL_DAYS * 86_400_000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }));
  }, []);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-3">
      {plans.map(({ id, plan }) => {
        const pop = Boolean(plan.popular);
        const isCurrent = current === id;
        const deal = offerOn && promo && interval === "month" && !isCurrent ? promoPrice(plan.month, promo) : null;
        const charge = deal ? `$${money(deal)}/mo for ${promo!.months} months, then $${money(plan.month)}/mo` : interval === "month" ? `$${money(plan.month)}/mo` : `$${money(plan.yearTotal)}/yr`;
        const label = isCurrent ? "Your current plan" : busy === id ? "Opening…" : plan.button;
        const main =
          "mt-5 flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-accent2 to-accent px-5 text-[15px] font-bold text-white shadow-[0_12px_26px_-14px_rgba(212,80,15,.9)] transition hover:-translate-y-px disabled:opacity-60 disabled:hover:translate-y-0";
        return (
          <div
            key={id}
            className={`relative flex flex-col rounded-[24px] p-6 ${pop ? "order-first border-2 border-accent bg-[#FFF6F0] shadow-[0_26px_60px_-30px_rgba(212,80,15,.55)] lg:order-none" : "border border-line bg-white"}`}
          >
            {deal && (
              <span className="absolute -top-3 right-5 rounded-full bg-ink px-3 py-1 text-[11px] font-black tracking-wider text-[#FFB36B] shadow-lg">{promo!.percent}% OFF</span>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-[22px] font-bold">{plan.name}</p>
              {pop && <span className="rounded-full bg-accent px-3 py-1 text-[11px] font-extrabold tracking-wider text-white uppercase">Most popular</span>}
            </div>
            <p className="mt-1.5 min-h-[40px] text-[13.5px] text-muted">{plan.for}</p>
            {trial && !isCurrent ? (
              <>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-[52px] leading-none font-bold">$0</span>
                  <span className="font-semibold text-muted">today</span>
                </p>
                <p className="mt-2 text-[13.5px] font-semibold text-good">
                  {TRIAL_DAYS}-day free trial, then <b className="text-ink">{charge}</b>
                  {trialEnd ? ` on ${trialEnd}` : ""}.
                </p>
              </>
            ) : (
              <>
                <p className="mt-4 flex items-baseline gap-1.5">
                  {deal && <s className="text-lg font-semibold text-faint">${money(plan.month)}</s>}
                  <span className="font-display text-[48px] leading-none font-bold tabular-nums">${money(deal ?? (interval === "month" ? plan.month : perMonthYearly(plan)))}</span>
                  <span className="text-sm text-muted">/month</span>
                </p>
                {deal && (
                  <p className="mt-1 text-[13px] font-semibold text-accent">
                    {promo!.percent}% off your first {promo!.months} months, then ${money(plan.month)}/mo
                  </p>
                )}
              </>
            )}
            <p className="mt-1 text-xs text-faint">
              {interval === "year" ? `$${money(plan.yearTotal)} billed yearly · 2 months free` : `or $${money(perMonthYearly(plan))}/mo billed yearly (2 months free)`}
            </p>
            {onPick ? (
              <button type="button" disabled={isCurrent || Boolean(busy)} onClick={() => onPick(id)} className={main}>
                {label} {!isCurrent && <span aria-hidden>→</span>}
              </button>
            ) : (
              <Link href={href?.(id) ?? "/scan"} className={main}>
                {label} <span aria-hidden>→</span>
              </Link>
            )}
            <Link href="/book" className="mt-2.5 flex h-[50px] items-center justify-center gap-2 rounded-full border-[1.5px] border-ink text-[15px] font-semibold transition hover:bg-ink hover:text-white">
              Book a strategy call
            </Link>
            <div className="mt-3.5 flex gap-2.5 rounded-2xl border border-line bg-white p-3 text-[12.5px] text-muted">
              <svg viewBox="0 0 24 24" className="mt-0.5 size-[18px] shrink-0 text-good" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M12 3 5 6v5c0 4.4 3 8.4 7 9.5 4-1.1 7-5.1 7-9.5V6l-7-3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>
                <b className="block text-[13px] text-ink">90-Day Money-Back Guarantee</b>
                Eligible customers are protected, subject to our{" "}
                <Link href="/refund-policy" className="text-ink underline">
                  refund policy
                </Link>
                .
              </span>
            </div>
            <div className="mt-3">
              {featureGroups(plan.features).map((g, i) => (
                <div key={i}>
                  {g.title && (
                    <p className="mt-4 mb-1 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[.1em] text-accent uppercase after:h-px after:flex-1 after:bg-line">{g.title}</p>
                  )}
                  <ul>
                    {g.items.map((f) => (
                      <li key={f} className="flex gap-2.5 py-1 text-sm text-[#3E3B34]">
                        <span className="mt-0.5 shrink-0 text-accent">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The trial terms, stated plainly wherever a trial can start. */
export function TrialNote({ days, className = "" }: { days: number; className?: string }) {
  return (
    <p className={`text-sm text-muted ${className}`}>
      <b className="text-ink">Try Visibloom free for {days} days.</b> Discover your visibility, explore your growth opportunities, and experience the platform before committing. A
      payment method is required to start the trial. We check your card with a $1 hold that is released straight away. Unless you cancel before the trial ends, your plan renews
      automatically and your card is charged the plan price each month (or year). Trial accounts have reduced limits on articles, authority credits and keyword searches.
    </p>
  );
}

export function GuaranteeNote({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-start gap-2.5 rounded-2xl bg-white/70 p-4 text-sm text-muted ${className}`}>
      <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0 text-good" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </svg>
      <span>
        <b className="text-ink">90-Day Money-Back Guarantee.</b> We&rsquo;re committed to helping your business grow. Eligible customers are protected by our 90-day money-back
        guarantee, subject to our{" "}
        <Link href="/refund-policy" className="font-semibold text-accent underline">
          refund policy
        </Link>
        .
      </span>
    </p>
  );
}

export const AUTHORITY_DISCLAIMER =
  "Authority credits are used for backlink opportunity discovery, publisher research, outreach preparation, and authority-building opportunities. They do not guarantee backlink placements.";
