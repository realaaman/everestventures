"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/app/logo";
import { confetti, Reveal } from "@/components/app/motion";
import { CoverageControls, PlanTable, type Coverage } from "@/components/billing/coverage";
import { CREDIT_COSTS, CREDIT_PACKS, PLANS, TRIAL_DAYS, isPaidPlan, trialCredits, type PackId, type PaidPlan } from "@/lib/billing/plans";
import type { EngineId } from "@/lib/scan/types";
import { card } from "./executive";
import type { Client } from "./types";

type Sheet = { url: string; token: string; invoice: string; title: string; subtitle: string; amount: number; period: string; lines: readonly string[] };
export type Credits = { balance: number; history: { delta: number; reason: string; created_at: string }[] };
export type Sub = { location_id: string | null; plan: string; billing_interval: string | null; status: string; current_period_end: string | null; amount: number | null; trial_ends_at?: string | null };
export type BillingSetup = { available: EngineId[]; trialOk: boolean; coverage: Coverage; want?: PaidPlan };

const STATUS: Record<string, [string, string]> = {
  trialing: ["Free trial", "bg-lilac text-ink"],
  active: ["Active", "bg-good/10 text-good"],
  canceling: ["Ends at period end", "bg-accent/10 text-accent"],
  suspended: ["Payment problem", "bg-bad/10 text-bad"],
};

export function BillingView({ clients, subs, checkout, ready, credits, setup }: { clients: Client[]; subs: Sub[]; checkout: string | null; ready: boolean; credits: Credits | null; setup: BillingSetup }) {
  const router = useRouter();
  const [coverage, setCoverage] = useState<Coverage>(setup.coverage);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState<{ tone: "good" | "bad" | "info"; text: string } | null>(checkout ? { tone: "info", text: "Confirming your payment…" } : null);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  const sub = subs.find((s) => STATUS[s.status]);
  const trial = setup.trialOk && !sub;

  // Confirm a payment on our side (it can take a few seconds to show up at Authorize.net).
  const confirmPayment = async (invoice: string, isStale: () => boolean = () => false) => {
    for (let i = 0; i < 12 && !isStale(); i++) {
      const r = await fetch("/api/billing/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invoice }) })
        .then((x) => x.json() as Promise<{ status?: string; trial?: boolean }>)
        .catch(() => ({ status: "waiting" }) as { status?: string; trial?: boolean });
      if (r.status === "subscribed" || r.status === "completed") {
        setMsg({ tone: "good", text: r.status === "completed" ? "Payment received. Your credits are added." : "You’re all set. Your plan is active and its credits are in your pool." });
        confetti();
        router.replace("/dashboard?view=billing");
        router.refresh();
        return true;
      }
      if (r.status === "failed") {
        setMsg({ tone: "bad", text: "That didn’t go through, so nothing changed. Please try again." });
        return false;
      }
      await new Promise((ok) => setTimeout(ok, 3000));
    }
    if (!isStale()) setMsg({ tone: "info", text: "Your payment is still processing. It will show up here within a few minutes." });
    return false;
  };

  // Back from the full-page payment form (fallback flow).
  useEffect(() => {
    if (!checkout) return;
    let stale = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after awaited network calls
    void confirmPayment(checkout, () => stale);
    return () => {
      stale = true;
    };
  }, [checkout]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveCoverage = async () => {
    const r = await fetch("/api/billing/coverage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ engines: coverage.engines, everyDays: coverage.everyDays }) }).catch(() => null);
    if (r?.ok) setSaved(true);
    return Boolean(r?.ok);
  };

  const pay = async (key: string, body: object, summary: Omit<Sheet, "url" | "token" | "invoice">) => {
    setBusy(key);
    setMsg(null);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const d = (await res.json()) as { token?: string; url?: string; invoice?: string; error?: string };
      if (d.token && d.url && d.invoice) setSheet({ ...summary, url: d.url, token: d.token, invoice: d.invoice });
      else setMsg({ tone: "bad", text: d.error ?? "Couldn’t open checkout." });
    } catch {
      setMsg({ tone: "bad", text: "Couldn’t open checkout." });
    }
    setBusy(null);
  };

  const choose = async (plan: PaidPlan) => {
    if (clients.length) await saveCoverage();
    const p = PLANS[plan];
    const price = coverage.interval === "month" ? p.month : p.year * 12;
    return pay(plan, { plan, interval: coverage.interval, trial, embedded: true }, {
      title: `${p.name} plan`,
      subtitle: trial ? `${TRIAL_DAYS} days free, then $${price.toLocaleString("en-US")} ${coverage.interval === "month" ? "a month" : "a year"}` : "Unlimited businesses",
      amount: trial ? 0 : price,
      period: trial ? "due today" : coverage.interval === "month" ? "per month" : "per year",
      lines: [
        `${p.credits.toLocaleString("en-US")} credits a month${trial ? ` (${trialCredits(plan).toLocaleString("en-US")} during the trial)` : ""}`,
        "Unlimited businesses, every AI platform",
        ...p.features.slice(2, 5),
        ...(trial ? [`We check your card with a $1 hold, released straight away. Cancel before day ${TRIAL_DAYS} and you pay nothing.`] : sub ? ["Your current plan stops billing when this starts. Credits you have stay."] : []),
      ],
    });
  };

  // Arrived from the pricing page with a plan picked: open checkout once.
  const opened = useRef(false);
  useEffect(() => {
    if (!setup.want || opened.current || !ready || checkout) return;
    opened.current = true;
    void choose(setup.want);
  }, [setup.want, ready, checkout]); // eslint-disable-line react-hooks/exhaustive-deps

  const buy = (pack: PackId) => {
    const p = CREDIT_PACKS.find((x) => x.id === pack)!;
    return pay(pack, { pack, embedded: true }, {
      title: `${p.credits.toLocaleString("en-US")} credits`,
      subtitle: "One-off top up",
      amount: p.price,
      period: "one time",
      lines: ["Credits never expire", `${p.credits.toLocaleString("en-US")} AI answers`, "Use them on any of your businesses"],
    });
  };
  const cancel = async () => {
    if (!confirm(sub?.status === "trialing" ? "Cancel your trial? You won’t be charged, and your plan ends when the trial does." : "Cancel your plan? You keep it until the end of the period you paid for.")) return;
    setBusy("cancel");
    const d = (await fetch("/api/billing/cancel", { method: "POST" })
      .then((x) => x.json())
      .catch(() => ({ error: "Couldn’t cancel just now." }))) as { ok?: boolean; error?: string };
    setBusy(null);
    if (d.ok) {
      setMsg({ tone: "info", text: "Cancelled. Nothing more will be charged. You keep your plan until the end of the period." });
      router.refresh();
    } else setMsg({ tone: "bad", text: d.error ?? "Couldn’t cancel just now." });
  };

  const date = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—");
  const plan = sub && isPaidPlan(sub.plan) ? PLANS[sub.plan] : null;

  return (
    <div className="space-y-6">
      {sheet && (
        <CheckoutSheet
          sheet={sheet}
          onClose={() => setSheet(null)}
          onPaid={async () => {
            const inv = sheet.invoice;
            setMsg({ tone: "info", text: "Confirming…" });
            await confirmPayment(inv);
            setSheet(null);
          }}
        />
      )}
      {msg && (
        <p className={`rounded-2xl px-5 py-4 text-[15px] font-medium ${msg.tone === "good" ? "bg-good/10 text-good" : msg.tone === "bad" ? "bg-bad/10 text-bad" : "bg-accent/10 text-accent"}`}>
          {msg.tone === "info" && checkout && !msg.text.startsWith("Your payment") && <span className="mr-2 inline-block size-2 rounded-full bg-accent pulse-ring align-middle" />}
          {msg.text}
        </p>
      )}
      {!ready && <p className="rounded-2xl bg-cream2 px-5 py-4 text-sm text-muted">Payments aren&rsquo;t switched on yet. Plans can be chosen once Authorize.net is connected.</p>}

      {/* Your plan */}
      <Reveal className={`${card} grid gap-6 p-6 sm:p-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]`}>
        <div>
          <p className="text-xs font-bold tracking-[.14em] text-muted uppercase">Your plan</p>
          <p className="mt-2 flex flex-wrap items-center gap-3 font-display text-3xl font-bold">
            {plan?.name ?? "Free"}
            {sub && <span className={`rounded-full px-3 py-1 font-body text-xs font-semibold ${STATUS[sub.status][1]}`}>{STATUS[sub.status][0]}</span>}
          </p>
          <p className="mt-2 text-[15px] text-muted">
            {!sub
              ? trial
                ? `Your first scan is free. Start a ${TRIAL_DAYS}-day free trial to track every business automatically.`
                : "Your first scan is free. Pick a plan to keep tracking."
              : sub.status === "trialing"
                ? `Trial ends ${date(sub.trial_ends_at ?? sub.current_period_end)}. Then $${Number(sub.amount ?? 0).toLocaleString("en-US")} ${sub.billing_interval === "year" ? "a year" : "a month"}, unless you cancel.`
                : sub.status === "canceling"
                  ? `Ends ${date(sub.current_period_end)}. No more charges.`
                  : `$${Number(sub.amount ?? 0).toLocaleString("en-US")} ${sub.billing_interval === "year" ? "a year" : "a month"} · renews ${date(sub.current_period_end)}`}
          </p>
          <p className="mt-1 text-sm text-muted">
            {clients.length} business{clients.length === 1 ? "" : "es"} · unlimited on every paid plan
          </p>
          {sub && (sub.status === "active" || sub.status === "trialing" || sub.status === "suspended") && (
            <button onClick={cancel} disabled={busy === "cancel"} className="mt-4 rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted hover:border-bad/40 hover:text-bad disabled:opacity-50">
              {busy === "cancel" ? "Cancelling…" : sub.status === "trialing" ? "Cancel trial" : "Cancel plan"}
            </button>
          )}
        </div>
        {credits && (
          <div className="rounded-2xl bg-gradient-to-br from-[#FFF1E6] to-[#FFE2CC] p-5">
            <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">Credit pool</p>
            <p className="mt-1 font-display text-[44px] leading-none font-bold tabular-nums">{credits.balance.toLocaleString("en-US")}</p>
            <p className="mt-1 text-sm text-muted">credits left · 1 credit = one answer from one AI</p>
            {plan && (
              <>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/70">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (credits.balance / plan.credits) * 100)}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-muted">{plan.credits.toLocaleString("en-US")} added each month</p>
              </>
            )}
          </div>
        )}
      </Reveal>

      {/* Coverage → plan */}
      <Reveal className={`${card} p-6 sm:p-7`}>
        <h2 className="font-display text-[26px] font-bold">Choose your AI coverage</h2>
        <p className="mt-1 text-[15px] text-muted">More platforms, more questions and more frequent checks use more credits. We&rsquo;ll recommend the plan that fits.</p>
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
          <div>
            <CoverageControls
              value={coverage}
              onChange={(c) => {
                setCoverage(c);
                setSaved(false);
              }}
              available={setup.available}
            />
            {clients.length > 0 && (
              <button onClick={saveCoverage} disabled={saved} className="mt-3 h-11 w-full rounded-full border border-line bg-white text-sm font-semibold hover:border-ink/30 disabled:text-good">
                {saved ? "✓ Saved for all your businesses" : "Save as my tracking settings"}
              </button>
            )}
          </div>
          <PlanTable value={coverage} current={sub?.plan} trial={trial} onInterval={(interval) => setCoverage({ ...coverage, interval })} onPick={ready ? (p) => void choose(p) : undefined} busy={busy} />
        </div>
      </Reveal>

      {credits && <CreditsCard credits={credits} ready={ready} busy={busy} onBuy={buy} />}
    </div>
  );
}

const REASON: Record<string, string> = {
  starter: "Welcome credits",
  trial: "Free trial credits",
  tracking: "Scheduled AI check",
  plan: "Plan credits",
  renewal: "Monthly plan credits",
  pack: "Credit pack",
  scan: "AI visibility scan",
  rescan: "Re-scan",
  new_business: "Added a business",
  refund: "Refund (scan didn’t finish)",
  content: "AI content",
  gift: "Gift from Visibloom",
  adjustment: "Adjustment",
  site_rewrite: "Website rewrite",
  ai_edit: "AI website edit",
  answer_page: "AI answer page",
};

function CreditsCard({ credits, ready, busy, onBuy }: { credits: Credits; ready: boolean; busy: string | null; onBuy: (p: PackId) => void }) {
  return (
    <Reveal className={`${card} overflow-hidden`}>
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div className="relative bg-gradient-to-br from-[#FFF1E6] to-[#FFE2CC] p-6 sm:p-7">
          <p className="text-xs font-bold tracking-[.16em] text-accent uppercase">What credits buy</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex justify-between gap-3"><span>One question on one AI</span><b>1 credit</b></li>
            <li className="flex justify-between gap-3"><span>A check of 10 questions on 5 AIs</span><b>50 credits</b></li>
            <li className="flex justify-between gap-3"><span>AI answer page for your site</span><b>{CREDIT_COSTS.answerPage} credits</b></li>
            <li className="flex justify-between gap-3"><span>Website rewrite</span><b>{CREDIT_COSTS.siteRewrite} credits</b></li>
            <li className="flex justify-between gap-3 text-muted"><span>Your first scan</span><b className="text-good">free</b></li>
          </ul>
        </div>
        <div className="p-6 sm:p-7">
          <h2 className="font-display text-[22px] font-bold">Top up</h2>
          <p className="mt-1 text-sm text-muted">One-off purchase. Credits never expire.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {CREDIT_PACKS.map((p) => (
              <button
                key={p.id}
                onClick={() => onBuy(p.id)}
                disabled={!ready || !!busy}
                className={`relative rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:hover:translate-y-0 ${"popular" in p && p.popular ? "border-accent/50 bg-[#FFF7F1]" : "border-line bg-white"}`}
              >
                {"popular" in p && p.popular && <span className="absolute -top-2.5 right-3 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white">Best value</span>}
                <b className="block font-display text-2xl tabular-nums">{p.credits.toLocaleString("en-US")}</b>
                <span className="text-xs text-muted">credits</span>
                <span className="mt-3 block font-display text-lg font-bold">${p.price}</span>
                <span className="text-xs text-faint">{((p.price / p.credits) * 100).toFixed(1)}¢ per credit</span>
                <span className="mt-3 block text-sm font-semibold text-accent">{busy === p.id ? "Opening…" : "Buy →"}</span>
              </button>
            ))}
          </div>
          {credits.history.length > 0 && (
            <>
              <p className="mt-6 text-xs font-bold tracking-wider text-muted uppercase">Recent activity</p>
              <ul className="mt-2 divide-y divide-line/70 text-sm">
                {credits.history.slice(0, 6).map((h, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2">
                    <span className="truncate">{REASON[h.reason] ?? h.reason}</span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="text-xs text-faint">{new Date(h.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                      <b className={`tabular-nums ${h.delta > 0 ? "text-good" : "text-ink"}`}>{h.delta > 0 ? `+${h.delta}` : h.delta}</b>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </Reveal>
  );
}

/* --------------------------------------------------------- checkout sheet */

declare global {
  interface Window {
    AuthorizeNetIFrame?: { onReceiveCommunication: (q: string) => void };
  }
}

/**
 * Our branded checkout around Authorize.net's secure card form (an iframe).
 * Card details are typed into Authorize.net's page, never ours.
 */
function CheckoutSheet({ sheet, onClose, onPaid }: { sheet: Sheet; onClose: () => void; onPaid: () => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const [height, setHeight] = useState(560);
  const [state, setState] = useState<"loading" | "ready" | "paid" | "declined">("loading");

  useEffect(() => {
    window.AuthorizeNetIFrame = {
      onReceiveCommunication: (q: string) => {
        const action = /(?:^|&)action=([^&]+)/.exec(q)?.[1];
        if (action === "resizeWindow") {
          const h = Number(/(?:^|&)height=(\d+)/.exec(q)?.[1]);
          if (h) setHeight(Math.min(Math.max(h + 24, 420), 1200));
        } else if (action === "cancel") {
          onClose();
        } else if (action === "transactResponse") {
          const raw = q.slice(q.indexOf("response=") + 9);
          let r: { responseCode?: string } = {};
          try {
            r = JSON.parse(raw);
          } catch {
            try {
              r = JSON.parse(decodeURIComponent(raw));
            } catch {}
          }
          if (r.responseCode === "1") {
            setState("paid");
            void onPaid();
          } else setState("declined");
        }
      },
    };
    form.current?.submit();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      delete window.AuthorizeNetIFrame;
      document.body.style.overflow = prev;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Checkout">
      <div className="flex min-h-full items-start justify-center p-3 sm:items-center sm:p-6">
        <div className="pop relative w-full max-w-[980px] overflow-hidden rounded-[28px] bg-white shadow-2xl">
          <button onClick={onClose} className="absolute top-4 right-4 z-10 grid size-10 place-items-center rounded-full bg-cream2 text-lg text-muted hover:text-ink" aria-label="Close checkout">
            ✕
          </button>
          <div className="grid md:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
            {/* Our side: what they're buying */}
            <aside className="relative overflow-hidden bg-gradient-to-br from-[#FFF1E6] via-[#FFE8D6] to-[#FFD9BD] p-7 sm:p-9">
              <div aria-hidden className="absolute -right-16 -bottom-16 size-56 rounded-full bg-white/40 blur-2xl" />
              <div className="relative flex items-center gap-2 font-display text-lg font-bold">
                <LogoMark className="h-6 w-7" /> Visibloom
              </div>
              <p className="relative mt-8 text-sm font-semibold text-muted">{sheet.subtitle}</p>
              <h2 className="relative mt-1 font-display text-[28px] leading-tight font-bold">{sheet.title}</h2>
              <p className="relative mt-4 font-display text-[44px] leading-none font-bold">
                ${sheet.amount.toLocaleString("en-US")}
                <span className="ml-2 text-base font-medium text-muted">{sheet.period}</span>
              </p>
              <ul className="relative mt-6 space-y-2.5 text-[15px]">
                {sheet.lines.map((l) => (
                  <li key={l} className="flex gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white text-xs text-good">✓</span>
                    {l}
                  </li>
                ))}
              </ul>
              <div className="relative mt-8 space-y-2 border-t border-black/10 pt-5 text-xs text-muted">
                <p className="flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="size-4 text-good" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                    <rect x="5" y="11" width="14" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                  Secure payment processed by Authorize.net, a Visa solution
                </p>
                <p>Your card details go straight to Authorize.net. Visibloom never sees or stores them.</p>
                <p>Invoice {sheet.invoice}</p>
              </div>
            </aside>

            {/* Authorize.net's secure form */}
            <section className="relative p-3 sm:p-5">
              <p className="px-3 pt-3 font-display text-lg font-bold sm:px-4">Payment details</p>
              {state === "loading" && (
                <div className="absolute inset-x-0 top-24 flex flex-col items-center gap-3 text-sm text-muted">
                  <span className="size-8 animate-spin rounded-full border-[3px] border-accent/25 border-t-accent" />
                  Loading secure payment form…
                </div>
              )}
              {state === "paid" ? (
                <div className="grid min-h-[420px] place-items-center text-center">
                  <div>
                    <span className="mx-auto grid size-16 place-items-center rounded-full bg-good/10 text-3xl text-good">✓</span>
                    <p className="mt-4 font-display text-2xl font-bold">Payment approved</p>
                    <p className="mt-1 text-muted">Adding it to your account…</p>
                  </div>
                </div>
              ) : (
                <>
                  {state === "declined" && <p className="mx-3 mt-3 rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad">That card was declined. Please check the details or try another card.</p>}
                  <form ref={form} method="post" action={sheet.url} target="anet-frame" className="hidden">
                    <input type="hidden" name="token" value={sheet.token} />
                  </form>
                  <iframe
                    name="anet-frame"
                    title="Secure payment form"
                    onLoad={() => setState((s) => (s === "loading" ? "ready" : s))}
                    className="w-full border-0 transition-[height]"
                    style={{ height }}
                  />
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
