"use client";

import { EngineLogo } from "@/components/app/engine-logo";
import { CADENCES, PLANS, SALE_PLANS, TRIAL_DAYS, monthlyCredits, planFor, scanCredits, trialCredits, type Interval, type PaidPlan } from "@/lib/billing/plans";
import { ENGINE_LABELS, type EngineId } from "@/lib/scan/types";

// Choose your AI coverage: which AIs, how many questions, how many businesses,
// how often. Every plan is the same product; plans differ only by the size of
// the monthly credit pool (1 credit = one answer from one AI).

export type Coverage = { engines: EngineId[]; questions: number; businesses: number; everyDays: number; interval: Interval };

const Q_PRESETS = [10, 20, 40, 100];
const B_PRESETS = [1, 3, 5, 10];

export const coverageNeed = (c: Coverage) => monthlyCredits({ questions: c.questions, engines: c.engines.length, businesses: c.businesses, everyDays: c.everyDays });

export function CoverageControls({ value, onChange, available }: { value: Coverage; onChange: (c: Coverage) => void; available: EngineId[] }) {
  const need = coverageNeed(value);
  const plan = planFor(need);
  const pool = PLANS[plan].credits;
  const set = (p: Partial<Coverage>) => onChange({ ...value, ...p });
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-card">
      <Section title="AI platforms to track">
        <ul className="space-y-2">
          {available.map((e) => {
            const on = value.engines.includes(e);
            return (
              <li key={e}>
                <button
                  onClick={() => set({ engines: on ? value.engines.filter((x) => x !== e) : [...value.engines, e] })}
                  disabled={on && value.engines.length === 1}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${on ? "bg-cream2" : "opacity-60 hover:opacity-100"}`}
                  aria-pressed={on}
                >
                  <span className="grid size-9 place-items-center rounded-full border border-line bg-white">
                    <EngineLogo engine={e} className="size-[18px]" />
                  </span>
                  <span className="flex-1 font-medium">{ENGINE_LABELS[e]}</span>
                  <span className={`grid size-6 place-items-center rounded-full text-xs text-white transition ${on ? "bg-accent" : "border-2 border-ink/15 bg-white"}`}>{on ? "✓" : ""}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Section>
      <Section title="Questions per business">
        <Stepper value={value.questions} presets={Q_PRESETS} min={3} max={200} step={5} onChange={(questions) => set({ questions })} />
      </Section>
      <Section title="Businesses">
        <Stepper value={value.businesses} presets={B_PRESETS} min={1} max={100} step={1} onChange={(businesses) => set({ businesses })} />
      </Section>
      <Section title="How often we check">
        <div className="grid grid-cols-4 gap-2">
          {CADENCES.map((c) => (
            <button key={c.days} onClick={() => set({ everyDays: c.days })} className={`rounded-xl px-2 py-2.5 text-sm font-semibold transition ${value.everyDays === c.days ? "bg-accent/12 text-accent ring-1 ring-accent/40" : "bg-cream2 text-muted hover:text-ink"}`}>
              {c.label}
            </button>
          ))}
        </div>
      </Section>
      <div className="bg-cream2/70 p-5 sm:p-6">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-[40px] leading-none font-bold text-accent tabular-nums">{need.toLocaleString("en-US")}</span>
          <span className="text-[15px] text-muted">
            credits a month, out of {pool.toLocaleString("en-US")} on {PLANS[plan].name}
          </span>
        </p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-ink/[.08]">
          <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-all duration-500" style={{ width: `${Math.min(100, (need / pool) * 100)}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">
          {scanCredits(value.questions, value.engines.length).toLocaleString("en-US")} credits per check · {value.questions} questions · {value.engines.length} AI{value.engines.length === 1 ? "" : "s"} · {CADENCES.find((c) => c.days === value.everyDays)?.label.toLowerCase()}
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line p-5 sm:p-6">
      <p className="mb-3 text-xs font-bold tracking-[.12em] text-muted uppercase">{title}</p>
      {children}
    </div>
  );
}

function Stepper({ value, presets, min, max, step, onChange }: { value: number; presets: number[]; min: number; max: number; step: number; onChange: (n: number) => void }) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center rounded-xl bg-cream2">
        <button onClick={() => onChange(clamp(value - step))} className="grid size-10 place-items-center text-lg text-muted hover:text-ink" aria-label="Fewer">
          −
        </button>
        <input
          value={value}
          inputMode="numeric"
          onChange={(e) => onChange(clamp(Number(e.target.value.replace(/\D/g, "")) || min))}
          className="w-12 bg-transparent text-center font-display text-lg font-bold tabular-nums outline-none"
          aria-label="Amount"
        />
        <button onClick={() => onChange(clamp(value + step))} className="grid size-10 place-items-center text-lg text-muted hover:text-ink" aria-label="More">
          +
        </button>
      </div>
      {presets.map((p) => (
        <button key={p} onClick={() => onChange(p)} className={`h-10 min-w-14 flex-1 rounded-xl px-3 text-sm font-semibold transition ${value === p ? "bg-accent/12 text-accent ring-1 ring-accent/40" : "bg-cream2 text-muted hover:text-ink"}`}>
          {p}
        </button>
      ))}
    </div>
  );
}

/** The four plans side by side, with the one that fits this setup highlighted. */
export function PlanTable({ value, current, trial, onInterval, onPick, busy }: { value: Coverage; current?: string; trial: boolean; onInterval: (i: Interval) => void; onPick?: (p: PaidPlan) => void; busy?: string | null }) {
  const need = coverageNeed(value);
  const fit = planFor(need);
  const price = (p: PaidPlan) => (value.interval === "month" ? PLANS[p].month : PLANS[p].year);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">Pick your plan</p>
          <h2 className="mt-1 font-display text-2xl font-bold">Same product on every plan</h2>
          <p className="mt-1 text-[15px] text-muted">Unlimited businesses everywhere. You only choose how much AI coverage you need.</p>
        </div>
        <div className="flex rounded-full bg-cream2 p-1 text-sm">
          {(["month", "year"] as const).map((i) => (
            <button key={i} onClick={() => onInterval(i)} className={`rounded-full px-4 py-1.5 font-semibold transition ${value.interval === i ? "bg-white text-ink shadow-sm" : "text-muted"}`}>
              {i === "month" ? "Monthly" : "Yearly"}
              {i === "year" && <span className="ml-1.5 text-xs text-good">2 months free</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="scroll mt-5 overflow-x-auto rounded-[22px] border border-line bg-card p-3">
        <table className="w-full min-w-[620px] border-separate border-spacing-0 text-center text-[15px]">
          <thead>
            <tr>
              <th className="w-[26%]" />
              {SALE_PLANS.map((p) => (
                <th key={p} className={`rounded-t-2xl px-2 pt-4 pb-3 align-top ${p === fit ? "bg-accent text-white" : ""}`}>
                  <span className="block font-display text-lg">{PLANS[p].name}</span>
                  <span className="block font-display text-xl">
                    ${price(p)}
                    <span className={`text-sm font-medium ${p === fit ? "text-white/80" : "text-muted"}`}>/mo</span>
                  </span>
                  {p === fit ? (
                    <span className="mt-1.5 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">Fits your setup</span>
                  ) : current === p ? (
                    <span className="mt-1.5 inline-block rounded-full bg-good/10 px-2.5 py-0.5 text-xs font-semibold text-good">Your plan</span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <Row label="Businesses" sub="Brands, locations or clients" cells={SALE_PLANS.map(() => "∞ Unlimited")} fit={fit} accent />
            <Row label="Credits / month" sub="One shared pool" cells={SALE_PLANS.map((p) => PLANS[p].credits.toLocaleString("en-US"))} fit={fit} />
            {trial && <Row label={`First ${TRIAL_DAYS} days`} sub="$0 today, cancel any time" cells={SALE_PLANS.map((p) => `Free · ${trialCredits(p).toLocaleString("en-US")} cr`)} fit={fit} />}
            <Row
              label="Left after your setup"
              sub={`Your setup uses ${need.toLocaleString("en-US")}`}
              cells={SALE_PLANS.map((p) => {
                const left = PLANS[p].credits - need;
                return left >= 0 ? left.toLocaleString("en-US") : "Not enough";
              })}
              fit={fit}
              last={!onPick}
            />
            {onPick && (
              <tr>
                <td />
                {SALE_PLANS.map((p) => (
                  <td key={p} className={`rounded-b-2xl px-2 pt-3 pb-4 ${p === fit ? "bg-accent/[.08]" : ""}`}>
                    <button
                      onClick={() => onPick(p)}
                      disabled={!!busy || current === p}
                      className={`h-10 w-full rounded-full text-sm font-bold transition disabled:opacity-50 ${p === fit ? "bg-accent text-white hover:bg-accent2" : "border border-line bg-white hover:border-ink/30"}`}
                    >
                      {busy === p ? "Opening…" : current === p ? "Current" : trial ? "Try free" : current ? "Switch" : "Choose"}
                    </button>
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 rounded-[22px] border border-line bg-card p-5">
        <p className="text-xs font-bold tracking-[.12em] text-muted uppercase">How credits are calculated</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-center">
          {[
            [value.questions, "questions"],
            ["×", ""],
            [value.engines.length, `AI${value.engines.length === 1 ? "" : "s"}`],
            ["×", ""],
            [value.businesses, `business${value.businesses === 1 ? "" : "es"}`],
            ["×", ""],
            [CADENCES.find((c) => c.days === value.everyDays)?.perMonth ?? 4, "checks / mo"],
            ["=", ""],
          ].map(([n, l], i) => (
            <span key={i} className={l ? "min-w-16" : "text-lg text-faint"}>
              <b className="block font-display text-xl tabular-nums">{n}</b>
              {l && <span className="text-xs text-muted">{l}</span>}
            </span>
          ))}
          <span className="min-w-20">
            <b className="block font-display text-xl text-accent tabular-nums">{need.toLocaleString("en-US")}</b>
            <span className="text-xs text-muted">credits / mo</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function Row({ label, sub, cells, fit, accent, last }: { label: string; sub: string; cells: string[]; fit: PaidPlan; accent?: boolean; last?: boolean }) {
  return (
    <tr>
      <td className="border-t border-line px-3 py-4 text-left">
        <b className="block">{label}</b>
        <span className="text-xs text-muted">{sub}</span>
      </td>
      {cells.map((c, i) => {
        const p = SALE_PLANS[i];
        return (
          <td key={p} className={`border-t border-line px-2 py-4 font-semibold tabular-nums ${p === fit ? "bg-accent/[.08]" : ""} ${last && p === fit ? "rounded-b-2xl" : ""} ${accent ? "text-accent" : c === "Not enough" ? "text-faint font-normal" : ""}`}>
            {c}
          </td>
        );
      })}
    </tr>
  );
}
