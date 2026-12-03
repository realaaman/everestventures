"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/app/logo";
import { confetti, Reveal } from "@/components/app/motion";
import { CREDIT_COSTS, CREDIT_PACKS, PLANS, type Interval, type PackId, type PaidPlan } from "@/lib/billing/plans";
import { card } from "./executive";
import type { Client } from "./types";

type Sheet = { url: string; token: string; invoice: string; title: string; subtitle: string; amount: number; period: string; lines: readonly string[] };
export type Credits = { balance: number; history: { delta: number; reason: string; created_at: string }[] };
export type Sub = { location_id: string | null; plan: string; billing_interval: string | null; status: string; current_period_end: string | null; amount: number | null };

const STATUS: Record<string, [string, string]> = {
  active: ["Active", "bg-good/10 text-good"],
  canceling: ["Cancels at period end", "bg-accent/10 text-accent"],
  suspended: ["Payment problem", "bg-bad/10 text-bad"],
};

export function BillingView({ clients, subs, selectedId, checkout, ready, credits }: { clients: Client[]; subs: Sub[]; selectedId: string | null; checkout: string | null; ready: boolean; credits: Credits | null }) {
  const router = useRouter();
  const [loc, setLoc] = useState(selectedId ?? clients[0]?.id ?? "");
  const [interval, setInterval_] = useState<Interval>("month");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "good" | "bad" | "info"; text: string } | null>(checkout ? { tone: "info", text: "Confirming your payment…" } : null);
  const [sheet, setSheet] = useState<Sheet | null>(null);

  const liveSub = (id: string) => subs.find((s) => s.location_id === id && STATUS[s.status]);
  const current = clients.find((c) => c.id === loc);
  const sub = current ? liveSub(current.id) : undefined;

  // Confirm a payment on our side (it can take a few seconds to show up at Authorize.net).
  const confirmPayment = async (invoice: string, isStale: () => boolean = () => false) => {
    for (let i = 0; i < 12 && !isStale(); i++) {
      const r = await fetch("/api/billing/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invoice }) })
        .then((x) => x.json() as Promise<{ status?: string }>)
        .catch(() => ({ status: "waiting" }));
      if (r.status === "subscribed" || r.status === "completed") {
        setMsg({ tone: "good", text: r.status === "completed" ? "Payment received. Your credits are added." : "You’re all set. Your plan is active and its credits are added." });
        confetti();
        router.replace(`/dashboard?view=billing&loc=${loc}`);
        router.refresh();
        return true;
      }
      if (r.status === "failed") {
        setMsg({ tone: "bad", text: "The payment didn’t go through, so nothing was added. Please try again." });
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

  const choose = (plan: PaidPlan) =>
    pay(plan, { locationId: loc, plan, interval, embedded: true }, {
      title: `${PLANS[plan].name} plan`,
      subtitle: current?.name ?? "",
      amount: interval === "month" ? PLANS[plan].month : PLANS[plan].year * 12,
      period: interval === "month" ? "per month" : "per year",
      lines: PLANS[plan].features,
    });
  const buy = (pack: PackId) => {
    const p = CREDIT_PACKS.find((x) => x.id === pack)!;
    return pay(pack, { pack, embedded: true }, {
      title: `${p.credits.toLocaleString("en-US")} credits`,
      subtitle: "One-off top up",
      amount: p.price,
      period: "one time",
      lines: ["Credits never expire", `About ${Math.floor(p.credits / CREDIT_COSTS.rescan)} re-scans`, "Use them on any of your businesses"],
    });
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

  const cancel = async () => {
    if (!confirm("Cancel this plan? You keep it until the end of the period you paid for.")) return;
    setBusy("cancel");
    const d = (await fetch("/api/billing/cancel", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locationId: loc }) })
      .then((x) => x.json())
      .catch(() => ({ error: "Couldn’t cancel just now." }))) as { ok?: boolean; error?: string };
    setBusy(null);
    if (d.ok) {
      setMsg({ tone: "info", text: "Cancelled. You keep your plan until the end of the paid period." });
      router.refresh();
    } else setMsg({ tone: "bad", text: d.error ?? "Couldn’t cancel just now." });
  };

  const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—");

  return (
    <div className="space-y-6">
      {sheet && (
        <CheckoutSheet
          sheet={sheet}
          onClose={() => setSheet(null)}
          onPaid={async () => {
            const inv = sheet.invoice;
            setMsg({ tone: "info", text: "Confirming your payment…" });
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

      {credits && <CreditsCard credits={credits} ready={ready} busy={busy} onBuy={buy} />}

      {/* Current plan per business */}
      <Reveal className={`${card} p-6 sm:p-7`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-bold">Your plans</h2>
          <span className="text-sm text-muted">Pro covers 1 business · Growth covers up to 5</span>
        </div>
        <ul className="mt-4 divide-y divide-line/70">
          {clients.map((c) => {
            const s = liveSub(c.id);
            const covered = !s && c.plan !== "free";
            const [label, tone] = s ? STATUS[s.status] : covered ? ["Included", "bg-good/10 text-good"] : ["Free", "bg-cream2 text-muted"];
            return (
              <li key={c.id} className={`flex flex-wrap items-center gap-3 py-3.5 ${c.id === loc ? "" : ""}`}>
                <button onClick={() => setLoc(c.id)} className={`flex min-w-0 flex-1 items-center gap-3 text-left ${c.id === loc ? "text-accent" : ""}`}>
                  <span className={`size-2.5 shrink-0 rounded-full ${c.id === loc ? "bg-accent" : "bg-line"}`} />
                  <span className="min-w-0">
                    <b className="block truncate">{c.name}</b>
                    <span className="block text-xs text-muted">
                      {s
                        ? `${PLANS[s.plan as PaidPlan]?.name ?? s.plan} · $${Number(s.amount ?? 0).toLocaleString("en-US")}/${s.billing_interval === "year" ? "yr" : "mo"} · ${s.status === "canceling" ? "ends" : "renews"} ${date(s.current_period_end)}`
                        : covered
                          ? `Covered by your ${c.plan === "growth" ? "Growth" : "Pro"} plan`
                          : "Free plan"}
                    </span>
                  </span>
                </button>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{label}</span>
                {s && (s.status === "active" || s.status === "suspended") && c.id === loc && (
                  <button onClick={cancel} disabled={busy === "cancel"} className="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-muted hover:border-bad/40 hover:text-bad disabled:opacity-50">
                    {busy === "cancel" ? "Cancelling…" : "Cancel plan"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Reveal>

      {/* Plan picker for the selected business */}
      {current && !sub && current.plan !== "growth" && (
        <Reveal className={`${card} p-6 sm:p-8`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-[22px] font-bold">Upgrade {current.name}</h2>
              <p className="mt-1 text-sm text-muted">Secure checkout by Authorize.net. Cancel anytime.</p>
            </div>
            <div className="flex rounded-full bg-cream2 p-1 text-sm">
              {(["month", "year"] as const).map((i) => (
                <button key={i} onClick={() => setInterval_(i)} className={`rounded-full px-4 py-1.5 font-semibold transition ${interval === i ? "bg-white text-ink shadow-sm" : "text-muted"}`}>
                  {i === "month" ? "Monthly" : "Yearly"}
                  {i === "year" && <span className="ml-1.5 text-xs text-good">2 months free</span>}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {(Object.keys(PLANS) as PaidPlan[]).map((k) => {
              const p = PLANS[k];
              const hot = k === "pro";
              return (
                <div key={k} className={`relative rounded-[20px] border p-6 ${hot ? "border-accent/50 bg-gradient-to-b from-[#FFF4EB] to-white shadow-[0_24px_50px_-30px_rgba(242,100,30,.6)]" : "border-line bg-white"}`}>
                  {hot && <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 text-xs font-bold text-white">Most popular</span>}
                  <p className="font-display text-xl font-bold">{p.name}</p>
                  <p className="text-sm text-muted">{p.blurb}</p>
                  <p className="mt-4 font-display text-[40px] leading-none font-bold">
                    ${interval === "month" ? p.month : p.year}
                    <span className="text-base font-medium text-muted">/mo</span>
                  </p>
                  <p className="mt-1 h-5 text-xs text-muted">{interval === "year" ? `$${(p.year * 12).toLocaleString("en-US")} billed yearly` : "billed monthly"}</p>
                  <ul className="mt-4 space-y-2 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <span className="text-good">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => choose(k)}
                    disabled={!ready || !!busy}
                    className={`mt-6 inline-flex h-12 w-full items-center justify-center rounded-full font-semibold transition disabled:opacity-50 ${hot ? "bg-accent text-white hover:bg-accent2" : "bg-black text-white hover:bg-accent"}`}
                  >
                    {busy === k ? "Opening secure checkout…" : `Choose ${p.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </Reveal>
      )}
    </div>
  );
}

const REASON: Record<string, string> = {
  starter: "Welcome credits",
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
  answer_page: "AI answer page",
};

function CreditsCard({ credits, ready, busy, onBuy }: { credits: Credits; ready: boolean; busy: string | null; onBuy: (p: PackId) => void }) {
  return (
    <Reveal className={`${card} overflow-hidden`}>
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div className="relative bg-gradient-to-br from-[#FFF1E6] to-[#FFE2CC] p-6 sm:p-7">
          <p className="text-xs font-bold tracking-[.16em] text-accent uppercase">Credits</p>
          <p className="mt-2 flex items-center gap-2 font-display text-[52px] leading-none font-bold tabular-nums">
            <svg viewBox="0 0 24 24" className="size-9 text-accent" fill="currentColor" aria-hidden>
              <path d="M13 2 4.5 13.2h6.3L9.6 22 19.5 9.8h-6.6Z" />
            </svg>
            {credits.balance.toLocaleString("en-US")}
          </p>
          <p className="mt-2 text-sm text-muted">available to spend</p>
          <ul className="mt-5 space-y-1.5 text-sm">
            <li className="flex justify-between gap-3"><span>Re-scan a business</span><b>{CREDIT_COSTS.rescan} credits</b></li>
            <li className="flex justify-between gap-3"><span>Add a new business (incl. its scan)</span><b>{CREDIT_COSTS.newBusiness} credits</b></li>
            <li className="flex justify-between gap-3"><span>AI content &amp; fixes</span><b>from {CREDIT_COSTS.content} credits</b></li>
            <li className="flex justify-between gap-3 text-muted"><span>Your first business &amp; scan</span><b className="text-good">free</b></li>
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
                <span className="text-xs text-faint">{((p.price / p.credits) * 100).toFixed(0)}¢ per credit</span>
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
