import { describe, expect, it } from "vitest";
import { planScan, runScan } from "@/lib/scan/pipeline";
import type { Business } from "@/lib/scan/types";

const biz: Business = { name: "Austin Dental Studio", category: "Dentist", city: "Austin", region: "TX", country: "US" };

describe("pipeline (sample engines)", () => {
  it("asks every engine every prompt for each run and produces a report", async () => {
    process.env.SCAN_SAMPLE_MODE = "1";
    const plan = planScan(biz, { runs: 2, maxPrompts: 6 });
    expect(plan.sample).toBe(true);
    expect(plan.total).toBe(6 * 7 * 2);
    let streamed = 0;
    const { answers, report } = await runScan(biz, plan, () => { streamed++; }, 84);
    expect(answers).toHaveLength(plan.total);
    expect(streamed).toBe(plan.total);
    expect(answers.every((a) => a.sample)).toBe(true);
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(100);
    expect(Object.keys(report.engineScores).sort()).toEqual(["chatgpt", "claude", "gemini", "google_ai_mode", "google_aio", "grok", "perplexity"]);
    expect(report.namedCount).toBe(answers.filter((a) => a.targetNamed).length);
    expect(report.competitors.length).toBeGreaterThan(0);
    expect(report.sources.length).toBeGreaterThan(0);
  }, 30_000);
});
