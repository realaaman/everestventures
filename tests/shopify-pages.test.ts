import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { cleanContent, isSlug, makeSlug, type ProductSnap } from "../src/lib/shopify-app/page-content";
import { renderLive, renderPreview } from "../src/lib/shopify-app/page-render";
import { hasScopes, verifyProxySignature } from "../src/lib/shopify-app/security";
import { auditSeo } from "../src/lib/shopify-app/seo-audit";

const secret = "hush";

function signed(params: [string, string][], key = secret) {
  const grouped = new Map<string, string[]>();
  for (const [k, v] of params) grouped.set(k, [...(grouped.get(k) ?? []), v]);
  const msg = [...grouped].map(([k, vs]) => `${k}=${vs.join(",")}`).sort().join("");
  const q = new URLSearchParams(params);
  q.set("signature", createHmac("sha256", key).update(msg).digest("hex"));
  return q;
}

describe("app proxy signature", () => {
  const now = 1_800_000_000_000;
  const base: [string, string][] = [
    ["extra", "1"],
    ["extra", "2"],
    ["shop", "demo.myshopify.com"],
    ["path_prefix", "/apps/visibloom"],
    ["timestamp", String(now / 1000)],
  ];
  it("accepts Shopify's signature, with repeated keys joined by commas", () => {
    expect(verifyProxySignature(signed(base), secret, now)).toBe(true);
  });
  it("rejects a changed shop", () => {
    const q = signed(base);
    q.set("shop", "evil.myshopify.com");
    expect(verifyProxySignature(q, secret, now)).toBe(false);
  });
  it("rejects a wrong key, a missing signature and an old timestamp", () => {
    expect(verifyProxySignature(signed(base, "other"), secret, now)).toBe(false);
    const q = signed(base);
    q.delete("signature");
    expect(verifyProxySignature(q, secret, now)).toBe(false);
    expect(verifyProxySignature(signed(base), secret, now + 2 * 3600 * 1000)).toBe(false);
  });
});

describe("scopes", () => {
  it("treats a write scope as covering its read scope", () => {
    expect(hasScopes("write_products", "read_products,write_products")).toBe(true);
    expect(hasScopes("read_products", "read_products,write_products")).toBe(false);
    expect(hasScopes("", "read_products")).toBe(false);
    expect(hasScopes("anything", "")).toBe(true);
  });
});

const product: ProductSnap = {
  id: "gid://shopify/Product/1",
  handle: "cozy-mug",
  title: "Cozy Mug",
  vendor: "Acme",
  productType: "Mug",
  description: "A ceramic mug.",
  images: [{ url: "https://cdn.shopify.com/a.jpg", alt: "" }],
  variants: [{ id: "11", title: "Default", price: "12.00", available: true }],
  currency: "USD",
  onlineStoreUrl: null,
};

describe("landing page rendering", () => {
  const content = cleanContent({
    headline: "Hot {{ shop.secret }} <script>alert(1)</script>",
    subheadline: "{% render 'x' %}",
    highlights: [{ icon: "nope", title: "Warm", body: "Keeps heat" }],
    faq: [{ q: "Dishwasher safe?", a: "Yes" }],
  });

  it("never lets copy run Liquid or HTML", () => {
    const live = renderLive({ content, product, accent: "#F2641E" });
    expect(live).not.toContain("{{ shop.secret }}");
    expect(live).not.toContain("{% render");
    expect(live).not.toContain("<script>alert(1)");
    expect(live).toContain("&#123;&#123; shop.secret &#125;&#125;");
  });

  it("reads price and stock from the store in live mode, and from the snapshot in preview", () => {
    const live = renderLive({ content, product, accent: "#F2641E" });
    expect(live).toContain("all_products['cozy-mug']");
    expect(live).toContain('action="/cart/add"');
    expect(live).toContain('"@type":"FAQPage"');
    const preview = renderPreview({ content, product, accent: "#F2641E" });
    expect(preview).toContain("$12.00");
    expect(preview).not.toContain("all_products");
  });

  it("falls back to a safe icon and clamps copy", () => {
    expect(content.highlights[0].icon).toBe("spark");
    expect(cleanContent({ headline: "x".repeat(500) }).headline.length).toBe(90);
    expect(cleanContent({}).headline).toBe("Untitled page");
  });
});

describe("slugs", () => {
  it("makes safe slugs", () => {
    const s = makeSlug("Cozy Mug!!", "a1b2c3");
    expect(s).toBe("cozy-mug-a1b2c3");
    expect(isSlug(s)).toBe(true);
    expect(isSlug("../etc")).toBe(false);
  });
});

describe("SEO audit", () => {
  it("scores a bare product low and a complete one at 100", () => {
    const bare = auditSeo({ title: "Mug", seoTitle: null, seoDescription: null, descriptionText: "A mug.", images: [{ alt: null }] });
    expect(bare.score).toBeLessThan(30);
    expect(bare.issues.map((i) => i.id)).toContain("seo-desc-missing");
    const good = auditSeo({
      title: "Mug",
      seoTitle: "Cozy ceramic mug that keeps coffee hot",
      seoDescription: "A 350 ml stoneware mug with a double wall that keeps drinks hot for longer. Dishwasher safe and made for everyday use.",
      descriptionText: "word ".repeat(80),
      images: [{ alt: "Mug on a table" }],
    });
    expect(good.score).toBe(100);
  });
});
