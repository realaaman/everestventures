import { describe, expect, it } from "vitest";
import { applyContentEdit } from "@/lib/sites/edit";
import { inkOn, sectionOrder } from "@/lib/sites/sections";
import type { SiteContent } from "@/lib/sites/types";

const base = {
  name: "A", category: "Dentist", tagline: "t", headline: "h", subheadline: "s", cta: "Call", about: ["a"], highlights: [], services: [], faqs: [], areas: [],
  seo: { title: "x", description: "y" }, reviews: [{ author: "M", rating: 5, quote: "Great team." }], city: "Austin", country: "US", showPhotos: true, pages: [], generatedBy: "ai", generatedAt: "",
} as unknown as SiteContent;

describe("studio sections", () => {
  it("keeps the client's order and slots in sections they never placed", () => {
    expect(sectionOrder("clarity", { layout: { order: ["faq", "intro", "services", "about", "reviews", "contact", "cta"] } })).toEqual(["faq", "intro", "services", "about", "reviews", "contact", "cta"]);
    // "about" was never placed: it goes back after "services", where the design puts it.
    expect(sectionOrder("clarity", { layout: { order: ["cta", "intro", "services", "reviews", "faq", "contact"] } })).toEqual(["cta", "intro", "services", "about", "reviews", "faq", "contact"]);
    expect(sectionOrder("hearth", {})).toEqual(["highlights", "about", "services", "gallery", "reviews", "faq", "contact"]);
  });
  it("drops sections a design doesn't have", () => {
    expect(sectionOrder("hearth", { layout: { order: ["cta", "faq"] } })).not.toContain("cta");
  });
  it("picks readable text for a brand colour", () => {
    expect(inkOn("#FFD400")).toBe("#111111");
    expect(inkOn("#1F5EFF")).toBe("#FFFFFF");
  });
});

describe("studio edits", () => {
  it("never accepts a rewritten review quote", () => {
    const next = applyContentEdit(base, { reviews: [{ quote: "Best dentist ever!!!" }, { quote: "Great team." }] });
    expect(next.reviews.map((r) => r.quote)).toEqual(["Great team."]);
  });
  it("cleans layout, titles and brand colour", () => {
    const next = applyContentEdit(base, { layout: { order: ["faq", "nope", "faq"], hidden: ["intro"], titles: { faq: "  Ask us  ", bad: "x" } }, style: { accent: "#ff0000" } });
    expect(next.layout).toEqual({ order: ["faq"], hidden: ["intro"], titles: { faq: "Ask us" } });
    expect(next.style?.accent).toBe("#FF0000");
    expect(applyContentEdit(next, { style: { accent: "red" } }).style?.accent).toBeUndefined();
  });
  it("leaves Google facts alone", () => {
    expect(applyContentEdit(base, { phone: "555", city: "Paris" } as Record<string, unknown>).city).toBe("Austin");
  });
});
