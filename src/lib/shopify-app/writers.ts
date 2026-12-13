import "server-only";
import { IntegrationError } from "@/lib/integrations/http";
import { aiConfigured, arr, obj, str, structured } from "@/lib/sites/ai";
import { ICONS, cleanContent, type PageContent, type ProductSnap, type Template } from "./page-content";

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

const TEMPLATE_GUIDE: Record<Template, string> = {
  showcase: "Format: a bold landing page. Headline is a short, vivid promise (not the product name). Highlights are the key benefits.",
  product: "Format: a product page. Headline is the product's name with a short descriptor if useful. Subheadline is a crisp 1-2 sentence summary. Highlights are scannable selling points (3-5). Specs carry the concrete facts.",
  advertorial:
    "Format: an editorial-style article that leads to the product. Headline reads like an article title about the shopper's problem or desire. Subheadline is the article's opening hook. Story body is 3-4 sentences that tell the story. Highlights are the article's sections (3-5), each a reason with a short paragraph.",
  listicle:
    "Format: a numbered list article. Headline says how many reasons and is specific, e.g. '5 reasons hikers switch to the Thermo Bottle', using exactly the number of highlights you write (4-6). Each highlight is one reason with a one-sentence explanation.",
};

/** AI-written landing page copy for one product, shaped for the chosen template. */
export async function writePage(p: ProductSnap, notes: string, template: Template = "showcase"): Promise<PageContent> {
  if (!aiConfigured()) throw new IntegrationError("AI writing isn’t switched on yet. Please try again later.");
  const raw = await structured<unknown>(
    `You write high-converting, honest product pages for Shopify stores, built so AI assistants and search engines can understand and recommend the product.\n${TEMPLATE_GUIDE[template]}\n${FACT_RULES}`,
    productBrief(p, notes.slice(0, 500)),
    PAGE_SCHEMA,
    "medium",
  );
  return cleanContent(raw);
}

/** Rewrite one piece of text the merchant clicked, following their instruction. */
export async function rewriteField(p: ProductSnap, content: PageContent, path: string, current: string, instruction: string, maxLen: number): Promise<string> {
  if (!aiConfigured()) throw new IntegrationError("AI writing isn’t switched on yet. Please try again later.");
  const out = await structured<{ text: string }>(
    `You edit one piece of text on a Shopify product page, exactly as the merchant asks. Keep it under ${maxLen} characters. Return only the new text for that one piece.\n${FACT_RULES}`,
    `${productBrief(p, "")}\n\nThe page headline: ${content.headline}\nThe piece being edited (${path}): ${current || "(empty)"}\nThe merchant's instruction: ${instruction}`,
    obj({ text: str("The rewritten text") }),
    "low",
  );
  return typeof out.text === "string" ? out.text.replace(/\s+/g, " ").trim().slice(0, maxLen) : current;
}

/** Apply a free-form change to the whole page ("make it more playful", "add a question about sizing"). */
export async function editPage(p: ProductSnap, content: PageContent, instruction: string, template: Template): Promise<PageContent> {
  if (!aiConfigured()) throw new IntegrationError("AI writing isn’t switched on yet. Please try again later.");
  const raw = await structured<unknown>(
    `You edit a Shopify product page's copy, exactly as the merchant asks. Change only what the instruction calls for; keep everything else word for word. Return the whole page.\n${TEMPLATE_GUIDE[template]}\n${FACT_RULES}`,
    `${productBrief(p, "")}\n\nThe page now (JSON):\n${JSON.stringify(content)}\n\nThe merchant's instruction: ${instruction}`,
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

/** Alt text for product images: the AI looks at each image. Returns one line per image, in order. */
export async function writeAltText(product: { title: string; productType: string }, imageUrls: string[]): Promise<string[]> {
  if (!aiConfigured()) throw new IntegrationError("AI writing isn’t switched on yet. Please try again later.");
  const urls = imageUrls.slice(0, 10).map((u) => {
    try {
      const x = new URL(u);
      x.searchParams.set("width", "800");
      return x.toString();
    } catch {
      return u;
    }
  });
  const out = await structured<{ alts: string[] }>(
    `You write image alt text for a Shopify store, for shoppers using screen readers and for search engines and AI assistants.
Describe what is actually visible in each image: the product, its colour, angle or setting. Start with the product name when it helps.
Under 125 characters each. No "image of" or "picture of". No claims that aren't visible. Same language as the product name.`,
    `Product: ${product.title}${product.productType ? ` (${product.productType})` : ""}\nThere are ${urls.length} images above, in order. Write one alt text per image, in the same order.`,
    obj({ alts: arr(str("Alt text for one image"), "Exactly one per image, in order") }),
    "low",
    undefined,
    urls,
  );
  return urls.map((_, i) => (typeof out.alts?.[i] === "string" ? out.alts[i].replace(/\s+/g, " ").trim().slice(0, 125) : ""));
}
