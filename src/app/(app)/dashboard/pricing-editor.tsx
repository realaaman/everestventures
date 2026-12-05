"use client";

import { useEffect, useState } from "react";
import { SALE_PLANS, type PaidPlan } from "@/lib/billing/plans";
import type { Pricing } from "@/lib/billing/pricing";
import { card } from "./executive";

const field = "h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-accent";
const NUMS = [
  ["month", "Monthly price ($)"],
  ["yearTotal", "Yearly price ($)"],
  ["articles", "Articles / month"],
  ["prompts", "Tracked prompts"],
  ["authority", "Authority credits"],
  ["businesses", "Businesses"],
] as const;
const TOOL_NUMS = [
  ["keywordSearches", "Keyword searches / month"],
  ["keywordRows", "Keyword rows per search"],
] as const;
const TOOL_FLAGS = [
  ["contentGap", "Content gap analysis"],
  ["whiteLabel", "White-label reports"],
  ["agencyDashboard", "Agency dashboard"],
] as const;

/** Admin: edit prices, allowances, feature lists and add-ons. Saved values apply everywhere. */
export function PricingEditor() {
  const [p, setP] = useState<Pricing | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<PaidPlan>("pro");

  useEffect(() => {
    fetch("/api/admin/pricing")
      .then((r) => r.json())
      .then((d: { live?: Pricing }) => d.live && setP(d.live))
      .catch(() => {});
  }, []);

  const save = async (body: unknown) => {
    setBusy(true);
    setMsg(null);
    const r = (await fetch("/api/admin/pricing", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then((x) => x.json())
      .catch(() => ({ error: "Couldn’t save." }))) as { ok?: boolean; error?: string };
    setBusy(false);
    if (r.ok) {
      setMsg({ ok: true, text: "Saved. New prices show everywhere within a minute. Existing subscriptions keep the price they signed up at." });
      const d = (await fetch("/api/admin/pricing").then((x) => x.json())) as { live?: Pricing };
      if (d.live) setP(d.live);
    } else setMsg({ ok: false, text: r.error ?? "Couldn’t save." });
  };

  if (!p) return <section className={`${card} p-6 text-sm text-muted`}>Loading pricing…</section>;
  const plan = p.plans[open];
  const tools = p.tools[open];
  const setPlan = (k: string, v: unknown) => setP({ ...p, plans: { ...p.plans, [open]: { ...plan, [k]: v } } });
  const setTool = (k: string, v: unknown) => setP({ ...p, tools: { ...p.tools, [open]: { ...tools, [k]: v } } });

  return (
    <section className={`${card} p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Pricing &amp; plans</h2>
          <p className="text-sm text-muted">Prices, allowances and features for the homepage, /plans, billing and checkout.</p>
        </div>
        <div className="flex gap-1 rounded-full bg-cream2 p-1 text-sm font-semibold">
          {SALE_PLANS.map((id) => (
            <button key={id} onClick={() => setOpen(id)} className={`rounded-full px-3 py-1.5 ${open === id ? "bg-white shadow-sm" : "text-muted"}`}>
              {p.plans[id].name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-semibold text-muted">
          Name
          <input className={`${field} mt-1`} value={plan.name} onChange={(e) => setPlan("name", e.target.value)} />
        </label>
        <label className="text-xs font-semibold text-muted sm:col-span-2">
          Button
          <input className={`${field} mt-1`} value={plan.button} onChange={(e) => setPlan("button", e.target.value)} />
        </label>
        {NUMS.map(([k, label]) => (
          <label key={k} className="text-xs font-semibold text-muted">
            {label}
            <input className={`${field} mt-1`} inputMode="decimal" value={String(plan[k])} onChange={(e) => setPlan(k, Number(e.target.value.replace(/[^\d.]/g, "")) || 0)} />
          </label>
        ))}
        {TOOL_NUMS.map(([k, label]) => (
          <label key={k} className="text-xs font-semibold text-muted">
            {label}
            <input className={`${field} mt-1`} inputMode="numeric" value={String(tools[k])} onChange={(e) => setTool(k, Number(e.target.value.replace(/\D/g, "")) || 0)} />
          </label>
        ))}
        <div className="flex flex-wrap items-end gap-3 sm:col-span-3">
          {TOOL_FLAGS.map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={tools[k]} onChange={(e) => setTool(k, e.target.checked)} className="size-4 accent-[#D4500F]" />
              {label}
            </label>
          ))}
        </div>
        <label className="text-xs font-semibold text-muted sm:col-span-3">
          Who it&rsquo;s for
          <input className={`${field} mt-1`} value={plan.for} onChange={(e) => setPlan("for", e.target.value)} />
        </label>
        <label className="text-xs font-semibold text-muted sm:col-span-3">
          Features (one per line, shown on pricing cards)
          <textarea
            className="mt-1 min-h-[180px] w-full rounded-xl border border-line bg-white p-3 text-sm outline-none focus:border-accent"
            value={plan.features.join("\n")}
            onChange={(e) => setPlan("features", e.target.value.split("\n"))}
          />
        </label>
      </div>

      <h3 className="mt-6 text-sm font-bold">Launch offer</h3>
      <p className="text-xs text-muted">Percent off the first monthly charges, for checkouts started on or before the end date (end of day, US Pacific). Checkout charges it. Monthly plans only.</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-5">
        <label className="flex items-center gap-2 text-sm sm:col-span-1">
          <input type="checkbox" checked={p.promo.on} onChange={(e) => setP({ ...p, promo: { ...p.promo, on: e.target.checked } })} className="size-4 accent-[#D4500F]" />
          Offer on
        </label>
        <label className="text-xs font-semibold text-muted">
          Label
          <input className={`${field} mt-1`} value={p.promo.label} onChange={(e) => setP({ ...p, promo: { ...p.promo, label: e.target.value } })} />
        </label>
        <label className="text-xs font-semibold text-muted">
          % off
          <input className={`${field} mt-1`} inputMode="numeric" value={String(p.promo.percent)} onChange={(e) => setP({ ...p, promo: { ...p.promo, percent: Number(e.target.value.replace(/\D/g, "")) || 0 } })} />
        </label>
        <label className="text-xs font-semibold text-muted">
          First months
          <input className={`${field} mt-1`} inputMode="numeric" value={String(p.promo.months)} onChange={(e) => setP({ ...p, promo: { ...p.promo, months: Number(e.target.value.replace(/\D/g, "")) || 1 } })} />
        </label>
        <label className="text-xs font-semibold text-muted">
          Ends on
          <input type="date" className={`${field} mt-1`} value={p.promo.endsAt} onChange={(e) => setP({ ...p, promo: { ...p.promo, endsAt: e.target.value } })} />
        </label>
      </div>

      <h3 className="mt-6 text-sm font-bold">Add-ons</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        {p.addons.map((a, i) => (
          <div key={a.id} className="rounded-xl border border-line p-3">
            <input className={field} value={a.label} onChange={(e) => setP({ ...p, addons: p.addons.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            <div className="mt-2 flex gap-2">
              <label className="flex-1 text-xs text-muted">
                Amount
                <input className={`${field} mt-1`} value={String(a.amount)} onChange={(e) => setP({ ...p, addons: p.addons.map((x, j) => (j === i ? { ...x, amount: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)) })} />
              </label>
              <label className="flex-1 text-xs text-muted">
                $ / month
                <input className={`${field} mt-1`} value={String(a.price)} onChange={(e) => setP({ ...p, addons: p.addons.map((x, j) => (j === i ? { ...x, price: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 } : x)) })} />
              </label>
            </div>
          </div>
        ))}
      </div>

      {msg && <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>{msg.text}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          disabled={busy}
          onClick={() => void save({ plans: Object.fromEntries(Object.entries(p.plans).map(([k, v]) => [k, { ...v, features: v.features.filter((f) => f.trim()) }])), addons: Object.fromEntries(p.addons.map((a) => [a.id, a])), tools: p.tools, promo: p.promo })}
          className="h-11 rounded-xl bg-accent px-5 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save pricing"}
        </button>
        <button
          disabled={busy}
          onClick={() => confirm("Reset all prices, allowances and features to the defaults?") && void save({})}
          className="h-11 rounded-xl border border-line px-5 text-sm font-semibold text-muted hover:text-ink disabled:opacity-50"
        >
          Reset to defaults
        </button>
      </div>
    </section>
  );
}
