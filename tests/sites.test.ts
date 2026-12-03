import { describe, expect, it } from "vitest";
import { siteKeyForHost } from "@/lib/sites/hosts";
import { isApex, normalizeDomain } from "@/lib/sites/domains";
import { excerpt, pickReviews, slugify, validSlug } from "@/lib/sites/generate";
import { llmsTxt, openingSpec, schemaType } from "@/lib/sites/view";
import { buildPrompts } from "@/lib/scan/prompts";
import type { Business } from "@/lib/scan/types";
import type { SiteRow } from "@/lib/sites/types";

const env = { sitesRoot: "visibloom.site", appHosts: ["everestventures.vercel.app", "app.visibloom.com"], customDomains: true };

describe("host routing", () => {
  it("maps subdomains, custom domains and the app", () => {
    expect(siteKeyForHost("joes-dental.visibloom.site", env)).toBe("joes-dental");
    expect(siteKeyForHost("visibloom.site", env)).toBe("root");
    expect(siteKeyForHost("www.joesdental.com", env)).toBe("joesdental.com");
    expect(siteKeyForHost("everestventures.vercel.app", env)).toBeNull();
    expect(siteKeyForHost("app.visibloom.com", env)).toBeNull();
    expect(siteKeyForHost("localhost:3000", env)).toBeNull();
    expect(siteKeyForHost("preview-abc.vercel.app", env)).toBeNull();
    expect(siteKeyForHost("joesdental.com", { ...env, customDomains: false })).toBeNull();
    expect(siteKeyForHost("a.b.visibloom.site", env)).toBeNull();
  });
});

describe("domains", () => {
  it("normalizes what people paste", () => {
    expect(normalizeDomain("https://WWW.Joes-Dental.com/about?x=1")).toBe("joes-dental.com");
    expect(normalizeDomain("book.joes.co.uk")).toBe("book.joes.co.uk");
    expect(normalizeDomain("not a domain")).toBeNull();
    expect(normalizeDomain("thing.vercel.app")).toBeNull();
    expect(isApex("joes.com")).toBe(true);
    expect(isApex("joes.co.uk")).toBe(true);
    expect(isApex("book.joes.com")).toBe(false);
  });
});

describe("site copy", () => {
  const b: Business = {
    name: "Bright Smile",
    category: "Dentist",
    city: "Austin",
    country: "US",
    reviews: [
      { rating: 5, text: "Dr. Lee was so gentle. My kids actually like going to the dentist now! Highly recommend.", author: "Ana P" },
      { rating: 2, text: "Waited an hour.", author: "Bob" },
      { rating: 5, text: "Fast, friendly and they explained everything before starting.", author: "Cy" },
    ],
  };
  it("keeps review quotes verbatim and drops invented ones", () => {
    const picks = pickReviews(b, [
      { index: 0, quote: "My kids actually like going to the dentist now!" },
      { index: 2, quote: "The best dentist in Texas, period." }, // not in the review
      { index: 1, quote: "Waited an hour." }, // 2 stars: never featured
    ]);
    expect(picks[0].quote).toBe("My kids actually like going to the dentist now!");
    expect(picks[1].quote).toBe("Fast, friendly and they explained everything before starting.");
    expect(picks.some((p) => p.author === "Bob")).toBe(false);
    for (const p of picks) expect(b.reviews!.some((r) => r.text.includes(p.quote))).toBe(true);
  });
  it("cuts long reviews at sentence ends", () => {
    const long = "First sentence here. ".repeat(30);
    expect(excerpt(long).endsWith(".")).toBe(true);
    expect(excerpt(long).length).toBeLessThanOrEqual(260);
  });
  it("makes safe slugs", () => {
    expect(slugify("Café Olé & Co.")).toBe("cafe-ole-and-co");
    expect(validSlug("www")).toBe(false);
    expect(validSlug("joes-dental")).toBe(true);
    expect(validSlug("a")).toBe(false);
  });
});

describe("machine-readable layers", () => {
  it("reads Google's hours into schema.org", () => {
    const spec = openingSpec(["Monday: 9:00 AM – 5:30 PM", "Tuesday: 8:00 – 11:30 AM, 1:00 – 6:00 PM", "Sunday: Closed", "Saturday: Open 24 hours"]);
    expect(spec).toContainEqual({ "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/Monday", opens: "09:00", closes: "17:30" });
    expect(spec).toContainEqual({ "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/Tuesday", opens: "08:00", closes: "11:30" });
    expect(spec).toContainEqual({ "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/Tuesday", opens: "13:00", closes: "18:00" });
    expect(spec.some((s) => s.dayOfWeek.endsWith("Sunday"))).toBe(false);
    expect(schemaType("Emergency Plumber")).toBe("Plumber");
    expect(schemaType("Something odd")).toBe("LocalBusiness");
  });
  it("writes llms.txt", () => {
    const site = { slug: "x", content: { name: "Bright Smile", subheadline: "Gentle dentistry.", category: "Dentist", city: "Austin", areas: [], about: ["Hi."], services: [{ name: "Cleanings", description: "Twice a year." }], reviews: [], faqs: [{ q: "Open Saturday?", a: "No." }], pages: [] } } as unknown as SiteRow;
    const txt = llmsTxt(site, "https://x.visibloom.site");
    expect(txt).toContain("# Bright Smile");
    expect(txt).toContain("- Cleanings: Twice a year.");
    expect(txt).toContain("### Open Saturday?");
  });
});

describe("prompts without a city", () => {
  it("asks country-wide questions", () => {
    const ps = buildPrompts({ name: "The Residential Address", category: "US address service", city: "", country: "US" });
    expect(ps.length).toBeGreaterThan(5);
    for (const p of ps) expect(p.text).not.toMatch(/\bin\s*[,?]|\bin $/);
    expect(ps[0].text).toBe("What's the best us address service in the US?");
  });
});
