import type { NextRequest } from "next/server";
import { InsufficientCredits, spendCredits } from "@/lib/billing/credits";
import { CREDIT_COSTS } from "@/lib/billing/plans";
import { aiConfigured, arr, obj, str, structured } from "@/lib/sites/ai";
import { json, siteAccess } from "@/lib/sites/access";
import { applyContentEdit } from "@/lib/sites/edit";
import { GROUND_RULES, factSheet } from "@/lib/sites/facts";
import { SECTION_LABELS, isSectionId } from "@/lib/sites/sections";
import { locationFacts } from "@/lib/sites/store";
import type { SiteContent } from "@/lib/sites/types";

export const maxDuration = 120;
type Params = { params: Promise<{ id: string }> };

// The studio's AI editor: the client says what to change, in their own words,
// and gets back a revised draft. Nothing is saved here: the studio shows the
// change, and the client keeps or undoes it.

const SCHEMA = obj({
  summary: str("One short sentence telling the owner what you changed, e.g. 'Made the headline shorter and added a teeth-whitening service.'"),
  tagline: str("3-6 words"),
  headline: str("Hero headline, max 10 words"),
  subheadline: str("One or two sentences"),
  cta: str("Main button label, 2-4 words"),
  about: arr(str("A paragraph"), "1-3 short paragraphs"),
  highlights: arr(obj({ title: str("2-5 words"), body: str("1-2 sentences") }), "Up to 4 reasons customers choose them"),
  services: arr(obj({ name: str("Service name"), description: str("One plain sentence") }), "Up to 12 services"),
  faqs: arr(obj({ q: str("Question"), a: str("2-3 sentence answer") }), "Up to 12 FAQs"),
  areas: arr(str("Place name"), "Places they serve"),
  seo: obj({ title: str("Under 60 characters"), description: str("Under 155 characters") }),
  titles: arr(obj({ section: { type: "string", enum: Object.keys(SECTION_LABELS).filter((k) => k !== "hero") }, title: str("Section heading") }), "Custom section headings. Return the current ones, changed only if asked."),
});

type Out = Pick<SiteContent, "tagline" | "headline" | "subheadline" | "cta" | "about" | "highlights" | "services" | "faqs" | "areas" | "seo"> & {
  summary: string;
  titles: { section: string; title: string }[];
};

const SYSTEM = `You are the editor inside a website builder for a local business. The owner tells you what to change; you return the whole editable copy with their change made and everything else exactly as it was.
${GROUND_RULES}
- Facts the owner states in their instruction (a new service, a price, a policy) are true: you may use them.
- Change only what the instruction asks for. Copy every other field back character for character.
- If the instruction names a section, touch only that section's fields.
- Review quotes are not yours to edit; they are not in this copy.
- If the owner asks for something you must not do (invent awards, fake reviews, claims not in the facts), make the closest honest change and say so in the summary.`;

export async function POST(req: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  if (!aiConfigured()) return json({ error: "The AI writer isn't switched on yet (ANTHROPIC_API_KEY is missing)." }, 503);
  const body = (await req.json().catch(() => ({}))) as { instruction?: unknown; section?: unknown; content?: unknown };
  const instruction = typeof body.instruction === "string" ? body.instruction.trim().slice(0, 800) : "";
  if (instruction.length < 3) return json({ error: "Tell the AI what to change." }, 400);
  const section = isSectionId(body.section) || body.section === "hero" ? (body.section as keyof typeof SECTION_LABELS) : null;

  // Work from the studio's unsaved draft, cleaned the same way a save would be.
  const draft = body.content && typeof body.content === "object" ? applyContentEdit(acc.site.content, body.content as Record<string, unknown>) : acc.site.content;

  try {
    await spendCredits(acc.site.org_id, CREDIT_COSTS.aiEdit, "ai_edit", `ai_edit:${acc.site.id}:${Date.now()}`);
  } catch (e) {
    if (e instanceof InsufficientCredits) return json({ error: e.message, needCredits: true, buyUrl: "/dashboard?view=billing" }, 402);
    throw e;
  }

  const facts = await locationFacts(acc.site.location_id).catch(() => null);
  const sheet = facts ? factSheet(facts.business) : factsFromSite(draft);
  const current = {
    tagline: draft.tagline,
    headline: draft.headline,
    subheadline: draft.subheadline,
    cta: draft.cta,
    about: draft.about,
    highlights: draft.highlights,
    services: draft.services,
    faqs: draft.faqs,
    areas: draft.areas,
    seo: draft.seo,
    titles: Object.entries(draft.layout?.titles ?? {}).map(([section, title]) => ({ section, title })),
  };
  const where = section ? `\nThe owner is editing the "${SECTION_LABELS[section].name}" section.` : "";
  try {
    const out = await structured<Out>(
      SYSTEM,
      `FACT SHEET\n${sheet}\n\nCURRENT COPY (JSON)\n${JSON.stringify(current)}\n${where}\nOWNER'S INSTRUCTION\n${instruction}`,
      SCHEMA,
      "low",
    );
    const titles = Object.fromEntries(out.titles.filter((t) => isSectionId(t.section) && t.title.trim()).map((t) => [t.section, t.title]));
    const content = applyContentEdit(draft, { ...out, layout: { titles } });
    return json({ content, summary: out.summary });
  } catch (e) {
    console.error("studio ai edit failed", e);
    return json({ error: "The AI couldn’t make that change just now. Try again, or word it differently." }, 502);
  }
}

function factsFromSite(c: SiteContent) {
  return [
    `Business name: ${c.name}`,
    `Category: ${c.category}`,
    c.city && `City: ${c.city}${c.region ? `, ${c.region}` : ""}`,
    c.address && `Address: ${c.address}`,
    c.phone && `Phone: ${c.phone}`,
    c.rating && `Google rating: ${c.rating} from ${c.reviewCount ?? "?"} reviews`,
    c.hours?.length && `Opening hours: ${c.hours.join("; ")}`,
    c.reviews.length && `Google reviews (verbatim excerpts):\n${c.reviews.map((r) => `  ${r.rating}★: "${r.quote}"`).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n");
}
