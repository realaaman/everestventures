import type { Business, EngineId, RawAnswer } from "../types";
import type { Engine } from "./types";

// Stand-in answers used ONLY when an engine's API key isn't configured, so the
// scan flow can be built and demoed end to end. Every answer is flagged
// `sample: true` and reports show a clear "sample data" banner.

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const PREFIX = ["Lone Star", "Bright Path", "Oak & Main", "Riverside", "Summit", "Bluebonnet", "Northside", "Evergreen", "Cedar", "Capitol"];
const SOURCES = ["yelp.com", "reddit.com", "google.com", "bbb.org", "healthgrades.com", "tripadvisor.com", "nextdoor.com", "localnews.com", "angi.com"];

function competitorPool(b: Business) {
  const cat = b.category.replace(/\b\w/g, (c) => c.toUpperCase());
  return PREFIX.map((p, i) => (i % 3 === 0 ? `${p} ${cat}` : i % 3 === 1 ? `${p} ${cat} Co.` : `${b.city} ${p} ${cat}`));
}

export function sampleEngine(id: EngineId): Engine {
  // Engines differ in how often they "know" the business, so the demo shows contrast.
  const reach: Record<EngineId, number> = { chatgpt: 0.35, gemini: 0.55, perplexity: 0.45, google_aio: 0.3, google_ai_mode: 0.4, claude: 0.3, grok: 0.25 };
  return {
    id,
    available: () => true,
    async ask(prompt, b): Promise<RawAnswer> {
      const h = hash(`${id}|${prompt}|${b.name}|${Math.random() < 0.15 ? "x" : ""}`);
      await new Promise((r) => setTimeout(r, 150 + (h % 900)));   // feels live in the demo
      const pool = competitorPool(b);
      const picks = [0, 1, 2, 3].map((k) => pool[(h + k * 7) % pool.length]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
      const named = (h % 100) / 100 < reach[id];
      if (named) picks.splice(h % 3, 0, b.name);
      const lines = picks.map(
        (name, i) => `${i + 1}. **${name}** – ${["highly rated for friendly staff", "known for same-week appointments", "praised in local reviews", "popular with families"][(h + i) % 4]}.`,
      );
      const sources = [0, 1, 2].map((k) => SOURCES[(h + k * 5) % SOURCES.length]);
      return {
        engine: id,
        model: "sample",
        sample: true,
        latencyMs: 0,
        text: `Here are a few well-reviewed options in ${b.city}:\n\n${lines.join("\n")}\n\nCheck recent reviews and availability before booking.`,
        citations: [...new Set(sources)].map((d) => ({ url: `https://${d}/`, domain: d })),
      };
    },
  };
}
