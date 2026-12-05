import "server-only";
import { LIVE_STATUSES, applyOrgPlans } from "./org-plan";
import { randomBytes } from "node:crypto";
import { siteUrl } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cancelSubscription, createSubscription, hostedPageUrl, hostedPaymentToken, recentTransactions, transactionDetails, voidTransaction, type TxDetails } from "./authorize-net";
import { grantCredits } from "./credits";
import { CREDIT_PACKS, PLAN_CREDITS, TRIAL_DAYS, TRIAL_HOLD, chargeFor, promoLive, promoPrice, type Promo, isSalePlan, trialCredits, type AddonId, type Interval, type PackId, type PaidPlan } from "./plans";
import { getPricing } from "./pricing";

const PAID_TX = new Set(["capturedPendingSettlement", "settledSuccessfully"]);
const HELD_TX = new Set(["authorizedPendingCapture", "voided"]); // a trial's card check
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000).toISOString().slice(0, 10);

const addMonths = (d: Date, n: number) => {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), 28)));
  return x.toISOString().slice(0, 10);
};

/**
 * The launch promotion for a monthly checkout started at `at`: the discounted
 * price and how many monthly charges it covers. Null for yearly plans or when
 * no offer was running.
 */
export function introOffer(promo: Promo, month: number, interval: Interval, at: number) {
  if (interval !== "month" || !promoLive(promo, at)) return null;
  return { amount: promoPrice(month, promo), cycles: promo.months, percent: promo.percent };
}

/** May this account start a free trial? Once per account, never after a paid plan. */
export async function trialAvailable(orgId: string) {
  const { count } = await supabaseAdmin().from("subscriptions").select("id", { count: "exact", head: true }).eq("org_id", orgId);
  return !count;
}

/**
 * Open a hosted payment page for the account's plan. With a trial the card is
 * only verified (a small hold, released at once) and the first charge comes
 * when the trial ends; otherwise the first period is charged now.
 */
export async function startCheckout(o: { orgId: string; userId: string; email: string | null; plan: PaidPlan; interval: Interval; trial?: boolean; embedded?: boolean }) {
  const db = supabaseAdmin();
  const { data: live } = await db.from("subscriptions").select("plan, billing_interval").eq("org_id", o.orgId).in("status", LIVE_STATUSES).limit(1).maybeSingle();
  const { plans, promo } = await getPricing();
  const p = plans[o.plan];
  if (!isSalePlan(o.plan)) return { error: "That plan isn’t available." } as const;
  const intro = introOffer(promo, p.month, o.interval, Date.now());
  if (live?.plan === o.plan && live.billing_interval === o.interval) return { error: `You’re already on ${p.name}.` } as const;
  const trial = Boolean(o.trial) && !live && (await trialAvailable(o.orgId));
  const invoice = `VB${randomBytes(5).toString("hex").toUpperCase()}`; // 12 chars: fits on one line of the payment page
  const charge = chargeFor(p, o.interval);
  // With the promotion, a paid start is charged the discounted first month.
  const amount = trial ? TRIAL_HOLD : (intro?.amount ?? charge);
  await db.from("billing_checkouts").insert({ invoice, org_id: o.orgId, user_id: o.userId, plan: o.plan, billing_interval: o.interval, amount, charge_amount: charge, trial });
  const back = `${siteUrl()}/billing/cancel`;
  const name = `Visibloom ${p.name} ${o.interval === "month" ? "monthly" : "yearly"}`;
  const token = await hostedPaymentToken({
    amount,
    invoice,
    description: intro
      ? `${name} - ${intro.percent}% off: ${intro.amount} USD a month for ${intro.cycles} months, then ${charge} USD a month${trial ? `. ${TRIAL_DAYS} days free first. 1 USD card check, released` : ""}`
      : trial
        ? `${name} - ${TRIAL_DAYS} days free, then ${charge} USD. 1 USD card check, released`
        : name,
    email: o.email,
    returnUrl: `${siteUrl()}/billing/return/${invoice}`,
    cancelUrl: back,
    authOnly: trial,
    button: trial ? "Start free trial" : "Subscribe",
    communicatorUrl: o.embedded ? `${siteUrl()}/anet/communicator.html` : undefined,
  });
  return { token, url: hostedPageUrl(), invoice, trial } as const;
}

/** One-off credit pack: a single charge, no saved card. */
export async function startPackCheckout(o: { orgId: string; userId: string; email: string | null; pack: PackId; embedded?: boolean }) {
  const pack = CREDIT_PACKS.find((p) => p.id === o.pack);
  if (!pack) return { error: "Unknown pack." } as const;
  const invoice = `VB${randomBytes(5).toString("hex").toUpperCase()}`;
  await supabaseAdmin().from("billing_checkouts").insert({ invoice, kind: "credits", credits: pack.credits, org_id: o.orgId, user_id: o.userId, amount: pack.price });
  const back = `${siteUrl()}/billing/cancel`;
  const token = await hostedPaymentToken({
    amount: pack.price,
    invoice,
    description: `Visibloom ${pack.credits} credits`,
    email: o.email,
    returnUrl: `${siteUrl()}/billing/return/${invoice}`,
    cancelUrl: back,
    saveCard: false,
    button: "Pay now",
    communicatorUrl: o.embedded ? `${siteUrl()}/anet/communicator.html` : undefined,
  });
  return { token, url: hostedPageUrl(), invoice } as const;
}

/**
 * A monthly add-on on top of a plan: the first month is charged now and the
 * card is saved, then it renews monthly as its own subscription.
 */
export async function startAddonCheckout(o: { orgId: string; userId: string; email: string | null; addon: AddonId; embedded?: boolean }) {
  const db = supabaseAdmin();
  const { data: live } = await db.from("subscriptions").select("status").eq("org_id", o.orgId).in("status", ["active", "trialing"]).limit(1).maybeSingle();
  if (!live) return { error: "Add-ons go on top of a plan. Pick a plan first." } as const;
  if (live.status === "trialing") return { error: "Add-ons can be added once your free trial ends and your plan is active." } as const;
  const a = (await getPricing()).addons.find((x) => x.id === o.addon);
  if (!a) return { error: "Unknown add-on." } as const;
  const invoice = `VB${randomBytes(5).toString("hex").toUpperCase()}`;
  const { error } = await db.from("billing_checkouts").insert({ invoice, kind: "addon", addon: a.id, org_id: o.orgId, user_id: o.userId, amount: a.price, charge_amount: a.price });
  if (error) return { error: /addon/.test(error.message) ? "Add-ons aren’t switched on yet." : "Couldn’t start checkout." } as const;
  const token = await hostedPaymentToken({
    amount: a.price,
    invoice,
    description: `Visibloom add-on: ${a.amount} ${a.label}, ${a.price} USD a month`,
    email: o.email,
    returnUrl: `${siteUrl()}/billing/return/${invoice}`,
    cancelUrl: `${siteUrl()}/billing/cancel`,
    button: "Add to my plan",
    communicatorUrl: o.embedded ? `${siteUrl()}/anet/communicator.html` : undefined,
  });
  return { token, url: hostedPageUrl(), invoice } as const;
}

/**
 * Turn a paid hosted-page transaction into a recurring subscription. Idempotent:
 * called from the return page and from the webhook, whichever comes first.
 */
export async function completeCheckout(by: { invoice?: string; tx?: TxDetails }) {
  const db = supabaseAdmin();
  let tx: TxDetails | null = by.tx ?? null;
  const invoice = by.invoice ?? tx?.order?.invoiceNumber;
  if (!invoice?.startsWith("VB")) return { status: "ignored" as const };
  const { data: co } = await db.from("billing_checkouts").select("*").eq("invoice", invoice).maybeSingle();
  if (!co) return { status: "ignored" as const };
  if (co.status !== "pending") return { status: co.status as string };

  if (!tx) {
    const hit = (await recentTransactions()).find((t) => t.invoiceNumber === invoice);
    if (!hit) return { status: "waiting" as const };
    tx = await transactionDetails(hit.transId);
  }
  const ok = co.trial ? HELD_TX.has(tx.transactionStatus) : PAID_TX.has(tx.transactionStatus);
  if (tx.responseCode !== 1 || !ok) {
    if (["declined", "voided", "expired", "generalError", "failedReview"].includes(tx.transactionStatus)) {
      await db.from("billing_checkouts").update({ status: "failed", trans_id: tx.transId, error: tx.transactionStatus }).eq("id", co.id);
      return { status: "failed" as const };
    }
    return { status: "waiting" as const };
  }
  if (Math.abs((tx.authAmount ?? 0) - Number(co.amount)) > 0.009) {
    await db.from("billing_checkouts").update({ status: "failed", trans_id: tx.transId, error: `amount ${tx.authAmount}` }).eq("id", co.id);
    return { status: "failed" as const };
  }
  if (co.kind === "credits") {
    const { data: claimed } = await db.from("billing_checkouts").update({ status: "processing", trans_id: tx.transId }).eq("id", co.id).eq("status", "pending").select("id");
    if (!claimed?.length) return { status: "processing" as const };
    await grantCredits(co.org_id as string, co.credits as number, "pack", `pack:${invoice}`);
    await db.from("billing_checkouts").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", co.id);
    return { status: "completed" as const };
  }

  const profileId = tx.profile?.customerProfileId;
  const paymentProfileId = tx.profile?.customerPaymentProfileId;
  if (co.kind === "addon") return completeAddon(co, tx, profileId, paymentProfileId);
  if (!profileId || !paymentProfileId) {
    await db.from("billing_checkouts").update({ status: "failed", trans_id: tx.transId, error: "no saved card profile" }).eq("id", co.id);
    console.error(`checkout ${invoice}: paid but no customer profile was created`);
    return { status: "failed" as const };
  }

  // Claim it so the webhook and the return page never both create a subscription.
  const { data: claimed } = await db.from("billing_checkouts").update({ status: "processing", trans_id: tx.transId }).eq("id", co.id).eq("status", "pending").select("id");
  if (!claimed?.length) return { status: "processing" as const };

  const plan = co.plan as PaidPlan;
  const pricing = await getPricing();
  const planName = pricing.plans[plan]?.name ?? plan;
  const interval = co.billing_interval as Interval;
  const months = interval === "year" ? 12 : 1;
  const trial = Boolean(co.trial);
  const charge = Number(co.charge_amount ?? co.amount);
  // The promotion as it stood when checkout started (the price the customer saw).
  const started = Date.parse(String(co.created_at ?? "")) || Date.now();
  const offer = introOffer(pricing.promo, charge, interval, started);
  // A paid start already used one discounted month today.
  const intro = offer ? { amount: offer.amount, cycles: trial ? offer.cycles : offer.cycles - 1 } : undefined;
  // Trial: release the card check now; the subscription's first charge is the trial's end.
  if (trial) await voidTransaction(tx.transId).catch((e) => console.error(`checkout ${invoice}: could not release card check`, e));
  const firstCharge = trial ? addDays(new Date(), TRIAL_DAYS) : addMonths(new Date(), months);
  const grant = trial ? trialCredits(plan) : PLAN_CREDITS[plan] * months;
  // Switching plans: the old subscription stops billing; credits already granted stay.
  const { data: old } = await db.from("subscriptions").select("id, subscription_ref").eq("org_id", co.org_id).in("status", LIVE_STATUSES);
  try {
    const subscriptionId = await createSubscription({
      name: `Visibloom ${planName}`,
      months,
      startDate: firstCharge,
      amount: charge,
      invoice,
      description: `Visibloom ${planName} ${interval === "month" ? "monthly" : "yearly"}`,
      customerProfileId: profileId,
      customerPaymentProfileId: paymentProfileId,
      intro,
    });
    await db.from("subscriptions").insert({
      org_id: co.org_id,
      location_id: null,
      customer_ref: profileId,
      payment_profile_ref: paymentProfileId,
      subscription_ref: subscriptionId,
      plan,
      billing_interval: interval,
      amount: charge,
      status: trial ? "trialing" : "active",
      trial_ends_at: trial ? `${firstCharge}T00:00:00Z` : null,
      current_period_end: `${firstCharge}T00:00:00Z`,
    });
    for (const s of old ?? []) {
      if (s.subscription_ref) await cancelSubscription(s.subscription_ref as string).catch((e) => console.error("old plan cancel failed", e));
      await db.from("subscriptions").update({ status: "ended", updated_at: new Date().toISOString() }).eq("id", s.id);
    }
    await applyOrgPlans(co.org_id as string);
    await grantCredits(co.org_id as string, grant, trial ? "trial" : "plan", `plan:${invoice}`);
    await db.from("billing_checkouts").update({ status: "subscribed", subscription_ref: subscriptionId, completed_at: new Date().toISOString() }).eq("id", co.id);
    return { status: "subscribed" as const, trial };
  } catch (e) {
    console.error(`checkout ${invoice}: subscription create failed`, e);
    // Paid (or trial card checked): give the plan now and flag for follow-up.
    await applyOrgPlans(co.org_id as string).catch(() => {});
    await grantCredits(co.org_id as string, grant, trial ? "trial" : "plan", `plan:${invoice}`).catch(() => {});
    await db.from("billing_checkouts").update({ status: "needs_attention", error: String(e).slice(0, 500) }).eq("id", co.id);
    return { status: "subscribed" as const, trial };
  }
}

type CheckoutRow = Record<string, unknown> & { id: string; org_id: string; invoice: string; addon: AddonId; amount: number };

async function completeAddon(co: CheckoutRow, tx: TxDetails, profileId?: string, paymentProfileId?: string) {
  const db = supabaseAdmin();
  const { data: claimed } = await db.from("billing_checkouts").update({ status: "processing", trans_id: tx.transId }).eq("id", co.id).eq("status", "pending").select("id");
  if (!claimed?.length) return { status: "processing" as const };
  const price = Number(co.amount);
  const next = addMonths(new Date(), 1);
  let subscriptionId: string | null = null;
  let error: string | null = null;
  if (profileId && paymentProfileId) {
    try {
      subscriptionId = await createSubscription({
        name: "Visibloom add-on",
        months: 1,
        startDate: next,
        amount: price,
        invoice: co.invoice,
        description: `Visibloom add-on (${co.addon})`,
        customerProfileId: profileId,
        customerPaymentProfileId: paymentProfileId,
      });
    } catch (e) {
      error = String(e).slice(0, 500);
      console.error(`add-on ${co.invoice}: subscription create failed`, e);
    }
  } else error = "no saved card profile";
  // Paid: the add-on applies now either way; a missing renewal is flagged for follow-up.
  await db.from("plan_addons").insert({ org_id: co.org_id, addon: co.addon, quantity: 1, status: "active", price, invoice: co.invoice, current_period_end: next, subscription_ref: subscriptionId });
  await db.from("billing_checkouts").update({ status: error ? "needs_attention" : "completed", error, subscription_ref: subscriptionId, completed_at: new Date().toISOString() }).eq("id", co.id);
  return { status: "completed" as const };
}

/** Owner stops an add-on: no more charges, it stays until the paid month ends. */
export async function cancelAddon(orgId: string, id: string) {
  const db = supabaseAdmin();
  const { data: a } = await db.from("plan_addons").select("id, subscription_ref, status").eq("org_id", orgId).eq("id", id).maybeSingle();
  if (!a || a.status !== "active") return { error: "That add-on isn’t active." };
  if (a.subscription_ref) await cancelSubscription(a.subscription_ref as string);
  await db.from("plan_addons").update({ status: "canceling" }).eq("id", a.id);
  return { ok: true as const };
}

/** A recurring charge went through: push the paid-through date forward. */
export async function recordRenewal(tx: TxDetails) {
  const id = tx.subscription?.id;
  if (!id) return;
  const db = supabaseAdmin();
  const { data: sub } = await db.from("subscriptions").select("id, org_id, plan, billing_interval, status").eq("subscription_ref", String(id)).maybeSingle();
  if (!sub) {
    await db.from("plan_addons").update({ current_period_end: addMonths(new Date(), 1) }).eq("subscription_ref", String(id)).in("status", ["active", "canceling"]);
    return;
  }
  const months = sub.billing_interval === "year" ? 12 : 1;
  await grantCredits(sub.org_id as string, (PLAN_CREDITS[sub.plan as PaidPlan] ?? 0) * months, "renewal", `renew:${tx.transId}`);
  await db
    .from("subscriptions")
    .update({ current_period_end: `${addMonths(new Date(), sub.billing_interval === "year" ? 12 : 1)}T00:00:00Z`, status: sub.status === "suspended" || sub.status === "trialing" ? "active" : sub.status, updated_at: new Date().toISOString() })
    .eq("id", sub.id);
}

/** Authorize.net says the subscription stopped (suspended / terminated / cancelled / expired). */
export async function subscriptionEvent(subscriptionRef: string, event: string) {
  const db = supabaseAdmin();
  const { data: sub } = await db.from("subscriptions").select("id, org_id, location_id, status").eq("subscription_ref", subscriptionRef).maybeSingle();
  if (!sub) {
    if (/terminated|expired|suspended/.test(event)) await db.from("plan_addons").update({ status: "canceled" }).eq("subscription_ref", subscriptionRef).neq("status", "canceled");
    return;
  }
  const status = event.endsWith("suspended") ? "suspended" : event.endsWith("cancelled") && sub.status === "canceling" ? "canceling" : event.endsWith("cancelled") || event.endsWith("terminated") || event.endsWith("expired") ? "ended" : null;
  if (!status) return;
  await db.from("subscriptions").update({ status, updated_at: new Date().toISOString() }).eq("id", sub.id);
  if (status === "ended") await applyOrgPlans(sub.org_id as string);
}

/** Owner cancels: stop future charges, keep the plan until the paid period (or trial) ends. */
export async function cancelPlan(orgId: string) {
  const db = supabaseAdmin();
  const { data: sub } = await db.from("subscriptions").select("id, subscription_ref, status").eq("org_id", orgId).neq("provider", "comp").in("status", ["trialing", "active", "suspended"]).limit(1).maybeSingle();
  if (!sub) return { error: "No active plan to cancel." };
  await db.from("subscriptions").update({ status: "canceling", updated_at: new Date().toISOString() }).eq("id", sub.id);
  try {
    await cancelSubscription(sub.subscription_ref as string);
  } catch (e) {
    await db.from("subscriptions").update({ status: sub.status }).eq("id", sub.id);
    throw e;
  }
  // Add-ons only make sense with a plan: stop them too (they run out with their paid month).
  const { data: addons } = await db.from("plan_addons").select("id").eq("org_id", orgId).eq("status", "active");
  for (const a of addons ?? []) await cancelAddon(orgId, a.id as string).catch((e) => console.error("add-on cancel failed", e));
  return { ok: true };
}

/** Daily: plans whose paid period is over after cancelling (or that stayed suspended) drop to Free. */
export async function expirePlans() {
  const db = supabaseAdmin();
  const now = new Date().toISOString();
  const grace = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const { data: done } = await db
    .from("subscriptions")
    .select("id, org_id")
    .or(`and(status.eq.canceling,current_period_end.lt.${now}),and(status.eq.suspended,current_period_end.lt.${grace})`);
  for (const s of done ?? []) {
    await db.from("subscriptions").update({ status: "ended", updated_at: now }).eq("id", s.id);
    await applyOrgPlans(s.org_id as string);
  }
  const { data: addons } = await db.from("plan_addons").update({ status: "canceled" }).eq("status", "canceling").lt("current_period_end", now.slice(0, 10)).select("id");
  return { ended: done?.length ?? 0, addonsEnded: addons?.length ?? 0 };
}

/**
 * Daily: about two days before a trial turns into a paid plan, remind the
 * owners what will be charged and how to cancel. The daily cron's 24-hour
 * window means each trial gets one reminder.
 */
function priceLine(amount: number, interval: Interval, offer: ReturnType<typeof introOffer>, usd: (n: number) => string) {
  if (offer) return { amount: usd(offer.amount), per: `a month for your first ${offer.cycles} months (${offer.percent}% off), then ${usd(amount)} a month` };
  return { amount: usd(amount), per: interval === "year" ? "a year" : "a month" };
}

export async function remindTrials() {
  const { sendEmail } = await import("@/lib/email/postmark");
  const { trialEndingEmail } = await import("@/lib/email/templates");
  const db = supabaseAdmin();
  const from = new Date(Date.now() + 36 * 3_600_000).toISOString();
  const to = new Date(Date.now() + 60 * 3_600_000).toISOString();
  const { data: subs, error } = await db.from("subscriptions").select("org_id, plan, amount, billing_interval, trial_ends_at, created_at").eq("status", "trialing").gte("trial_ends_at", from).lt("trial_ends_at", to);
  if (error) return { reminded: 0 };
  const { plans: names, promo } = await getPricing();
  const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  let reminded = 0;
  for (const s of subs ?? []) {
    const { data: owners } = await db.from("org_members").select("user_id").eq("org_id", s.org_id).eq("role", "owner");
    const mail = trialEndingEmail({
      site: siteUrl(),
      plan: names[s.plan as PaidPlan]?.name ?? String(s.plan),
      ...priceLine(Number(s.amount ?? 0), s.billing_interval === "year" ? "year" : "month", introOffer(promo, Number(s.amount ?? 0), s.billing_interval === "year" ? "year" : "month", Date.parse(String(s.created_at ?? "")) || 0), usd),
      date: new Date(s.trial_ends_at as string).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }),
    });
    for (const o of owners ?? []) {
      const u = await db.auth.admin.getUserById(o.user_id as string);
      if (!u.data?.user?.email) continue;
      const r = await sendEmail({ to: u.data.user.email, ...mail, tag: "trial-ending" });
      if (r.ok) reminded++;
    }
  }
  return { reminded };
}
