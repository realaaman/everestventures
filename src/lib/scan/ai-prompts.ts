import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { aiConfigured, arr, obj, str } from "@/lib/sites/ai";
import { scanStructured as structured } from "./claude-model";
import { buildPrompts, isGenericCategory, isGenericQuestion } from "./prompts";
import type { Business, Prompt } from "./types";

// The questions a real customer would type into ChatGPT when looking for what
// this business sells. Written by Claude from the owner's own description;
// the fixed templates are the fallback.

const SCHEMA = obj({
  prompts: arr(
    obj({
      text: str("The question exactly as a customer would type it into ChatGPT. Never contains the business's name."),
      intent: { type: "string", enum: ["best", "recommend", "near", "urgent", "price", "service", "trust", "compare", "how"] },
      weight: { type: "number", description: "Relative demand, 0.3–1 (1 = the most common way people ask)" },
    }),
    "10 distinct questions",
  ),
});

const SYSTEM = `You write the questions real customers type into AI assistants (ChatGPT, Gemini, Perplexity) when they are looking for what a business offers, so we can check whether the AI recommends that business.
Rules:
- Base them on what the business actually does, as the owner describes it. Use the customer's words and situation, not the business's marketing language.
- Mix: "what's the best…", "can you recommend…", specific needs and services, price, trust/reviews, comparison, and problem-first questions ("I'm not a US resident, how can I…").
- If a city is given, most questions mention it (or its neighborhood) the way locals would. If no city is given, the business serves people online or country-wide: don't invent a city; mention the country only where natural.
- Each question should be one where a good answer would name specific businesses or providers.
- Never include the business's own name or website. No numbering, no quotes around the text.
- Never use vague words like "local business", "company" or "business" as the thing being searched for: always name the actual product or service (e.g. "virtual mailbox", "emergency plumber").`;

export async function writePrompts(b: Business, max = 10): Promise<Prompt[]> {
  const fallback = buildPrompts(b, max);
  if (!aiConfigured()) return fallback;
  const facts = [
    `Business: ${b.name}`,
    isGenericCategory(b.category) ? "Category: unknown (work it out from what they sell)" : `Category: ${b.category}`,
    b.description && `What they do, in the owner's words: ${b.description}`,
    b.city ? `Location: ${[b.neighborhood, b.city, b.region, b.country].filter(Boolean).join(", ")}` : `Location: no single city (serves customers online / across ${b.country})`,
    b.services?.length && `Services on their website: ${b.services.join("; ")}`,
    b.reviews?.length && `What reviewers mention: ${b.reviews.slice(0, 3).map((r) => r.text.slice(0, 200)).join(" | ")}`,
  ].filter(Boolean).join("\n");
  try {
    const r = await Promise.race([
      structured<{ prompts: Prompt[] }>(SYSTEM, facts, SCHEMA, "low"),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("prompt writer timed out")), 45_000)),
    ]);
    const name = b.name.toLowerCase();
    const seen = new Set<string>();
    const out = r.prompts
      .map((p) => ({ text: p.text.trim().replace(/^["“]|["”]$/g, ""), intent: p.intent, weight: Math.min(1, Math.max(0.3, Number(p.weight) || 0.5)) }))
      .filter((p) => !isGenericQuestion(p.text))
      .filter((p) => p.text.length > 10 && p.text.length < 220 && !p.text.toLowerCase().includes(name) && !seen.has(p.text.toLowerCase()) && (seen.add(p.text.toLowerCase()), true))
      .sort((a, z) => z.weight - a.weight)
      .slice(0, max);
    return out.length >= 5 ? out : fallback;
  } catch (e) {
    console.error("prompt writer failed, using templates", e);
    return fallback;
  }
}

/** A tracked business keeps its questions, so scores stay comparable scan to scan. */
export async function previousPrompts(locationId: string): Promise<Prompt[] | null> {
  const { data } = await supabaseAdmin()
    .from("scans")
    .select("scan_prompts(text, intent, demand_weight, position)")
    .eq("location_id", locationId)
    .eq("status", "done")
    .eq("is_sample", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const rows = (data?.scan_prompts as { text: string; intent: string | null; demand_weight: number; position: number }[] | undefined) ?? [];
  if (rows.length < 3) return null;
  // Questions from before we understood the business ("best local business in…") are thrown away.
  if (rows.some((r) => isGenericQuestion(r.text))) return null;
  return [...rows].sort((a, b) => a.position - b.position).map((p) => ({ text: p.text, intent: p.intent ?? "recommend", weight: p.demand_weight }));
}

const CATEGORY_SCHEMA = obj({
  reach: { type: "string", enum: ["local", "online"], description: "local = customers come in person or are served in one city/area (a dentist, a plumber, a café). online = customers anywhere order, sign up or are served remotely (a virtual mailbox, an online store, a SaaS, a national agency), even if the company has an office address." },
  category: str("What this business is, as a customer would search for it: 1–5 words, e.g. \"virtual mailbox service\", \"emergency plumber\", \"vegan bakery\". Never \"business\" or \"company\"."),
  description: str("One plain sentence: what they offer and to whom."),
});

/**
 * Google or the website gave only a vague label ("Local business"): work out
 * the real one from the website, so the questions are about what they sell.
 */
export async function inferCategory(b: Business, site: { title?: string; description?: string; h1?: string[]; text?: string } = {}): Promise<{ category: string | null; description: string; reach: "local" | "online" } | null> {
  if (!aiConfigured()) return null;
  const facts = [
    `Name: ${b.name}`,
    b.city && `Location: ${[b.city, b.region, b.country].filter(Boolean).join(", ")}`,
    site.title && `Website title: ${site.title}`,
    site.description && `Website summary: ${site.description}`,
    site.h1?.length && `Main headings: ${site.h1.slice(0, 4).join(" | ")}`,
    b.services?.length && `Services listed: ${b.services.join("; ")}`,
    site.text && `Homepage text: ${site.text.slice(0, 1500)}`,
    b.description && `Description: ${b.description}`,
    b.reviews?.length && `What customers wrote: ${b.reviews.slice(0, 5).map((r) => r.text.slice(0, 300)).join(" / ")}`,
  ].filter(Boolean).join("\n");
  try {
    const r = await Promise.race([
      structured<{ category: string; description: string; reach: "local" | "online" }>("You classify businesses from what we know about them (website, description, customer reviews, name) so we know what customers search for to find them. Be specific and concrete. Use only the facts given; if they say nothing about what the business does, answer with the most likely type from the name only when the name makes it obvious, otherwise \"business\".", facts, CATEGORY_SCHEMA, "low"),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("category timed out")), 20_000)),
    ]);
    const category = r.category?.trim().replace(/[."]+$/, "");
    const ok = category && !isGenericCategory(category) && category.length <= 60;
    return { category: ok ? category.charAt(0).toUpperCase() + category.slice(1) : null, description: r.description?.trim().slice(0, 300) ?? "", reach: r.reach === "online" ? "online" : "local" };
  } catch (e) {
    console.error("category inference failed", e);
    return null;
  }
}
