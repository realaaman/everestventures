import { describe, expect, it } from "vitest";
import { buildBrief } from "@/lib/brief";
import type { ScanReport } from "@/lib/scan/types";
import { classifySource, summarizeTraffic } from "@/lib/traffic";

describe("traffic sources", () => {
  it("spots AI assistants by referrer and by utm_source", () => {
    expect(classifySource("https://chatgpt.com/", null, "x.com")).toBe("ai:chatgpt");
    expect(classifySource(null, "chatgpt.com", null)).toBe("ai:chatgpt");
    expect(classifySource("https://www.perplexity.ai/search?q=a", null, null)).toBe("ai:perplexity");
    expect(classifySource("https://gemini.google.com/app", null, null)).toBe("ai:gemini");
  });
  it("sorts the rest", () => {
    expect(classifySource("https://www.google.com/", null, null)).toBe("search:google");
    expect(classifySource("https://www.google.co.uk/", null, null)).toBe("search:google");
    expect(classifySource("https://l.facebook.com/", null, null)).toBe("social:facebook");
    expect(classifySource("", null, null)).toBe("direct");
    expect(classifySource("https://joes.visibloom.ai/faq", null, "joes.visibloom.ai")).toBe("internal");
    expect(classifySource("https://someblog.net/post", null, null)).toBe("other:someblog.net");
  });
});

describe("traffic summary", () => {
  it("splits this week from last week and counts AI visits", () => {
    const t = summarizeTraffic(
      [
        { day: "2026-12-03", property: "site", source: "ai:chatgpt", path: "/", views: 4 },
        { day: "2026-12-01", property: "site", source: "internal", path: "/faq", views: 3 },
        { day: "2026-11-28", property: "own", source: "search:google", path: "/", views: 5 },
        { day: "2026-11-25", property: "site", source: "direct", path: "/", views: 2 },
      ],
      "2026-12-03",
    );
    expect(t.thisWeek).toMatchObject({ views: 12, visits: 9, ai: 4, search: 5 });
    expect(t.lastWeek).toMatchObject({ views: 2, visits: 2, direct: 2 });
    expect(t.aiBy[0]).toEqual({ name: "chatgpt", label: "ChatGPT", views: 4 });
    expect(t.weeks.at(-1)).toMatchObject({ views: 12, ai: 4 });
  });
});

const report = (score: number, chatgpt: number, named: boolean, rivals: string[]): ScanReport => ({
  score,
  engineScores: { chatgpt },
  namedCount: 0,
  answeredCount: 0,
  prompts: [{ text: "best dentist austin", intent: "best", byEngine: { chatgpt: { named: named ? 1 : 0, runs: 2, bestPosition: null } } }],
  competitors: rivals.map((name) => ({ name, mentions: 3, share: 0.2 })),
  sources: [{ domain: "yelp.com", citations: 4, mentionsTarget: 0 }],
});

describe("today's brief", () => {
  it("reports what changed, good news and bad", () => {
    const b = buildBrief({ latest: report(46, 40, true, ["Rival A", "Rival B"]), prev: report(30, 0, false, ["Rival A"]), prevAt: "2026-11-26T00:00:00Z", fixes: [{ title: "Get listed on Yelp", impact: 80, status: "todo" }], traffic: null, siteActions: [] });
    const titles = b.items.map((i) => i.title);
    expect(titles[0]).toBe("Visibility up 16 points, to 46/100");
    expect(titles).toContain("ChatGPT now mentions you");
    expect(titles).toContain("AI now recommends you for 1 more question");
    expect(titles).toContain("New competitor in AI answers: Rival B");
    expect(titles).toContain("AI keeps citing yelp.com");
    expect(titles.at(-1)).toBe("Next best fix: Get listed on Yelp");
    expect(b.headline).toMatch(/up, 1 down|moved your way/);
  });
  it("sets a baseline on the first scan", () => {
    const b = buildBrief({ latest: report(20, 0, false, []), prev: null, prevAt: null, fixes: [], traffic: null, siteActions: [] });
    expect(b.headline).toContain("baseline");
  });
});
