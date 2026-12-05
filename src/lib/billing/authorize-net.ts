import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Authorize.net JSON API. The JSON is converted to XML on their side, so the
// ORDER of keys must follow their schema (taken from the official SDK contracts).

const prod = () => process.env.AUTHORIZE_NET_ENV === "production";
const endpoint = () => (prod() ? "https://api2.authorize.net/xml/v1/request.api" : "https://apitest.authorize.net/xml/v1/request.api");
export const hostedPageUrl = () => (prod() ? "https://accept.authorize.net/payment/payment" : "https://test.authorize.net/payment/payment");

export const isBillingConfigured = () => Boolean(process.env.AUTHORIZE_NET_API_LOGIN_ID && process.env.AUTHORIZE_NET_TRANSACTION_KEY);

type Messages = { resultCode: "Ok" | "Error"; message: { code: string; text: string }[] };
export class AnetError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

async function call<T>(name: string, body: Record<string, unknown>): Promise<T & { messages: Messages }> {
  const res = await fetch(endpoint(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      [name]: { merchantAuthentication: { name: process.env.AUTHORIZE_NET_API_LOGIN_ID, transactionKey: process.env.AUTHORIZE_NET_TRANSACTION_KEY }, ...body },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  // Responses start with a byte-order mark, which JSON.parse rejects.
  const text = (await res.text()).replace(/^﻿/, "");
  const data = JSON.parse(text) as T & { messages: Messages };
  if (data.messages?.resultCode !== "Ok") {
    const m = data.messages?.message?.[0];
    throw new AnetError(m?.code ?? "unknown", m?.text ?? `Authorize.net ${name} failed`);
  }
  return data;
}

const money = (n: number) => n.toFixed(2);
/** Plain text only: Authorize.net's hosted page breaks on quotes and other special characters. */
const plain = (t: string, max: number) => t.normalize("NFKD").replace(/[^A-Za-z0-9 .,()\-]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

/** Token for the Accept Hosted payment page. Charges the first period and saves the card as a profile. */
export async function hostedPaymentToken(o: { amount: number; invoice: string; description: string; email: string | null; returnUrl: string; cancelUrl: string; saveCard?: boolean; button?: string; communicatorUrl?: string; authOnly?: boolean }) {
  const settings = [
    { settingName: "hostedPaymentReturnOptions", settingValue: JSON.stringify({ showReceipt: false, url: o.returnUrl, urlText: "Continue", cancelUrl: o.cancelUrl, cancelUrlText: "Cancel" }) },
    { settingName: "hostedPaymentButtonOptions", settingValue: JSON.stringify({ text: o.button ?? "Subscribe" }) },
    { settingName: "hostedPaymentStyleOptions", settingValue: JSON.stringify({ bgColor: "#D4500F" }) },
    // Embedded (iframe) mode: the form reports back through our communicator page.
    ...(o.communicatorUrl ? [{ settingName: "hostedPaymentIFrameCommunicatorUrl", settingValue: JSON.stringify({ url: o.communicatorUrl }) }] : []),
    { settingName: "hostedPaymentOrderOptions", settingValue: JSON.stringify({ show: true, merchantName: "Visibloom" }) },
    { settingName: "hostedPaymentPaymentOptions", settingValue: JSON.stringify({ cardCodeRequired: true, showCreditCard: true, showBankAccount: false }) },
    { settingName: "hostedPaymentBillingAddressOptions", settingValue: JSON.stringify({ show: true, required: false }) },
    { settingName: "hostedPaymentCustomerOptions", settingValue: JSON.stringify(o.saveCard === false ? { showEmail: true, requiredEmail: true } : { showEmail: true, requiredEmail: true, addPaymentProfile: true }) },
  ];
  const r = await call<{ token: string }>("getHostedPaymentPageRequest", {
    transactionRequest: {
      // Trials only verify the card (a hold we release); everything else is charged.
      transactionType: o.authOnly ? "authOnlyTransaction" : "authCaptureTransaction",
      amount: money(o.amount),
      ...(o.saveCard === false ? {} : { profile: { createProfile: true } }),
      order: { invoiceNumber: o.invoice, description: plain(o.description, 255) },
      ...(o.email ? { customer: { email: o.email } } : {}),
    },
    hostedPaymentSettings: { setting: settings },
  });
  return r.token;
}

export type TxDetails = {
  transId: string;
  transactionStatus: string;
  responseCode: number;
  order?: { invoiceNumber?: string };
  authAmount?: number;
  profile?: { customerProfileId?: string; customerPaymentProfileId?: string };
  customer?: { email?: string };
  subscription?: { id?: string | number; payNum?: number };
};
export async function transactionDetails(transId: string) {
  return (await call<{ transaction: TxDetails }>("getTransactionDetailsRequest", { transId })).transaction;
}

/** Recent unsettled transactions (newest first) — used to confirm a payment right after the hosted page. */
export async function recentTransactions() {
  const r = await call<{ transactions?: { transId: string; invoiceNumber?: string; transactionStatus: string }[] }>("getUnsettledTransactionListRequest", {
    sorting: { orderBy: "submitTimeUTC", orderDescending: true },
    paging: { limit: "50", offset: "1" },
  });
  return r.transactions ?? [];
}

/** Recurring billing from the saved card, starting one period after today's payment. */
export async function createSubscription(o: { name: string; months: 1 | 12; startDate: string; amount: number; invoice: string; description: string; customerProfileId: string; customerPaymentProfileId: string; intro?: { amount: number; cycles: number } }) {
  // An intro price (a promotion) uses Authorize.net's "trial" fields: the first
  // `cycles` charges are `amount`, then the normal amount.
  const intro = o.intro && o.intro.cycles > 0 ? o.intro : null;
  const r = await call<{ subscriptionId: string }>("ARBCreateSubscriptionRequest", {
    subscription: {
      name: plain(o.name, 50),
      paymentSchedule: { interval: { length: String(o.months), unit: "months" }, startDate: o.startDate, totalOccurrences: "9999", ...(intro ? { trialOccurrences: String(intro.cycles) } : {}) },
      amount: money(o.amount),
      ...(intro ? { trialAmount: money(intro.amount) } : {}),
      order: { invoiceNumber: o.invoice, description: plain(o.description, 255) },
      profile: { customerProfileId: o.customerProfileId, customerPaymentProfileId: o.customerPaymentProfileId },
    },
  });
  return r.subscriptionId;
}

/** Release a card hold (an authorization that was never captured). */
export async function voidTransaction(transId: string) {
  await call("createTransactionRequest", { transactionRequest: { transactionType: "voidTransaction", refTransId: transId } });
}

export async function cancelSubscription(subscriptionId: string) {
  await call("ARBCancelSubscriptionRequest", { subscriptionId });
}

/** Webhook check: X-ANET-Signature is "sha512=" + HMAC-SHA512(body, signature key). */
export function verifyWebhook(rawBody: string, header: string | null) {
  const key = process.env.AUTHORIZE_NET_SIGNATURE_KEY;
  if (!key || !header) return false;
  const got = header.replace(/^sha512=/i, "").toUpperCase();
  const want = createHmac("sha512", key).update(rawBody).digest("hex").toUpperCase();
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
