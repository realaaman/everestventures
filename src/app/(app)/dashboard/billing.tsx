"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/app/logo";
import { confetti, Reveal } from "@/components/app/motion";
import { AUTHORITY_DISCLAIMER, GuaranteeNote, IntervalToggle, PricingCards, TrialNote, type SalePlan } from "@/components/billing/pricing-cards";
import { TRIAL_DAYS, chargeFor, featureItems, isPaidPlan, type Addon, type AddonId, type Interval, type PaidPlan, type Promo, promoLive, promoPrice } from "@/lib/billing/plans";
import type { Allowance, Usage } from "@/lib/billing/usage";
import { card } from "./executive";
import type { Client } from "./types";

type Sheet = { url: string; token: string; invoice: string; title: string; subtitle: string; amount: number; period: string; lines: readonly string[] };
export type Credits = { balance: number; history: { delta: number; reason: string; created_at: string }[] };
export type Sub = { location_id: string | null; plan: string; billing_interval: string | null; status: string; current_period_end: string | null; amount: number | null; trial_ends_at?: string | null };
export type ActiveAddon = { id: string; addon: AddonId; status: string; price: number; current_period_end: string | null };
export type BillingSetup = {
  trialOk: boolean;
  want?: PaidPlan;
  interval: Interval;
  plans: SalePlan[];
  promo?: Promo;
  addons: Addon[];
  allowance: Allowance | null;
  usage: Usage | null;
  active: ActiveAddon[];
  owner: boolean;
};

const STATUS: Record<string, [string, string]> = {
  trialing: ["Free trial", "bg-lilac text-ink"],
  active: ["Active", "bg-good/10 text-good"],
  canceling: ["Ends at period end", "bg-accent/10 text-accent"],
  suspended: ["Payment problem", "bg-bad/10 text-bad"],
};

export function BillingView({ clients, subs, checkout, ready, setup }: { clients: Client[]; subs: Sub[]; checkout: string | null; ready: boolean; setup: BillingSetup }) {
  const router = useRouter();
  const [interval, setInterval] = useState<Interval>(setup.interval);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "good" | "bad" | "info"; text: string } | null>(checkout ? { tone: "info", text: "Confirming your payment…" } : null);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  const sub = subs.find((s) => STATUS[s.status]);
  const trial = setup.trialOk && !sub;
  const planOf = (id: string | undefined | null) => setup.plans.find((p) => p.id === id)?.plan;

  // Confirm a payment on our side (it can take a few seconds to show up at Authorize.net).
  const confirmPayment = async (invoice: string, isStale: () => boolean = () => false) => {
    for (let i = 0; i < 12 && !isStale(); i++) {
      const r = await fetch("/api/billing/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invoice }) })
        .then((x) => x.json() as Promise<{ status?: string; trial?: boolean }>)
        .catch(() => ({ status: "waiting" }) as { status?: string; trial?: boolean });
      if (r.status === "subscribed" || r.status === "completed") {
        setMsg({ tone: "good", text: r.status === "completed" ? "Payment received. Your add-on is active." : r.trial ? "Your free trial has started." : "You’re all set. Your plan is active." });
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

  const choose = async (id: PaidPlan, iv: Interval = interval) => {
    const p = planOf(id);
    if (!p) return;
    const price = chargeFor(p, iv);
    const per = iv === "month" ? "a month" : "a year";
    // The launch offer, as checkout will charge it (monthly plans only).
    const promo = setup.promo;
    const deal = promo && iv === "month" && promoLive(promo, Date.now()) ? promoPrice(p.month, promo) : null;
    const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
    const priceText = deal ? `${usd(deal)} a month for ${promo!.months} months (${promo!.percent}% off), then ${usd(price)} a month` : `${usd(price)} ${per}`;
    return pay(id, { plan: id, interval: iv, trial, embedded: true }, {
      title: `${p.name} plan`,
      subtitle: trial ? `${TRIAL_DAYS} days free, then ${priceText}` : priceText,
      amount: trial ? 0 : (deal ?? price),
      period: trial ? "due today" : iv === "month" ? "per month" : "per year",
      lines: [
        ...featureItems(p.features).slice(0, 4),
        ...(trial
          ? [`A payment method is required. We check your card with a $1 hold, released straight away. Unless you cancel before day ${TRIAL_DAYS}, your card is charged ${priceText} automatically until you cancel.`]
          : [`Renews automatically ${per} until you cancel.`, ...(sub ? ["Your current plan stops billing when this starts."] : [])]),
      ],
    });
  };

  // Arrived from the pricing page with a plan picked: open checkout once.
  const opened = useRef(false);
  useEffect(() => {
    if (!setup.want || opened.current || !ready || checkout) return;
    opened.current = true;
    void choose(setup.want, setup.interval);
  }, [setup.want, ready, checkout]); // eslint-disable-line react-hooks/exhaustive-deps

  const buyAddon = (a: Addon) =>
    pay(`addon:${a.id}`, { addon: a.id, embedded: true }, {
      title: `${a.amount} ${a.label}`,
      subtitle: "Monthly add-on",
      amount: a.price,
      period: "per month",
      lines: [`Added to this month’s allowance as soon as you pay`, `Renews automatically each month at $${a.price} until you cancel`, "Cancel any time from Billing", ...(a.id === "authority" ? [AUTHORITY_DISCLAIMER] : [])],
    });

  const cancel = async (addon?: ActiveAddon) => {
    const q = addon
      ? "Stop this add-on? Nothing more will be charged, and it stays until the end of the month you paid for."
      : sub?.status === "trialing"
        ? "Cancel your trial? You won’t be charged, and your plan ends when the trial does."
        : "Cancel your plan? You keep it until the end of the period you paid for. Any add-ons stop too.";
    if (!confirm(q)) return;
    setBusy(addon ? `cancel:${addon.id}` : "cancel");
    const d = (await fetch("/api/billing/cancel", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(addon ? { addon: addon.id } : {}) })
      .then((x) => x.json())
      .catch(() => ({ error: "Couldn’t cancel just now." }))) as { ok?: boolean; error?: string };
    setBusy(null);
    if (d.ok) {
      setMsg({ tone: "info", text: "Cancelled. Nothing more will be charged." });
      router.refresh();
    } else setMsg({ tone: "bad", text: d.error ?? "Couldn’t cancel just now." });
  };

  const date = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—");
  const plan = sub && isPaidPlan(sub.plan) ? planOf(sub.plan) ?? { name: sub.plan === "agency" ? "Agency" : sub.plan } : null;
  const a = setup.allowance;
  const u = setup.usage;
  const paidActive = sub?.status === "active";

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

      {/* Your plan + this month's usage */}
      <Reveal className={`${card} grid gap-6 p-6 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]`}>
        <div>
          <p className="text-xs font-bold tracking-[.14em] text-muted uppercase">Your plan</p>
          <p className="mt-2 flex flex-wrap items-center gap-3 font-display text-3xl font-bold">
            {plan?.name ?? "No plan yet"}
            {sub && <span className={`rounded-full px-3 py-1 font-body text-xs font-semibold ${STATUS[sub.status][1]}`}>{STATUS[sub.status][0]}</span>}
          </p>
          <p className="mt-2 text-[15px] text-muted">
            {!sub
              ? trial
                ? `Your first scan is free. Start a ${TRIAL_DAYS}-day free trial to keep growing.`
                : "Your first scan is free. Pick a plan to keep growing."
              : sub.status === "trialing"
                ? `Trial ends ${date(sub.trial_ends_at ?? sub.current_period_end)}. Then $${Number(sub.amount ?? 0).toLocaleString("en-US")} ${sub.billing_interval === "year" ? "a year" : "a month"}, charged automatically unless you cancel first.`
                : sub.status === "canceling"
                  ? `Ends ${date(sub.current_period_end)}. No more charges.`
                  : `$${Number(sub.amount ?? 0).toLocaleString("en-US")} ${sub.billing_interval === "year" ? "a year" : "a month"} · renews ${date(sub.current_period_end)}`}
          </p>
          <p className="mt-1 text-sm text-muted">
            {clients.length} of {a?.businesses ?? 1} business{(a?.businesses ?? 1) === 1 ? "" : "es"}
          </p>
          {sub && setup.owner && (sub.status === "active" || sub.status === "trialing" || sub.status === "suspended") && (
            <button onClick={() => cancel()} disabled={busy === "cancel"} className="mt-4 rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted hover:border-bad/40 hover:text-bad disabled:opacity-50">
              {busy === "cancel" ? "Cancelling…" : sub.status === "trialing" ? "Cancel trial" : "Cancel plan"}
            </button>
          )}
        </div>
        {a && u && a.tier !== "free" && (
          <div className="rounded-2xl bg-gradient-to-br from-[#FFF1E6] to-[#FFE2CC] p-5">
            <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">Last 30 days{a.trial ? " · trial limits" : ""}</p>
            <div className="mt-3 space-y-3.5">
              <Meter label="SEO articles" used={u.articles} of={a.articles} />
              <Meter label="Tracked AI prompts" used={u.prompts} of={a.prompts} />
              <Meter label="Authority credits" used={u.authority} of={a.authority} />
              <Meter label="Keyword searches" used={u.keywordSearches} of={a.keywordSearches} />
            </div>
          </div>
        )}
      </Reveal>

      {/* Plans */}
      <Reveal className={`${card} p-6 sm:p-7`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] font-bold">{sub ? "Change plan" : "Choose your plan"}</h2>
            <p className="mt-1 text-[15px] text-muted">Get discovered on Google, recommended by AI, and attract more customers.</p>
          </div>
          <IntervalToggle value={interval} onChange={setInterval} />
        </div>
        <div className="mt-8">
          <PricingCards plans={setup.plans} promo={setup.promo} interval={interval} current={sub?.billing_interval === interval ? sub?.plan : null} trial={trial} busy={busy} onPick={ready && setup.owner ? (p) => void choose(p) : undefined} />
        </div>
        <div className="mt-6 grid gap-3">
          {trial && <TrialNote days={TRIAL_DAYS} />}
          <GuaranteeNote className="bg-cream2" />
        </div>
      </Reveal>

      {/* Add-ons */}
      <Reveal className={`${card} p-6 sm:p-7`}>
        <h2 className="font-display text-[22px] font-bold">Add-ons</h2>
        <p className="mt-1 text-sm text-muted">Need more this month? Add to any plan. Billed monthly, cancel any time.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {setup.addons.map((x) => (
            <div key={x.id} className="flex flex-col rounded-2xl border border-line bg-white p-5">
              <b className="font-display text-2xl tabular-nums">{x.amount}</b>
              <span className="text-sm text-muted">{x.label}</span>
              <span className="mt-3 font-display text-lg font-bold">
                ${x.price}
                <span className="text-sm font-normal text-muted">/month</span>
              </span>
              <button
                onClick={() => void buyAddon(x)}
                disabled={!ready || !paidActive || !setup.owner || Boolean(busy)}
                className="mt-4 h-10 rounded-full bg-ink text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
              >
                {busy === `addon:${x.id}` ? "Opening…" : "Add"}
              </button>
            </div>
          ))}
        </div>
        {!paidActive && <p className="mt-3 text-xs text-muted">{sub?.status === "trialing" ? "Add-ons can be added once your trial ends and your plan is active." : "Add-ons go on top of an active plan."}</p>}
        {setup.active.length > 0 && (
          <ul className="mt-5 divide-y divide-line/70 rounded-2xl border border-line text-sm">
            {setup.active.map((x) => {
              const def = setup.addons.find((d) => d.id === x.addon);
              return (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <span>
                    <b>{def ? `${def.amount} ${def.label}` : x.addon}</b>
                    <span className="ml-2 text-muted">
                      ${Number(x.price)}/month · {x.status === "canceling" ? `ends ${date(x.current_period_end)}` : `renews ${date(x.current_period_end)}`}
                    </span>
                  </span>
                  {x.status === "active" && setup.owner && (
                    <button onClick={() => void cancel(x)} disabled={busy === `cancel:${x.id}`} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-muted hover:border-bad/40 hover:text-bad">
                      {busy === `cancel:${x.id}` ? "Stopping…" : "Stop"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted">{AUTHORITY_DISCLAIMER}</p>
      </Reveal>
    </div>
  );
}

function Meter({ label, used, of }: { label: string; used: number; of: number }) {
  const pct = of ? Math.min(100, (used / of) * 100) : 0;
  return (
    <div>
      <p className="flex justify-between text-sm">
        <span>{label}</span>
        <b className="tabular-nums">
          {used.toLocaleString("en-US")} / {of.toLocaleString("en-US")}
        </b>
      </p>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/70">
        <div className={`h-full rounded-full ${pct >= 100 ? "bg-bad" : "bg-accent"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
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
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-4">
                <p className="font-display text-lg font-bold">Payment details</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-good/10 px-2.5 py-1 text-xs font-semibold text-good">
                  <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                    <rect x="5" y="11" width="14" height="9" rx="2" />
                    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                  Encrypted checkout
                </span>
              </div>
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
                  <div className="mx-2 mt-3 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_40px_-24px_rgba(21,19,15,.35)] sm:mx-3">
                    <iframe
                      name="anet-frame"
                      title="Secure payment form"
                      onLoad={() => setState((s) => (s === "loading" ? "ready" : s))}
                      className="w-full border-0 transition-[height]"
                      style={{ height }}
                    />
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
