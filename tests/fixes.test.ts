import { describe, expect, it } from "vitest";
import { buildFixes } from "@/lib/scan/fixes";
import type { Business, ScanReport } from "@/lib/scan/types";

const biz: Business = {
  placeId: "abc",
  name: "Austin Dental Studio",
  category: "Dentist",
  city: "Austin",
  country: "US",
  website: "https://example.com",
  rating: 4.8,
  reviewCount: 240,
  hours: ["Mon 9-5"],
  site: { origin: "https://example.com", pagesRead: 5, blockedBots: [], schemaTypes: ["Dentist"] },
};

const cell = (named: number, runs = 2) => ({ named, runs, bestPosition: named ? 1 : null });
const report = (over: Partial<ScanReport> = {}): ScanReport => ({
  score: 80,
  engineScores: { chatgpt: 80 },
  namedCount: 8,
  answeredCount: 10,
  prompts: [
    { text: "best dentist austin", intent: "best", byEngine: { chatgpt: cell(2) } },
    { text: "emergency dentist austin", intent: "urgent", byEngine: { chatgpt: cell(0) } },
    { text: "dentist price austin", intent: "price", byEngine: { chatgpt: cell(2) } },
  ],
  competitors: [],
  sources: [],
  ...over,
});

describe("buildFixes", () => {
  it("a healthy business only gets fixes for the questions it lost", () => {
    const fixes = buildFixes(biz, report());
    expect(fixes.map((f) => f.key)).toEqual(["content:urgent"]);
    expect(fixes[0].promptIndexes).toEqual([1]);
  });

  it("blocked AI crawlers come first", () => {
    const b = { ...biz, site: { ...biz.site!, blockedBots: ["GPTBot", "PerplexityBot"] } };
    const fixes = buildFixes(b, report());
    expect(fixes[0].key).toBe("technical:robots");
    expect(fixes[0].effort).toBe("low");
  });

  it("missing schema, few reviews, no hours and citation gaps all produce fixes", () => {
    const b: Business = { ...biz, reviewCount: 12, hours: [], site: { ...biz.site!, schemaTypes: [] } };
    const r = report({
      sources: [
        { domain: "yelp.com", citations: 6, mentionsTarget: 0 },
        { domain: "example.com", citations: 3, mentionsTarget: 2 },
        { domain: "once.com", citations: 1, mentionsTarget: 0 },
      ],
    });
    const keys = buildFixes(b, r).map((f) => f.key);
    expect(keys).toEqual(expect.arrayContaining(["technical:schema", "reviews:volume", "profile:hours", "citations:yelp.com"]));
    expect(keys).not.toContain("citations:example.com");
    expect(keys).not.toContain("citations:once.com");
  });

  it("no website suggests the free site", () => {
    const { website: _w, site: _s, ...b } = biz;
    void _w; void _s;
    expect(buildFixes(b, report()).map((f) => f.key)).toContain("content:no-website");
  });

  it("a dominant competitor is called out when the score is low, and the list is sorted", () => {
    const r = report({ score: 20, competitors: [{ name: "Rival Dental", mentions: 8, share: 0.6 }] });
    const fixes = buildFixes(biz, r);
    expect(fixes.some((f) => f.key === "citations:top-competitor" && f.title.includes("Rival Dental"))).toBe(true);
    const impacts = fixes.map((f) => f.impact);
    expect(impacts).toEqual([...impacts].sort((a, b) => b - a));
  });

  it("sample businesses don't get a Google-hours fix", () => {
    const b = { ...biz, placeId: "sample-x", hours: [] };
    expect(buildFixes(b, report()).map((f) => f.key)).not.toContain("profile:hours");
  });
});
