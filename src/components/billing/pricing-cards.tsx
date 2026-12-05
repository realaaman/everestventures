"use client";

import Link from "next/link";
import { perMonthYearly, type Interval, type PaidPlan, type Plan } from "@/lib/billing/plans";

export type SalePlan = { id: PaidPlan; plan: Plan };

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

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
}: {
  plans: SalePlan[];
  interval: Interval;
  current?: string | null;
  trial?: boolean;
  busy?: string | null;
  onPick?: (id: PaidPlan) => void;
  href?: (id: PaidPlan) => string;
}) {
  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-3">
      {plans.map(({ id, plan }) => {
        const pop = Boolean(plan.popular);
        const isCurrent = current === id;
        const price = interval === "month" ? plan.month : perMonthYearly(plan);
        const label = isCurrent ? "Your current plan" : busy === id ? "Opening…" : plan.button;
        const btn = `mt-6 flex h-12 w-full items-center justify-center rounded-full px-5 text-[15px] font-bold transition disabled:opacity-60 ${
          pop ? "bg-white text-accent hover:bg-cream2" : "bg-ink text-white hover:bg-black"
        }`;
        return (
          <div
            key={id}
            className={`relative flex flex-col rounded-[26px] p-6 sm:p-7 ${pop ? "bg-accent text-white shadow-[0_24px_60px_-24px_rgba(212,80,15,.9)] lg:-my-3 lg:py-9" : "border border-line bg-white"}`}
          >
            {pop && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-[11px] font-bold tracking-wider text-white uppercase">Most popular</span>}
            <p className="font-display text-xl font-bold">{plan.name}</p>
            <p className={`mt-1 min-h-[3em] text-sm ${pop ? "text-white/85" : "text-muted"}`}>{plan.for}</p>
            <p className="mt-4 flex items-end gap-1.5">
              <span className="font-display text-[44px] leading-none font-bold tabular-nums">{money(price)}</span>
              <span className={`pb-1 text-sm ${pop ? "text-white/80" : "text-muted"}`}>/month</span>
            </p>
            <p className={`mt-1 text-xs ${pop ? "text-white/80" : "text-faint"}`}>
              {interval === "year" ? `${money(plan.yearTotal)} billed yearly · 2 months free` : `or ${money(perMonthYearly(plan))}/mo billed yearly`}
            </p>
            {onPick ? (
              <button type="button" disabled={isCurrent || Boolean(busy)} onClick={() => onPick(id)} className={btn}>
                {label}
              </button>
            ) : (
              <Link href={href?.(id) ?? "/signup"} className={btn}>
                {label}
              </Link>
            )}
            {trial && !isCurrent && <p className={`mt-2 text-center text-xs ${pop ? "text-white/80" : "text-muted"}`}>7-day free trial · card required</p>}
            <ul className={`mt-6 space-y-2.5 border-t pt-5 text-sm ${pop ? "border-white/25" : "border-line"}`}>
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[10px] ${pop ? "bg-white text-accent" : "bg-good/10 text-good"}`}>✓</span>
                  {f}
                </li>
              ))}
            </ul>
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
