"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SALE_PLANS, type PaidPlan } from "@/lib/billing/plans";
import type { Pricing } from "@/lib/billing/pricing";
import { card } from "./executive";

const input =
  "h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none transition focus:border-accent";
const check = "size-4 accent-[#D4500F]";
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

function Field({
  label,
  span = "",
  children,
}: {
  label: string;
  span?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block text-xs font-semibold text-muted ${span}`}>
      {label}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-8 border-t border-line pt-6">
      <h3 className="text-sm font-bold">{title}</h3>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

/** Admin: edit prices, allowances, feature lists and add-ons. Saved values apply everywhere. */
export function PricingEditor() {
  const [p, setP] = useState<Pricing | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<PaidPlan>("pro");
  const [expanded, setExpanded] = useState(false);

  // Load the prices only when the editor is opened.
  useEffect(() => {
    if (!expanded || p) return;
    fetch("/api/admin/pricing")
      .then((r) => r.json())
      .then((d: { live?: Pricing }) => d.live && setP(d.live))
      .catch(() => {});
  }, [expanded, p]);

  const save = async (body: unknown) => {
    setBusy(true);
    setMsg(null);
    const r = (await fetch("/api/admin/pricing", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((x) => x.json())
      .catch(() => ({ error: "Couldn’t save." }))) as {
      ok?: boolean;
      error?: string;
    };
    setBusy(false);
    if (r.ok) {
      setMsg({
        ok: true,
        text: "Saved. New prices show everywhere within a minute. Existing subscriptions keep the price they signed up at.",
      });
      const d = (await fetch("/api/admin/pricing").then((x) => x.json())) as {
        live?: Pricing;
      };
      if (d.live) setP(d.live);
    } else setMsg({ ok: false, text: r.error ?? "Couldn’t save." });
  };

  if (!expanded)
    return (
      <section
        className={`${card} flex flex-wrap items-center justify-between gap-4 p-6`}
      >
        <div>
          <h2 className="font-display text-lg font-bold">
            Pricing &amp; plans
          </h2>
          <p className="mt-1 text-sm text-muted">
            Prices, allowances, features and add-ons for the homepage, /plans,
            billing and checkout.
          </p>
        </div>
        <button
          onClick={() => setExpanded(true)}
          className="h-10 rounded-xl border border-line px-4 text-sm font-semibold transition hover:border-ink"
        >
          Open pricing editor
        </button>
      </section>
    );

  if (!p)
    return (
      <section className={`${card} p-6 text-sm text-muted`}>
        Loading pricing…
      </section>
    );
  const plan = p.plans[open];
  const tools = p.tools[open];
  const setPlan = (k: string, v: unknown) =>
    setP({ ...p, plans: { ...p.plans, [open]: { ...plan, [k]: v } } });
  const setTool = (k: string, v: unknown) =>
    setP({ ...p, tools: { ...p.tools, [open]: { ...tools, [k]: v } } });

  return (
    <section className={`${card} p-6 sm:p-7`}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold">
            Pricing &amp; plans
          </h2>
          <p className="mt-1 text-sm text-muted">
            Prices, allowances and features for the homepage, /plans, billing
            and checkout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Plan"
            className="flex gap-1 rounded-full bg-cream2 p-1 text-sm font-semibold"
          >
            {SALE_PLANS.map((id) => (
              <button
                key={id}
                role="tab"
                aria-selected={open === id}
                onClick={() => setOpen(id)}
                className={`rounded-full px-4 py-1.5 transition ${open === id ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {p.plans[id].name}
              </button>
            ))}
          </div>
          <button
            onClick={() => setExpanded(false)}
            className="h-10 rounded-xl px-3 text-sm font-semibold text-muted transition hover:text-ink"
          >
            Close
          </button>
        </div>
      </header>

      <Section title="Plan details">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Name">
            <input
              className={input}
              value={plan.name}
              onChange={(e) => setPlan("name", e.target.value)}
            />
          </Field>
          <Field label="Button text" span="sm:col-span-2">
            <input
              className={input}
              value={plan.button}
              onChange={(e) => setPlan("button", e.target.value)}
            />
          </Field>
          <Field label="Who it’s for" span="sm:col-span-3">
            <input
              className={input}
              value={plan.for}
              onChange={(e) => setPlan("for", e.target.value)}
            />
          </Field>
          <Field
            label="Features (one per line, shown on pricing cards)"
            span="sm:col-span-3"
          >
            <textarea
              className="min-h-[180px] w-full rounded-xl border border-line bg-white p-3 text-sm leading-relaxed outline-none transition focus:border-accent"
              value={plan.features.join("\n")}
              onChange={(e) => setPlan("features", e.target.value.split("\n"))}
            />
          </Field>
        </div>
      </Section>

      <Section title="Prices and allowances">
        <div className="grid gap-4 sm:grid-cols-3">
          {NUMS.map(([k, label]) => (
            <Field key={k} label={label}>
              <input
                className={input}
                inputMode="decimal"
                value={String(plan[k])}
                onChange={(e) =>
                  setPlan(k, Number(e.target.value.replace(/[^\d.]/g, "")) || 0)
                }
              />
            </Field>
          ))}
          {TOOL_NUMS.map(([k, label]) => (
            <Field key={k} label={label}>
              <input
                className={input}
                inputMode="numeric"
                value={String(tools[k])}
                onChange={(e) =>
                  setTool(k, Number(e.target.value.replace(/\D/g, "")) || 0)
                }
              />
            </Field>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
          {TOOL_FLAGS.map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={tools[k]}
                onChange={(e) => setTool(k, e.target.checked)}
                className={check}
              />
              {label}
            </label>
          ))}
        </div>
      </Section>

      <Section
        title="Launch offer"
        hint="Percent off the first monthly charges, for checkouts started on or before the end date (end of day, US Pacific). Checkout charges it. Monthly plans only."
      >
        <div className="rounded-xl bg-cream2 p-4">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={p.promo.on}
              onChange={(e) =>
                setP({ ...p, promo: { ...p.promo, on: e.target.checked } })
              }
              className={check}
            />
            Offer is on
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <Field label="Label">
              <input
                className={input}
                value={p.promo.label}
                onChange={(e) =>
                  setP({ ...p, promo: { ...p.promo, label: e.target.value } })
                }
              />
            </Field>
            <Field label="% off">
              <input
                className={input}
                inputMode="numeric"
                value={String(p.promo.percent)}
                onChange={(e) =>
                  setP({
                    ...p,
                    promo: {
                      ...p.promo,
                      percent: Number(e.target.value.replace(/\D/g, "")) || 0,
                    },
                  })
                }
              />
            </Field>
            <Field label="First months">
              <input
                className={input}
                inputMode="numeric"
                value={String(p.promo.months)}
                onChange={(e) =>
                  setP({
                    ...p,
                    promo: {
                      ...p.promo,
                      months: Number(e.target.value.replace(/\D/g, "")) || 1,
                    },
                  })
                }
              />
            </Field>
            <Field label="Ends on">
              <input
                type="date"
                className={input}
                value={p.promo.endsAt}
                onChange={(e) =>
                  setP({ ...p, promo: { ...p.promo, endsAt: e.target.value } })
                }
              />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Add-ons">
        <div className="grid gap-4 sm:grid-cols-3">
          {p.addons.map((a, i) => (
            <div key={a.id} className="rounded-xl border border-line p-4">
              <Field label="Name">
                <input
                  className={input}
                  value={a.label}
                  onChange={(e) =>
                    setP({
                      ...p,
                      addons: p.addons.map((x, j) =>
                        j === i ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                />
              </Field>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Field label="Amount">
                  <input
                    className={input}
                    value={String(a.amount)}
                    onChange={(e) =>
                      setP({
                        ...p,
                        addons: p.addons.map((x, j) =>
                          j === i
                            ? {
                                ...x,
                                amount:
                                  Number(e.target.value.replace(/\D/g, "")) ||
                                  0,
                              }
                            : x,
                        ),
                      })
                    }
                  />
                </Field>
                <Field label="$ / month">
                  <input
                    className={input}
                    value={String(a.price)}
                    onChange={(e) =>
                      setP({
                        ...p,
                        addons: p.addons.map((x, j) =>
                          j === i
                            ? {
                                ...x,
                                price:
                                  Number(
                                    e.target.value.replace(/[^\d.]/g, ""),
                                  ) || 0,
                              }
                            : x,
                        ),
                      })
                    }
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {msg && (
        <p
          className={`mt-6 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}
        >
          {msg.text}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <button
          disabled={busy}
          onClick={() =>
            void save({
              plans: Object.fromEntries(
                Object.entries(p.plans).map(([k, v]) => [
                  k,
                  { ...v, features: v.features.filter((f) => f.trim()) },
                ]),
              ),
              addons: Object.fromEntries(p.addons.map((a) => [a.id, a])),
              tools: p.tools,
              promo: p.promo,
            })
          }
          className="h-11 rounded-xl bg-accent px-6 text-sm font-bold text-white transition hover:bg-accent2 disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save pricing"}
        </button>
        <button
          disabled={busy}
          onClick={() =>
            confirm(
              "Reset all prices, allowances and features to the defaults?",
            ) && void save({})
          }
          className="h-11 rounded-xl px-4 text-sm font-semibold text-muted transition hover:text-ink disabled:opacity-50"
        >
          Reset to defaults
        </button>
      </div>
    </section>
  );
}
