import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isShopDomain, verifyOAuthParams, verifySessionToken, verifyWebhookHmac } from "../src/lib/shopify-app/security";

const secret = "test-secret";
const apiKey = "test-key";

function oauthParams(extra: Record<string, string> = {}) {
  const base: Record<string, string> = { shop: "demo.myshopify.com", code: "abc&def", state: "n1", timestamp: "1700000000", ...extra };
  const message = Object.keys(base)
    .sort()
    .map((k) => `${k}=${base[k].replace(/%/g, "%25").replace(/&/g, "%26")}`)
    .join("&");
  const hmac = createHmac("sha256", secret).update(message).digest("hex");
  return new URLSearchParams({ ...base, hmac });
}

function jwt(payload: Record<string, unknown>, alg = "HS256", key = secret) {
  const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const h = enc({ alg, typ: "JWT" });
  const p = enc(payload);
  const s = createHmac("sha256", key).update(`${h}.${p}`).digest("base64url");
  return `${h}.${p}.${s}`;
}

const now = 1_700_000_000;
const good = { aud: apiKey, exp: now + 60, nbf: now - 10, sub: "42", dest: "https://demo.myshopify.com" };

describe("Shopify install and callback checks", () => {
  it("accepts a correctly signed OAuth request", () => {
    expect(verifyOAuthParams(oauthParams(), secret)).toBe(true);
  });
  it("rejects a changed parameter, a wrong secret and a missing hmac", () => {
    const p = oauthParams();
    p.set("code", "other");
    expect(verifyOAuthParams(p, secret)).toBe(false);
    expect(verifyOAuthParams(oauthParams(), "wrong")).toBe(false);
    expect(verifyOAuthParams(new URLSearchParams("shop=demo.myshopify.com"), secret)).toBe(false);
  });
});

describe("webhook signature", () => {
  const body = '{"id":1}';
  const header = createHmac("sha256", secret).update(body, "utf8").digest("base64");
  it("accepts the signed body and rejects a changed one", () => {
    expect(verifyWebhookHmac(body, header, secret)).toBe(true);
    expect(verifyWebhookHmac('{"id":2}', header, secret)).toBe(false);
    expect(verifyWebhookHmac(body, null, secret)).toBe(false);
  });
});

describe("session token", () => {
  it("returns the store for a valid token", () => {
    expect(verifySessionToken(jwt(good), apiKey, secret, now)).toEqual({ shop: "demo.myshopify.com", userId: "42" });
  });
  it("rejects another app's token, an expired token, a bad signature and a non-Shopify host", () => {
    expect(() => verifySessionToken(jwt({ ...good, aud: "other" }), apiKey, secret, now)).toThrow();
    expect(() => verifySessionToken(jwt({ ...good, exp: now - 1 }), apiKey, secret, now)).toThrow();
    expect(() => verifySessionToken(jwt(good, "HS256", "wrong"), apiKey, secret, now)).toThrow();
    expect(() => verifySessionToken(jwt({ ...good, dest: "https://evil.example.com" }), apiKey, secret, now)).toThrow();
  });
  it("rejects a token with no API key configured", () => {
    expect(() => verifySessionToken(jwt(good), "", "", now)).toThrow();
  });
  it("rejects a token with an unexpected algorithm", () => {
    expect(() => verifySessionToken(jwt(good, "none"), apiKey, secret, now)).toThrow();
  });
});

describe("shop domains", () => {
  it("accepts only myshopify.com stores", () => {
    expect(isShopDomain("demo.myshopify.com")).toBe(true);
    expect(isShopDomain("demo.example.com")).toBe(false);
    expect(isShopDomain("-bad.myshopify.com")).toBe(false);
    expect(isShopDomain(null)).toBe(false);
  });
});
