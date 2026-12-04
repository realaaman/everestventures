import type { Business, CheckId, ScanReport } from "./types";

// Turns a scan into a prioritised fix list. Every fix names the lever it pulls
// (citations, reviews, listings, content, technical, profile), why we think it
// matters (evidence from this scan), and which customer questions it should help.
// Impact is an estimate (0–100) used for ordering; M8 replaces it with measured lift.

export type FixLever = "citations" | "reviews" | "listings" | "content" | "technical" | "profile";
export type Fix = {
  key: string;                 // stable id, so re-scans update rather than duplicate
  lever: FixLever;
  title: string;
  detail: string;
  impact: number;              // 0–100
  effort: "low" | "medium" | "high";
  promptIndexes: number[];     // customer questions this should help
};

const INTENT_CONTENT: Record<string, { title: (b: Business) => string; detail: string }> = {
  urgent: {
    title: () => "Add an emergency / same-day page",
    detail: "AI didn't name you for urgent questions. A page that states when you take same-day or emergency visits, with hours and how to book, gives AI a fact to quote.",
  },
  price: {
    title: () => "Publish clear pricing information",
    detail: "AI didn't name you for price questions. List typical prices or ranges, insurance and payment options so AI can recommend you to cost-conscious customers.",
  },
  family: {
    title: () => "Show you're great with kids and families",
    detail: "AI didn't name you for family questions. Add a page about how you care for children, plus reviews that say so.",
  },
  near: {
    title: (b) => `Add a page for customers in ${b.neighborhood ?? b.city}`,
    detail: "AI didn't name you for 'near me' questions. A page about your neighbourhood, directions, parking and the areas you serve helps AI match you to local searches.",
  },
  service: {
    title: () => "Give each main service its own page",
    detail: "AI didn't name you for questions about specific services. One page per service, answering what customers ask about it, lets AI recommend you for that service.",
  },
};

/** Does the site carry schema.org markup describing a local business (not just "Organization")? */
export const hasLocalSchema = (types: string[]) =>
  types.some((t) => /LocalBusiness|Dentist|Restaurant|Store|Service|Medical|Legal|Home|Auto|Beauty|Health/i.test(t));

// What to do about each failed website check: the action, and how much work it is.
const CHECK_FIX: Record<CheckId, { title: string; effort: Fix["effort"]; lever: FixLever }> = {
  "ai-crawlers": { title: "Let AI search tools read your website", effort: "low", lever: "technical" },
  "js-only": { title: "Make your content readable without JavaScript", effort: "high", lever: "technical" },
  https: { title: "Move your site to https", effort: "low", lever: "technical" },
  "schema-local": { title: "Add business markup (schema.org) to your site", effort: "low", lever: "technical" },
  "schema-complete": { title: "Complete your business markup", effort: "low", lever: "technical" },
  nap: { title: "Make your site's address and phone match Google", effort: "low", lever: "listings" },
  faq: { title: "Add an FAQ answering your customers' real questions", effort: "medium", lever: "content" },
  thin: { title: "Add real detail to thin pages", effort: "medium", lever: "content" },
  "service-pages": { title: "Give each main service its own page", effort: "medium", lever: "content" },
  areas: { title: "Say which areas you serve", effort: "low", lever: "content" },
  markets: { title: "Say where your customers can be", effort: "low", lever: "content" },
  "phone-visible": { title: "Show your phone number on every page", effort: "low", lever: "content" },
  titles: { title: "Give every page a clear, unique title", effort: "low", lever: "technical" },
  "reviews-on-site": { title: "Show real customer reviews on your site", effort: "low", lever: "reviews" },
  viewport: { title: "Make your site mobile-friendly", effort: "medium", lever: "technical" },
  descriptions: { title: "Write a summary (meta description) for each page", effort: "low", lever: "technical" },
  h1: { title: "Give each page one main heading", effort: "low", lever: "technical" },
  about: { title: "Add an about page", effort: "low", lever: "content" },
  contact: { title: "Add a contact page", effort: "low", lever: "content" },
  speed: { title: "Speed up your homepage", effort: "medium", lever: "technical" },
  sitemap: { title: "Add a sitemap", effort: "low", lever: "technical" },
  "alt-text": { title: "Describe your images (alt text)", effort: "low", lever: "technical" },
  og: { title: "Add share previews (Open Graph)", effort: "low", lever: "technical" },
  "llms-txt": { title: "Add an llms.txt summary for AI", effort: "low", lever: "technical" },
};

export function buildFixes(b: Business, r: ScanReport): Fix[] {
  const fixes: Fix[] = [];
  const allPrompts = r.prompts.map((_, i) => i);
  const checks = b.site?.checks;

  // Which prompts did the business lose (named in under half the answers)?
  const lost = r.prompts
    .map((p, i) => {
      const cells = Object.values(p.byEngine);
      const runs = cells.reduce((s, c) => s + (c?.runs ?? 0), 0);
      const named = cells.reduce((s, c) => s + (c?.named ?? 0), 0);
      return { i, intent: p.intent, rate: runs ? named / runs : 1 };
    })
    .filter((p) => p.rate < 0.5);

  // ---- Website: the full audit, one fix per failed check.
  for (const c of checks ?? []) {
    if (c.ok) continue;
    const f = CHECK_FIX[c.id];
    if (!f) continue;
    const where = c.pages?.length ? ` Pages: ${c.pages.slice(0, 5).join(", ")}${c.pages.length > 5 ? "…" : ""}.` : "";
    fixes.push({
      key: `site:${c.id}`,
      lever: f.lever,
      title: f.title,
      detail: c.detail + where,
      impact: Math.min(90, c.weight * 9 - (f.effort === "high" ? 5 : 0)),
      effort: f.effort,
      promptIndexes: allPrompts,
    });
  }

  // ---- Technical: AI crawlers blocked (cheap, high impact). (Scans without the full audit.)
  const blocked = checks ? [] : b.site?.blockedBots ?? [];
  const aiBlocked = blocked.filter((x) => /OAI-SearchBot|GPTBot|ChatGPT|PerplexityBot|Bingbot|Googlebot/i.test(x));
  if (aiBlocked.length) {
    fixes.push({
      key: "technical:robots",
      lever: "technical",
      title: "Let AI search tools read your website",
      detail: `Your robots.txt blocks ${aiBlocked.join(", ")}. These crawlers feed ChatGPT, Perplexity and search, so they can't learn about you from your own site. Removing the block is a few-line change.`,
      impact: 85,
      effort: "low",
      promptIndexes: allPrompts,
    });
  }

  // ---- Website unreadable / missing.
  if (!b.website) {
    fixes.push({
      key: "content:no-website",
      lever: "content",
      title: "Get a website AI can read and quote",
      detail: "We couldn't find a website for your business. AI leans on websites for facts like services, prices and areas served. Your free Visibloom site will cover this.",
      impact: 80,
      effort: "low",
      promptIndexes: allPrompts,
    });
  } else if (b.site?.error && !checks?.length) {
    fixes.push({
      key: "technical:unreadable",
      lever: "technical",
      title: "Make your website readable without JavaScript",
      detail: `${b.site.error} If we can't read it, AI crawlers probably can't either.`,
      impact: 70,
      effort: "medium",
      promptIndexes: allPrompts,
    });
  }

  // ---- Structured data.
  if (b.website && b.site && !b.site.error && !checks) {
    if (!hasLocalSchema(b.site.schemaTypes)) {
      fixes.push({
        key: "technical:schema",
        lever: "technical",
        title: "Add business markup (schema.org) to your site",
        detail: "Your site doesn't describe your business in the structured format AI and Google read directly: name, address, hours, services, reviews. Adding it makes those facts unambiguous.",
        impact: 55,
        effort: "low",
        promptIndexes: allPrompts,
      });
    }
  }

  // ---- Citations: sources AI cites where you're absent.
  const gaps = r.sources.filter((s) => s.citations >= 2 && s.mentionsTarget === 0).slice(0, 3);
  for (const s of gaps) {
    fixes.push({
      key: `citations:${s.domain}`,
      lever: "citations",
      title: `Get listed and reviewed on ${s.domain}`,
      detail: `AI cited ${s.domain} ${s.citations} times when answering your customers' questions, and those answers never named you. Being present (and well reviewed) there is one of the strongest signals AI uses.`,
      impact: Math.min(80, 40 + s.citations * 4),
      effort: "medium",
      promptIndexes: allPrompts,
    });
  }

  // ---- Reviews.
  const count = b.reviewCount ?? 0;
  if (count < 100 || (b.rating ?? 5) < 4.5) {
    fixes.push({
      key: "reviews:volume",
      lever: "reviews",
      title: count < 100 ? "Ask every recent customer for a Google review" : "Lift your rating with more recent reviews",
      detail: `You have ${count} Google reviews${b.rating ? ` at ${b.rating.toFixed(1)}★` : ""}. AI favours businesses with many recent, detailed reviews. Ask every customer (not only happy ones; that's against Google's rules) and invite them to mention the service they had.`,
      impact: count < 30 ? 75 : 55,
      effort: "medium",
      promptIndexes: allPrompts,
    });
  }

  // ---- Content for questions lost, grouped by intent.
  const byIntent = new Map<string, number[]>();
  for (const p of lost) {
    if (!INTENT_CONTENT[p.intent]) continue;
    if (p.intent === "service" && checks?.some((c) => c.id === "service-pages" && !c.ok)) continue;
    if (p.intent === "near" && checks?.some((c) => c.id === "areas" && !c.ok)) continue;
    byIntent.set(p.intent, [...(byIntent.get(p.intent) ?? []), p.i]);
  }
  for (const [intent, idx] of byIntent) {
    const c = INTENT_CONTENT[intent];
    fixes.push({
      key: `content:${intent}`,
      lever: "content",
      title: c.title(b),
      detail: c.detail,
      impact: Math.min(70, 35 + idx.length * 12),
      effort: "medium",
      promptIndexes: idx,
    });
  }

  // ---- A competitor dominates.
  const top = r.competitors[0];
  if (top && top.share >= 0.3 && r.score < 60) {
    fixes.push({
      key: "citations:top-competitor",
      lever: "citations",
      title: `Find out why AI prefers ${top.name}`,
      detail: `${top.name} is named in ${Math.round(top.share * 100)}% of answers. Compare where they're listed, what their reviews mention and what their site covers. Your full report breaks this down.`,
      impact: 45,
      effort: "low",
      promptIndexes: lost.map((p) => p.i),
    });
  }

  // ---- Profile basics.
  if (!b.hours?.length && b.placeId && !b.placeId.startsWith("sample-")) {
    fixes.push({
      key: "profile:hours",
      lever: "profile",
      title: "Add opening hours to your Google profile",
      detail: "Your Google Business Profile has no hours. AI won't recommend a business for 'open now' or same-day questions if it can't tell when you're open.",
      impact: 50,
      effort: "low",
      promptIndexes: allPrompts,
    });
  }

  // Highest impact first; low effort breaks ties.
  const effortRank = { low: 0, medium: 1, high: 2 };
  return fixes.sort((a, z) => z.impact - a.impact || effortRank[a.effort] - effortRank[z.effort]);
}
