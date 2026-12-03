import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { aiConfigured, arr, obj, str, structured } from "@/lib/sites/ai";
import { buildPrompts } from "./prompts";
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
- Never include the business's own name or website. No numbering, no quotes around the text.`;

export async function writePrompts(b: Business, max = 10): Promise<Prompt[]> {
  const fallback = buildPrompts(b, max);
  if (!aiConfigured()) return fallback;
  const facts = [
    `Business: ${b.name}`,
    `Category: ${b.category}`,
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
  return [...rows].sort((a, b) => a.position - b.position).map((p) => ({ text: p.text, intent: p.intent ?? "recommend", weight: p.demand_weight }));
}
