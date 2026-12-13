import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { cleanContent, fieldMax, getField, handleFromInput, isFieldPath, isSlug, makeSlug, setField, TEMPLATES, type ProductSnap } from "../src/lib/shopify-app/page-content";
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

describe("page templates", () => {
  const multi: ProductSnap = {
    ...product,
    images: [product.images[0], { url: "https://cdn.shopify.com/b.jpg", alt: "Side" }, { url: "https://cdn.shopify.com/c.jpg", alt: "" }],
    variants: [
      { id: "11", title: "Small", price: "12.00", available: true },
      { id: "12", title: "Large {{x}}", price: "15.00", available: false },
    ],
  };
  const content = cleanContent({
    headline: "5 reasons {{ shop.secret }}",
    subheadline: "Sub",
    story: { title: "Why", body: "Because." },
    highlights: [1, 2, 3, 4, 5].map((n) => ({ icon: "star", title: `Reason ${n}`, body: `Body ${n} {% x %}` })),
    specs: [{ label: "Size", value: "350 ml" }],
    faq: [{ q: "Q?", a: "A." }],
    closing: { title: "Get yours", body: "Now." },
  });

  for (const template of TEMPLATES) {
    it(`${template}: escapes copy, keeps live prices, and only marks text editable in the editor preview`, () => {
      const live = renderLive({ content, product: multi, accent: "#123456", template });
      expect(live).not.toMatch(/\{\{ shop\.secret|\{% x %\}|Large \{\{x\}\}/);
      expect(live).toContain("all_products['cozy-mug']");
      expect(live).toContain('action="/cart/add"');
      expect(live).not.toContain("data-vb=");
      for (let n = 1; n <= 5; n++) expect(live).toContain(`Reason ${n}`);

      const preview = renderPreview({ content, product: multi, accent: "#123456", template, editable: true });
      expect(preview).toContain('data-vb="headline"');
      expect(preview).toContain('data-vb="highlights.4.title"');
      expect(preview).toContain("vb-pick");
      expect(preview).toContain("$12.00");

      const plain = renderPreview({ content, product: multi, accent: "#123456", template });
      expect(plain).not.toContain("data-vb=");
      expect(plain).not.toContain("vb-pick");
    });
  }

  it("product page shows options as buttons with their prices", () => {
    const live = renderLive({ content, product: multi, accent: "#123456", template: "product" });
    expect(live).toContain('type="radio" name="id"');
    expect(live).toContain('data-price="{{ v.price | money | strip_html | escape }}"');
    expect(renderPreview({ content, product: multi, accent: "#123456", template: "product" })).toContain('data-price="$15.00"');
  });

  it("advertorial gives an honest reading time and no invented author", () => {
    const html = renderPreview({ content, product: multi, accent: "#123456", template: "advertorial" });
    expect(html).toContain("By the Acme team · 1 min read");
  });
});

describe("page fields", () => {
  const c = cleanContent({ headline: "H", highlights: [{ title: "A", body: "a" }], faq: [{ q: "Q", a: "A" }] });

  it("accepts only real text slots", () => {
    expect(isFieldPath("headline")).toBe(true);
    expect(isFieldPath("highlights.5.body")).toBe(true);
    expect(isFieldPath("highlights.6.body")).toBe(false);
    expect(isFieldPath("__proto__.x")).toBe(false);
    expect(isFieldPath("faq.0.icon")).toBe(false);
  });

  it("reads, writes and clamps one slot", () => {
    expect(getField(c, "highlights.0.title")).toBe("A");
    const next = setField(c, "headline", "x".repeat(500));
    expect(next.headline.length).toBe(fieldMax("headline"));
    expect(setField(c, "faq.0.a", "New").faq[0].a).toBe("New");
    expect(c.faq[0].a).toBe("A");
    expect(fieldMax("highlights.3.body")).toBe(220);
  });

  it("finds the product handle in a store link", () => {
    expect(handleFromInput("https://shop.example.com/products/blue-bottle?variant=1")).toBe("blue-bottle");
    expect(handleFromInput("https://x.myshopify.com/collections/all/products/Mug-2")).toBe("mug-2");
    expect(handleFromInput("cozy-mug")).toBe("cozy-mug");
    expect(handleFromInput("https://amazon.com/dp/B000")).toBeNull();
    expect(handleFromInput(42)).toBeNull();
  });
});
