import { applyOrgPlans } from "./org-plan";
import "server-only";
import { randomBytes } from "node:crypto";
import { siteUrl } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cancelSubscription, createSubscription, hostedPageUrl, hostedPaymentToken, recentTransactions, transactionDetails, type TxDetails } from "./authorize-net";
import { grantCredits } from "./credits";
import { CREDIT_PACKS, PLAN_CREDITS, PLANS, chargeFor, type Interval, type PackId, type PaidPlan } from "./plans";

const LIVE = ["active", "canceling", "suspended"]; // statuses that still hold a paid plan (suspended = card retrying)
const PAID_TX = new Set(["capturedPendingSettlement", "settledSuccessfully"]);

const addMonths = (d: Date, n: number) => {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), 28)));
  return x.toISOString().slice(0, 10);
};

/** Open a hosted payment page for one location's plan. */
export async function startCheckout(o: { orgId: string; locationId: string; locationName: string; userId: string; email: string | null; plan: PaidPlan; interval: Interval; embedded?: boolean }) {
  const db = supabaseAdmin();
  const { data: live } = await db.from("subscriptions").select("id").eq("location_id", o.locationId).in("status", LIVE).limit(1).maybeSingle();
  if (live) return { error: "This business already has a paid plan. Cancel it first to switch plans." } as const;
  const { data: loc } = await db.from("locations").select("plan").eq("id", o.locationId).maybeSingle();
  if (loc?.plan && loc.plan !== "free" && !(loc.plan === "pro" && o.plan === "growth")) {
    return { error: `This business is already covered by your ${loc.plan === "growth" ? "Growth" : "Pro"} plan.` } as const;
  }
  const invoice = `VB${randomBytes(5).toString("hex").toUpperCase()}`; // 12 chars: fits on one line of the payment page
  const amount = chargeFor(o.plan, o.interval);
  await db.from("billing_checkouts").insert({ invoice, org_id: o.orgId, location_id: o.locationId, user_id: o.userId, plan: o.plan, billing_interval: o.interval, amount });
  const back = `${siteUrl()}/billing/cancel`;
  const token = await hostedPaymentToken({
    amount,
    invoice,
    description: `Visibloom ${PLANS[o.plan].name} ${o.interval === "month" ? "monthly" : "yearly"} - ${o.locationName}`,
    email: o.email,
    returnUrl: `${siteUrl()}/billing/return/${invoice}`,
    cancelUrl: back,
    communicatorUrl: o.embedded ? `${siteUrl()}/anet/communicator.html` : undefined,
  });
  return { token, url: hostedPageUrl(), invoice } as const;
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
  if (tx.responseCode !== 1 || !PAID_TX.has(tx.transactionStatus)) {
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
  if (!profileId || !paymentProfileId) {
    await db.from("billing_checkouts").update({ status: "failed", trans_id: tx.transId, error: "no saved card profile" }).eq("id", co.id);
    console.error(`checkout ${invoice}: paid but no customer profile was created`);
    return { status: "failed" as const };
  }

  // Claim it so the webhook and the return page never both create a subscription.
  const { data: claimed } = await db.from("billing_checkouts").update({ status: "processing", trans_id: tx.transId }).eq("id", co.id).eq("status", "pending").select("id");
  if (!claimed?.length) return { status: "processing" as const };

  const plan = co.plan as PaidPlan;
  const interval = co.billing_interval as Interval;
  const months = interval === "year" ? 12 : 1;
  const next = addMonths(new Date(), months);
  try {
    const { data: loc } = await db.from("locations").select("name").eq("id", co.location_id).maybeSingle();
    const subscriptionId = await createSubscription({
      name: `Visibloom ${PLANS[plan].name} - ${loc?.name ?? "Business"}`,
      months,
      startDate: next,
      amount: Number(co.amount),
      invoice,
      description: `Visibloom ${PLANS[plan].name} ${interval === "month" ? "monthly" : "yearly"}`,
      customerProfileId: profileId,
      customerPaymentProfileId: paymentProfileId,
    });
    await db.from("subscriptions").insert({
      org_id: co.org_id,
      location_id: co.location_id,
      customer_ref: profileId,
      payment_profile_ref: paymentProfileId,
      subscription_ref: subscriptionId,
      plan,
      billing_interval: interval,
      amount: co.amount,
      status: "active",
      current_period_end: `${next}T00:00:00Z`,
    });
    await applyOrgPlans(co.org_id as string);
    await grantCredits(co.org_id as string, PLAN_CREDITS[plan] * months, "plan", `plan:${invoice}`);
    await db.from("billing_checkouts").update({ status: "subscribed", subscription_ref: subscriptionId, completed_at: new Date().toISOString() }).eq("id", co.id);
    return { status: "subscribed" as const };
  } catch (e) {
    console.error(`checkout ${invoice}: subscription create failed`, e);
    // The first period is paid: give the plan now and flag for follow-up.
    await applyOrgPlans(co.org_id as string).catch(() => {});
    await grantCredits(co.org_id as string, PLAN_CREDITS[plan] * months, "plan", `plan:${invoice}`).catch(() => {});
    await db.from("billing_checkouts").update({ status: "needs_attention", error: String(e).slice(0, 500) }).eq("id", co.id);
    return { status: "subscribed" as const };
  }
}

/** A recurring charge went through: push the paid-through date forward. */
export async function recordRenewal(tx: TxDetails) {
  const id = tx.subscription?.id;
  if (!id) return;
  const db = supabaseAdmin();
  const { data: sub } = await db.from("subscriptions").select("id, org_id, plan, billing_interval, status").eq("subscription_ref", String(id)).maybeSingle();
  if (!sub) return;
  const months = sub.billing_interval === "year" ? 12 : 1;
  await grantCredits(sub.org_id as string, (PLAN_CREDITS[sub.plan as PaidPlan] ?? 0) * months, "renewal", `renew:${tx.transId}`);
  await db
    .from("subscriptions")
    .update({ current_period_end: `${addMonths(new Date(), sub.billing_interval === "year" ? 12 : 1)}T00:00:00Z`, status: sub.status === "suspended" ? "active" : sub.status, updated_at: new Date().toISOString() })
    .eq("id", sub.id);
}

/** Authorize.net says the subscription stopped (suspended / terminated / cancelled / expired). */
export async function subscriptionEvent(subscriptionRef: string, event: string) {
  const db = supabaseAdmin();
  const { data: sub } = await db.from("subscriptions").select("id, org_id, location_id, status").eq("subscription_ref", subscriptionRef).maybeSingle();
  if (!sub) return;
  const status = event.endsWith("suspended") ? "suspended" : event.endsWith("cancelled") && sub.status === "canceling" ? "canceling" : event.endsWith("cancelled") || event.endsWith("terminated") || event.endsWith("expired") ? "ended" : null;
  if (!status) return;
  await db.from("subscriptions").update({ status, updated_at: new Date().toISOString() }).eq("id", sub.id);
  if (status === "ended") await applyOrgPlans(sub.org_id as string);
}

/** Owner cancels: stop future charges, keep the plan until the paid period ends. */
export async function cancelPlan(locationId: string) {
  const db = supabaseAdmin();
  const { data: sub } = await db.from("subscriptions").select("id, subscription_ref").eq("location_id", locationId).in("status", ["active", "suspended"]).limit(1).maybeSingle();
  if (!sub) return { error: "No active plan to cancel." };
  await db.from("subscriptions").update({ status: "canceling", updated_at: new Date().toISOString() }).eq("id", sub.id);
  try {
    await cancelSubscription(sub.subscription_ref as string);
  } catch (e) {
    await db.from("subscriptions").update({ status: "active" }).eq("id", sub.id);
    throw e;
  }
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
  return { ended: done?.length ?? 0 };
}
