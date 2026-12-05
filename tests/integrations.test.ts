import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
process.env.INTEGRATIONS_SECRET = "test-secret-for-integrations";

describe("site integrations", () => {
  it("encrypts and decrypts website logins", async () => {
    const { open, seal } = await import("@/lib/integrations/crypto");
    const sealed = seal({ username: "owner", password: "abcd efgh" });
    expect(sealed).not.toContain("abcd");
    expect(open(sealed)).toEqual({ username: "owner", password: "abcd efgh" });
    const parts = sealed.split(":");
    parts[3] = Buffer.from("tampered").toString("base64");
    expect(() => open(parts.join(":"))).toThrow();
  });

  it("only accepts myshopify.com store addresses", async () => {
    const { shopDomain } = await import("@/lib/integrations/shopify");
    expect(shopDomain("https://My-Store.myshopify.com/admin")).toBe("my-store.myshopify.com");
    expect(shopDomain("my-store")).toBe("my-store.myshopify.com");
    expect(() => shopDomain("evil.com")).toThrow();
    expect(() => shopDomain("a.b.myshopify.com.evil.com")).toThrow();
  });

  it("builds an article body with escaped text and FAQ markup", async () => {
    const { bodyHtml, toHtml } = await import("@/lib/sites/page-html");
    const page = { slug: "s", title: "T <x>", answer: "A & B", sections: [{ heading: "H", body: "p1\n\np2" }], faqs: [{ q: "Q?", a: "</script>" }], prompt: "q", createdAt: "" };
    const body = bodyHtml(page);
    expect(body).toContain("A &amp; B");
    expect(body).toContain("<p>p1</p>\n<p>p2</p>");
    expect(body).not.toContain("<h1>");
    expect(body).toContain('"@type":"FAQPage"');
    expect(body).not.toMatch(/<\/script>"/);
    expect(toHtml(page)).toContain("<h1>T &lt;x&gt;</h1>");
  });
});
