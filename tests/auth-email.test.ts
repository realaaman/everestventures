import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { verifyHook } from "@/lib/email/auth-hook";
import { authEmail } from "@/lib/email/templates";

const secret = `v1,whsec_${Buffer.from("a-test-key-32-bytes-long-enough!!").toString("base64")}`;
const sign = (body: string, id: string, ts: number) =>
  `v1,${createHmac("sha256", Buffer.from(secret.slice(9), "base64")).update(`${id}.${ts}.${body}`).digest("base64")}`;

describe("auth email hook", () => {
  const now = 1_800_000_000_000;
  const ts = now / 1000;
  const body = '{"user":{"email":"a@b.co"}}';
  const h = (sig: string, t = ts) => new Headers({ "webhook-id": "msg_1", "webhook-timestamp": String(t), "webhook-signature": sig });
  it("accepts Supabase's signature", () => {
    expect(verifyHook(body, h(sign(body, "msg_1", ts)), secret, now)).toBe(true);
    expect(verifyHook(body, h(`v1,bad v1,${sign(body, "msg_1", ts).slice(3)}`), secret, now)).toBe(true);
  });
  it("rejects tampering, old messages and a missing secret", () => {
    expect(verifyHook(body + " ", h(sign(body, "msg_1", ts)), secret, now)).toBe(false);
    expect(verifyHook(body, h(sign(body, "msg_1", ts - 3600), ts - 3600), secret, now)).toBe(false);
    expect(verifyHook(body, h(sign(body, "msg_1", ts)), undefined, now)).toBe(false);
  });
  it("renders a branded sign-in email", () => {
    const m = authEmail({ site: "https://www.visibloom.ai", action: "magiclink", url: "https://www.visibloom.ai/auth/confirm?token_hash=x&type=email&next=%2Fdashboard" });
    expect(m.subject).toBe("Your Visibloom sign-in link");
    expect(m.html).toContain("/brand/visibloom-logo.png");
    expect(m.html).toContain("Sign in to Visibloom");
    expect(m.text).toContain("/auth/confirm?token_hash=x");
  });
});
