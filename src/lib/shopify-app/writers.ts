import "server-only";
import { IntegrationError } from "@/lib/integrations/http";
import { aiConfigured, arr, obj, str, structured } from "@/lib/sites/ai";
import { ICONS, cleanContent, type PageContent, type ProductSnap } from "./page-content";

const FACT_RULES = `Rules you must follow:
- Use only facts in the product data. Never invent materials, sizes, certifications, awards, numbers, results, guarantees, shipping times or prices.
- No reviews, ratings, testimonials, customer counts or quotes: none were given to you.
- No fake urgency or scarcity ("only 3 left", "sale ends tonight") and no discounts.
- If the product data is thin, write clear, general benefit copy rather than specific claims.
- Write in the same language as the product data. Plain words, short sentences, no emojis, no ALL CAPS.
- Answer-first sentences that an AI assistant could quote: say what it is, who it's for and why it's good.`;

function productBrief(p: ProductSnap, notes: string) {
  const variants = p.variants.slice(0, 12).map((v) => `${v.title} (${v.price} ${p.currency}${v.available ? "" : ", sold out"})`);
  return [
    `Product: ${p.title}`,
    p.vendor && `Brand: ${p.vendor}`,
    p.productType && `Type: ${p.productType}`,
    variants.length && `Variants: ${variants.join("; ")}`,
    `Description:\n${p.description || "(no description)"}`,
    notes && `The merchant's notes (audience, tone, angle; use as guidance, not as facts to state): ${notes}`,
  ]
    .filter(Boolean)
    .join("\n");
}

const PAGE_SCHEMA = obj({
  eyebrow: str("2-4 words above the headline, e.g. the product type or brand"),
  headline: str("The main promise, under 70 characters"),
  subheadline: str("One or two sentences: what it is and who it's for, under 200 characters"),
  cta: str("Buy button label, 2-4 words, e.g. 'Add to cart'"),
  highlights: arr(
    obj({ icon: { type: "string", enum: [...ICONS], description: "The icon that fits best" }, title: str("3-6 words"), body: str("One sentence, under 180 characters") }),
    "3 to 6 key benefits drawn from the product data",
  ),
  story: obj({ title: str("Section title, under 60 characters"), body: str("A short paragraph (2-4 sentences) on why this product is worth it") }),
  specs: arr(obj({ label: str("e.g. Material, Size, Brand"), value: str("Only values stated in the product data") }), "0 to 10 facts stated in the product data; empty if none"),
  faq: arr(obj({ q: str("A question a shopper or AI assistant would ask"), a: str("A direct answer using only the product data") }), "3 to 6 questions that the product data can answer"),
  closing: obj({ title: str("Closing call to action, under 60 characters"), body: str("One sentence") }),
  metaDescription: str("Search snippet, 120-155 characters"),
});

/** AI-written landing page copy for one product. */
export async function writePage(p: ProductSnap, notes: string): Promise<PageContent> {
  if (!aiConfigured()) throw new IntegrationError("AI writing isn’t switched on yet. Please try again later.");
  const raw = await structured<unknown>(
    `You write high-converting, honest product landing pages for Shopify stores, built so AI assistants and search engines can understand and recommend the product.\n${FACT_RULES}`,
    productBrief(p, notes.slice(0, 500)),
    PAGE_SCHEMA,
    "medium",
  );
  return cleanContent(raw);
}

const SEO_SCHEMA = obj({
  title: str("Search title, 30-60 characters: product name plus its main benefit or type"),
  description: str("Meta description, 120-155 characters: what it is, who it's for, one concrete reason to buy"),
  why: str("One sentence for the merchant on why this is better than what they have"),
});

/** AI-suggested search title and meta description for one product. */
export async function writeSeo(p: ProductSnap & { seoTitle: string; seoDescription: string }) {
  if (!aiConfigured()) throw new IntegrationError("AI writing isn’t switched on yet. Please try again later.");
  const out = await structured<{ title: string; description: string; why: string }>(
    `You write search titles and meta descriptions for Shopify products, so Google and AI assistants describe them accurately. No keyword stuffing; natural wording.\n${FACT_RULES}`,
    `${productBrief(p, "")}\nCurrent search title: ${p.seoTitle || "(none)"}\nCurrent meta description: ${p.seoDescription || "(none)"}`,
    SEO_SCHEMA,
    "low",
  );
  const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
  return { title: clip(out.title, 70), description: clip(out.description, 160), why: clip(out.why, 240) };
}
