"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { confetti, Reveal } from "@/components/app/motion";
import { PLANS, type Interval, type PaidPlan } from "@/lib/billing/plans";
import { card } from "./executive";
import type { Client } from "./types";

export type Sub = { location_id: string | null; plan: string; billing_interval: string | null; status: string; current_period_end: string | null; amount: number | null };

const STATUS: Record<string, [string, string]> = {
  active: ["Active", "bg-good/10 text-good"],
  canceling: ["Cancels at period end", "bg-accent/10 text-accent"],
  suspended: ["Payment problem", "bg-bad/10 text-bad"],
};

export function BillingView({ clients, subs, selectedId, checkout, ready }: { clients: Client[]; subs: Sub[]; selectedId: string | null; checkout: string | null; ready: boolean }) {
  const router = useRouter();
  const [loc, setLoc] = useState(selectedId ?? clients[0]?.id ?? "");
  const [interval, setInterval_] = useState<Interval>("month");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "good" | "bad" | "info"; text: string } | null>(checkout ? { tone: "info", text: "Confirming your payment…" } : null);
  const form = useRef<HTMLFormElement>(null);
  const [hosted, setHosted] = useState<{ url: string; token: string } | null>(null);

  const liveSub = (id: string) => subs.find((s) => s.location_id === id && STATUS[s.status]);
  const current = clients.find((c) => c.id === loc);
  const sub = current ? liveSub(current.id) : undefined;

  // Back from the payment page: confirm (the payment can take a few seconds to show up).
  useEffect(() => {
    if (!checkout) return;
    let stop = false;
    (async () => {
      for (let i = 0; i < 12 && !stop; i++) {
        const r = await fetch("/api/billing/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invoice: checkout }) })
          .then((x) => x.json() as Promise<{ status?: string }>)
          .catch(() => ({ status: "waiting" }));
        if (r.status === "subscribed") {
          setMsg({ tone: "good", text: "You’re all set. Your plan is active." });
          confetti();
          router.replace(`/dashboard?view=billing&loc=${loc}`);
          router.refresh();
          return;
        }
        if (r.status === "failed") return setMsg({ tone: "bad", text: "The payment didn’t go through, so nothing was charged for a plan. Please try again." });
        await new Promise((ok) => setTimeout(ok, 3000));
      }
      if (!stop) setMsg({ tone: "info", text: "Your payment is still processing. Your plan will switch on within a few minutes." });
    })();
    return () => {
      stop = true;
    };
  }, [checkout]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hosted) form.current?.submit();
  }, [hosted]);

  const choose = async (plan: PaidPlan) => {
    setBusy(plan);
    setMsg(null);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locationId: loc, plan, interval }) });
      const d = (await res.json()) as { token?: string; url?: string; error?: string };
      if (d.token && d.url) return setHosted({ url: d.url, token: d.token });
      setMsg({ tone: "bad", text: d.error ?? "Couldn’t open the payment page." });
    } catch {
      setMsg({ tone: "bad", text: "Couldn’t open the payment page." });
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
      {hosted && (
        <form ref={form} method="post" action={hosted.url} className="hidden">
          <input type="hidden" name="token" value={hosted.token} />
        </form>
      )}
      {msg && (
        <p className={`rounded-2xl px-5 py-4 text-[15px] font-medium ${msg.tone === "good" ? "bg-good/10 text-good" : msg.tone === "bad" ? "bg-bad/10 text-bad" : "bg-accent/10 text-accent"}`}>
          {msg.tone === "info" && checkout && !msg.text.startsWith("Your payment") && <span className="mr-2 inline-block size-2 rounded-full bg-accent pulse-ring align-middle" />}
          {msg.text}
        </p>
      )}
      {!ready && <p className="rounded-2xl bg-cream2 px-5 py-4 text-sm text-muted">Payments aren&rsquo;t switched on yet. Plans can be chosen once Authorize.net is connected.</p>}

      {/* Current plan per business */}
      <Reveal className={`${card} p-6 sm:p-7`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-bold">Your plans</h2>
          <span className="text-sm text-muted">Billed per business location</span>
        </div>
        <ul className="mt-4 divide-y divide-line/70">
          {clients.map((c) => {
            const s = liveSub(c.id);
            const [label, tone] = s ? STATUS[s.status] : ["Free", "bg-cream2 text-muted"];
            return (
              <li key={c.id} className={`flex flex-wrap items-center gap-3 py-3.5 ${c.id === loc ? "" : ""}`}>
                <button onClick={() => setLoc(c.id)} className={`flex min-w-0 flex-1 items-center gap-3 text-left ${c.id === loc ? "text-accent" : ""}`}>
                  <span className={`size-2.5 shrink-0 rounded-full ${c.id === loc ? "bg-accent" : "bg-line"}`} />
                  <span className="min-w-0">
                    <b className="block truncate">{c.name}</b>
                    <span className="block text-xs text-muted">
                      {s
                        ? `${PLANS[s.plan as PaidPlan]?.name ?? s.plan} · $${Number(s.amount ?? 0).toLocaleString("en-US")}/${s.billing_interval === "year" ? "yr" : "mo"} · ${s.status === "canceling" ? "ends" : "renews"} ${date(s.current_period_end)}`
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
      {current && !sub && (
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
