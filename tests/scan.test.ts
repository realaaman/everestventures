import { describe, expect, it } from "vitest";
import { nameMatcher, normalize, sameBusiness } from "@/lib/scan/names";
import { extractBusinesses, parseAnswer } from "@/lib/scan/parse";
import { buildPrompts } from "@/lib/scan/prompts";
import { buildReport, positionCredit } from "@/lib/scan/score";
import type { Business, RawAnswer, ScoredAnswer } from "@/lib/scan/types";

const biz: Business = {
  name: "Austin Dental Studio",
  category: "Dentist",
  city: "Austin",
  region: "TX",
  country: "US",
  neighborhood: "South Congress",
  website: "https://www.austindentalstudio.com",
};
const raw = (text: string, extra: Partial<RawAnswer> = {}): RawAnswer => ({
  engine: "chatgpt", model: "t", text, citations: [], latencyMs: 0, ...extra,
});

describe("names", () => {
  it("normalizes punctuation, accents, legal suffixes", () => {
    expect(normalize("The Café & Co., LLC")).toBe("cafe and");
    expect(normalize("Dr. Lee’s Dental")).toBe("dr lees dental");
  });
  it("matches the full name in any casing/punctuation", () => {
    const m = nameMatcher(biz.name, { city: biz.city, website: biz.website });
    expect(m("Try AUSTIN DENTAL STUDIO, on S. Congress")).toBe(true);
    expect(m("austin-dental-studio is great")).toBe(true);
  });
  it("never matches on the city or category words alone", () => {
    const m = nameMatcher(biz.name, { city: biz.city, website: biz.website });
    expect(m("Austin has many dental studios")).toBe(false);
    expect(m("Austin Dental Group is popular")).toBe(false);
  });
  it("matches the distinctive core of a name", () => {
    const m = nameMatcher("Lone Star Smiles Dental", { city: "Austin" });
    expect(m("I'd recommend Lone Star Smiles near downtown")).toBe(true);
  });
  it("matches the website domain", () => {
    const m = nameMatcher(biz.name, { city: biz.city, website: biz.website });
    expect(m("See austindentalstudio.com for hours")).toBe(true);
  });
  it("treats near-identical names as the same business", () => {
    expect(sameBusiness("Bright Smiles Dental, PLLC", "Bright Smiles Dental")).toBe(true);
    expect(sameBusiness("Bright Smiles", "Lone Star")).toBe(false);
  });
});

describe("parse", () => {
  const answer = `Here are some great dentists in Austin:

1. **Lone Star Smiles** – known for gentle care.
2. **Austin Dental Studio** (4.8★) – same-day emergencies.
3. **Capitol Family Dentistry**: great with kids.

**Tips:** check your insurance first.`;

  it("extracts businesses in order and skips non-business labels", () => {
    expect(extractBusinesses(answer)).toEqual(["Lone Star Smiles", "Austin Dental Studio", "Capitol Family Dentistry"]);
  });
  it("finds the target and its rank", () => {
    const p = parseAnswer(raw(answer), biz);
    expect(p.targetNamed).toBe(true);
    expect(p.targetPosition).toBe(2);
  });
  it("handles plain numbered lists without bold", () => {
    const p = parseAnswer(raw("1. Lone Star Smiles - good\n2. Austin Dental Studio - great"), biz);
    expect(p.targetPosition).toBe(2);
  });
  it("counts a passing mention as named but unranked", () => {
    const p = parseAnswer(raw("Many people like Austin Dental Studio, though wait times vary."), biz);
    expect(p).toMatchObject({ targetNamed: true, targetPosition: null });
  });
  it("reports not named when absent", () => {
    const p = parseAnswer(raw("1. **Lone Star Smiles**\n2. **Capitol Dental**"), biz);
    expect(p.targetNamed).toBe(false);
  });
  it("treats an empty / no-AI-Overview answer as not named", () => {
    expect(parseAnswer(raw("", { noAnswer: true }), biz).targetNamed).toBe(false);
  });
});

describe("prompts", () => {
  it("builds ~10 unique local questions with neighbourhood and urgency", () => {
    const ps = buildPrompts({ ...biz, services: ["Teeth whitening"] });
    expect(ps.length).toBeGreaterThanOrEqual(8);
    expect(ps.length).toBeLessThanOrEqual(10);
    expect(new Set(ps.map((p) => p.text)).size).toBe(ps.length);
    expect(ps.some((p) => p.text.includes("South Congress"))).toBe(true);
    expect(ps.some((p) => p.intent === "urgent")).toBe(true);
    expect(ps.every((p) => p.text.includes("Austin") || p.text.includes("South Congress"))).toBe(true);
  });
  it("skips urgency for categories where it doesn't fit", () => {
    expect(buildPrompts({ ...biz, category: "Bakery" }).some((p) => p.intent === "urgent")).toBe(false);
  });
});

describe("score", () => {
  const prompts = [
    { text: "a", intent: "best", weight: 1 },
    { text: "b", intent: "near", weight: 1 },
  ];
  const ans = (engine: ScoredAnswer["engine"], promptIndex: number, named: boolean, pos: number | null): ScoredAnswer => ({
    ...raw(""), engine, promptIndex, run: 0, targetNamed: named, targetPosition: pos,
    businesses: named ? [biz.name, "Lone Star Smiles"] : ["Lone Star Smiles"],
    citations: [{ url: "https://yelp.com/x", domain: "yelp.com" }],
  });

  it("gives credit by rank", () => {
    expect(positionCredit(true, 1)).toBe(1);
    expect(positionCredit(true, 3)).toBeLessThan(positionCredit(true, 2));
    expect(positionCredit(false, null)).toBe(0);
  });
  it("scores 100 when named first everywhere and 0 when never named", () => {
    expect(buildReport(biz, prompts, [ans("chatgpt", 0, true, 1), ans("chatgpt", 1, true, 1)]).score).toBe(100);
    expect(buildReport(biz, prompts, [ans("chatgpt", 0, false, null), ans("chatgpt", 1, false, null)]).score).toBe(0);
  });
  it("weights engines and ignores failed / no-answer results", () => {
    const r = buildReport(biz, prompts, [
      ans("chatgpt", 0, true, 1), ans("chatgpt", 1, true, 1),             // chatgpt 100
      ans("perplexity", 0, false, null), ans("perplexity", 1, false, null), // perplexity 0
      { ...ans("gemini", 0, false, null), error: "timeout" },
      { ...ans("google_aio", 0, false, null), noAnswer: true },
    ]);
    expect(r.engineScores).toEqual({ chatgpt: 100, perplexity: 0 });
    expect(r.score).toBe(70); // 100*0.26 / (0.26+0.11)
    expect(r.answeredCount).toBe(4);
  });
  it("tallies competitors and cited sources", () => {
    const r = buildReport(biz, prompts, [ans("chatgpt", 0, true, 1), ans("chatgpt", 1, false, null)]);
    expect(r.competitors[0]).toMatchObject({ name: "Lone Star Smiles", mentions: 2 });
    expect(r.sources[0]).toMatchObject({ domain: "yelp.com", citations: 2, mentionsTarget: 1 });
  });
});

describe("real-answer quirks", () => {
  it("a follow-up question is not an answer", async () => {
    const { looksLikeClarification } = await import("@/lib/scan/parse");
    expect(looksLikeClarification("Do you mean general/family dentists, pediatric, or cosmetic? Any preferred neighborhood?")).toBe(true);
    expect(looksLikeClarification("Sure — a couple quick questions so I give the best recommendations:\n1. Do you need a pediatric dentist?")).toBe(true);
    expect(looksLikeClarification("1. **Lone Star Smiles** – gentle with kids.\n2. **Bright Dental** – open late.")).toBe(false);
  });

  it("list labels are not competitors, real names are", async () => {
    const { extractBusinesses } = await import("@/lib/scan/parse");
    const text = [
      "- Address & phone: 7002 Menchaca Rd #100, Austin, TX 78745",
      "- Ownership/branding note: Dr. Shvets renamed the practice.",
      "- Booking: they offer online booking.",
      "- Any insurance or language preferences?",
      "- Emergency Dentist of Austin – open same day",
      "1. Craft of Dentistry: cosmetic focus",
      "- Lone Star Smiles",
    ].join("\n");
    expect(extractBusinesses(text)).toEqual(["Emergency Dentist of Austin", "Craft of Dentistry"]);
  });
});

describe("no false matches from place words", () => {
  it("'North Austin Dentistry' is not named by 'north Austin' in a sentence", async () => {
    const { parseAnswer } = await import("@/lib/scan/parse");
    const b = { name: "North Austin Dentistry", category: "Dentist", city: "Austin", country: "US" };
    const raw = { engine: "chatgpt" as const, model: "x", citations: [], latencyMs: 0,
      text: "- **Walden Dental** — North/Avery Ranch.\n- **Toothbar** — covers north Austin and downtown." };
    expect(parseAnswer(raw, b).targetNamed).toBe(false);
    const hit = { ...raw, text: "1. **North Austin Dentistry** — best all-around." };
    expect(parseAnswer(hit, b)).toMatchObject({ targetNamed: true, targetPosition: 1 });
  });
});

import { buildPrompts as bp, isGenericCategory, isGenericQuestion } from "@/lib/scan/prompts";
describe("vague business types", () => {
  it("spots labels that say nothing about what's sold", () => {
    for (const c of ["Local business", "Business", "Establishment", "Point of interest", "Company", "", undefined]) expect(isGenericCategory(c)).toBe(true);
    for (const c of ["Dentist", "Virtual mailbox service", "Italian restaurant"]) expect(isGenericCategory(c)).toBe(false);
  });
  it("asks about the services instead of 'the best local business'", () => {
    const qs = bp({ name: "The Residential Address", category: "Local business", city: "", country: "CA", services: ["Virtual mailboxes", "US residential address"] } as never);
    expect(qs.length).toBeGreaterThan(3);
    expect(qs.some((q) => isGenericQuestion(q.text))).toBe(false);
    expect(qs[0].text.toLowerCase()).toContain("virtual mailboxes");
    expect(qs.some((q) => /toronto/i.test(q.text))).toBe(false);
  });
});

describe("city read off the website", () => {
  it("is marked so the scan can drop it for online businesses", async () => {
    const { businessInput } = await import("@/lib/scan/resolve");
    expect(businessInput({ website: "https://x.com", city: "Toronto", cityFromSite: true }).cityFromSite).toBe(true);
    expect(businessInput({ website: "https://x.com", city: "Toronto" }).cityFromSite).toBe(false);
  });
});
