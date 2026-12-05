import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSubscription, hostedPaymentToken, transactionDetails, verifyWebhook } from "@/lib/billing/authorize-net";
import { PLANS, chargeFor, perMonthYearly } from "@/lib/billing/plans";

const ok = (extra: object) => new Response("﻿" + JSON.stringify({ ...extra, messages: { resultCode: "Ok", message: [{ code: "I00001", text: "Successful." }] } }));

describe("authorize.net client", () => {
  let bodies: unknown[] = [];
  beforeEach(() => {
    bodies = [];
    process.env.AUTHORIZE_NET_API_LOGIN_ID = "login";
    process.env.AUTHORIZE_NET_TRANSACTION_KEY = "key";
    process.env.AUTHORIZE_NET_SIGNATURE_KEY = "ABC123";
  });
  afterEach(() => vi.unstubAllGlobals());

  it("builds the hosted page request in schema order and strips the BOM", async () => {
    vi.stubGlobal("fetch", async (_u: string, init: RequestInit) => (bodies.push(JSON.parse(String(init.body))), ok({ token: "tok" })));
    const t = await hostedPaymentToken({ amount: 149, invoice: "VB1", description: "d", email: "a@b.co", returnUrl: "https://x/r", cancelUrl: "https://x/c" });
    expect(t).toBe("tok");
    const req = (bodies[0] as Record<string, Record<string, unknown>>).getHostedPaymentPageRequest;
    expect(Object.keys(req)).toEqual(["merchantAuthentication", "transactionRequest", "hostedPaymentSettings"]);
    const tr = req.transactionRequest as Record<string, unknown>;
    expect(Object.keys(tr)).toEqual(["transactionType", "amount", "profile", "order", "customer"]);
    expect(tr.amount).toBe("149.00");
  });

  it("creates a subscription from a saved profile", async () => {
    vi.stubGlobal("fetch", async (_u: string, init: RequestInit) => (bodies.push(JSON.parse(String(init.body))), ok({ subscriptionId: "999" })));
    const id = await createSubscription({ name: "n", months: 12, startDate: "2027-12-03", amount: 1488, invoice: "VB1", description: "d", customerProfileId: "1", customerPaymentProfileId: "2" });
    expect(id).toBe("999");
    const sub = (bodies[0] as { ARBCreateSubscriptionRequest: { subscription: Record<string, unknown> } }).ARBCreateSubscriptionRequest.subscription;
    expect(Object.keys(sub)).toEqual(["name", "paymentSchedule", "amount", "order", "profile"]);
  });

  it("throws on error results", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ messages: { resultCode: "Error", message: [{ code: "E00007", text: "User authentication failed" }] } })));
    await expect(transactionDetails("1")).rejects.toThrow("User authentication failed");
  });

  it("verifies webhook signatures", () => {
    const body = '{"eventType":"x"}';
    const sig = "sha512=" + createHmac("sha512", "ABC123").update(body).digest("hex").toUpperCase();
    expect(verifyWebhook(body, sig)).toBe(true);
    expect(verifyWebhook(body + " ", sig)).toBe(false);
    expect(verifyWebhook(body, null)).toBe(false);
  });

  it("prices per period", () => {
    expect(chargeFor(PLANS.starter, "month")).toBe(49);
    expect(chargeFor(PLANS.pro, "month")).toBe(99);
    expect(chargeFor(PLANS.pro, "year")).toBe(990);
    expect(chargeFor(PLANS.growth, "month")).toBe(249);
    expect(chargeFor(PLANS.growth, "year")).toBe(2490);
    expect(perMonthYearly(PLANS.starter)).toBe(40.83);
  });
});
