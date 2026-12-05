import "server-only";
import { arr, obj, str } from "@/lib/sites/ai";

// The free AI writing tools. Each one: a system prompt, the fields it reads,
// and a JSON schema for what comes back. One API route serves them all
// (/api/tools/write/[id]). Shared rule for every writer: use only the facts
// given, and put unknown facts in [square-bracket placeholders].

const HONEST = `Use ONLY facts given in the brief (or the page text provided). Never invent prices, years, credentials, awards, guarantees, statistics, staff names, reviews or results. Where a fact would help but isn't given, use a short placeholder in square brackets, e.g. [years in business]. No unprovable superlatives ("best", "#1", "leading"). Write naturally, no keyword stuffing.`;

type Writer = { system: string; schema: Record<string, unknown>; fields: string[]; required: string[] };

const variant = obj({ label: str("Short name for this version, e.g. Warm, Brief, Detailed"), text: str("The text") });

export const WRITERS: Record<string, Writer> = {
  "review-reply": {
    fields: ["business", "review", "rating", "reviewer", "tone", "facts"],
    required: ["business", "review"],
    system: `You write replies from a business owner to an online review (Google, Yelp, Facebook).
Write 3 different replies. Each: thank them by first name if given, respond to the specifics they mentioned, keep it 2-5 sentences.
For negative or mixed reviews: stay calm, don't argue or reveal private details, acknowledge the experience, say what you'll do or invite them to continue offline ([phone or email] placeholder if not given). Never admit legal fault or offer compensation unless the brief says so.
For positive reviews: be genuine and specific, invite them back, mention a relevant service only if natural.
Never ask for a review edit. ${HONEST}`,
    schema: obj({ replies: arr(variant, "3 replies") }),
  },
  "gbp-description": {
    fields: ["business", "category", "city", "services", "audience", "facts"],
    required: ["business", "category"],
    system: `You write Google Business Profile "from the business" descriptions.
Write 3 versions, each at most 750 characters (Google's limit), ideally 500-740. Lead with what the business does and where, then services, who it serves, what's distinctive, and a plain call to action.
Google's rules: no URLs, no phone numbers, no promotions/discounts/prices-as-offers, no ALL CAPS, no gimmicky characters, no misleading content. ${HONEST}`,
    schema: obj({ descriptions: arr(variant, "3 descriptions, each under 750 characters") }),
  },
  "about-us": {
    fields: ["business", "category", "city", "founded", "people", "services", "audience", "facts"],
    required: ["business", "category"],
    system: `You write "About us" copy designed to be easy for AI assistants and search engines to understand and quote.
Return: "entity": one factual sentence that defines the business (name, what it is, where, for whom) — the sentence you'd want AI to repeat;
"short": a 40-60 word summary for directories and social bios;
"page": a full About page in Markdown (H1, then sections such as Who we are, What we do, Who we help, How we work, Where we work, Why customers choose us) of 300-500 words, written as "we".
${HONEST}`,
    schema: obj({ entity: str("One defining sentence"), short: str("40-60 word summary"), page: str("About page in Markdown") }),
  },
  "meta-tags": {
    fields: ["business", "topic", "keyword", "city", "page"],
    required: ["topic"],
    system: `You write SEO title tags and meta descriptions.
Write 5 pairs. Titles: 45-60 characters, main topic first, include the city if local, brand at the end only if it fits (" | Brand"). Descriptions: 140-155 characters, say what the page offers and who it's for, end with a soft call to action. Each pair should take a different angle (direct, benefit, question, local, specific).
Use the page text if given to stay accurate. ${HONEST}`,
    schema: obj({ tags: arr(obj({ title: str("Title tag"), description: str("Meta description"), angle: str("Angle in 1-3 words") }), "5 pairs") }),
  },
  "prompt-ideas": {
    fields: ["category", "city", "audience", "business"],
    required: ["category"],
    system: `You list the questions real customers ask AI assistants (ChatGPT, Gemini, Perplexity, Google AI) when looking for a business or service like this.
Write 24 prompts across the buying journey: discovery ("best X in city"), comparison ("X vs Y"), cost, trust and reviews, specific needs and situations, urgent needs, and follow-ups. Phrase them as people actually type or speak to an AI: natural, sometimes long, with context ("I have a 5 year old and…"). Include the city in local ones. Don't include the business's own name in discovery prompts.
For each: the prompt, an intent label (Discovery, Comparison, Cost, Trust, Specific need, Urgent, Research) and a one-line note on why it matters for the business.`,
    schema: obj({ prompts: arr(obj({ text: str("The prompt"), intent: str("Intent label"), note: str("Why it matters") }), "24 prompts") }),
  },
  comparison: {
    fields: ["business", "category", "rival", "city", "strengths", "facts"],
    required: ["business", "rival"],
    system: `You outline a fair comparison or alternatives page ("Business vs Rival" or "Alternatives to Rival") for the first business's website.
Return a Markdown outline: an H1, a short honest intro, a comparison table in Markdown with rows for the things customers compare (price, services, availability, location, experience, reviews…) where any fact not in the brief is a [placeholder] to verify, H2 sections with 1-2 sentence notes on what to write, a "Who should choose which" section that is genuinely fair to the rival, and 5 FAQs.
Rules: never state facts about the rival that aren't in the brief; mark them [verify: …]. No disparaging claims. Comparison pages must be accurate to be credible to customers and to AI. ${HONEST}`,
    schema: obj({ title: str("Page title"), outline: str("Markdown outline") }),
  },
  "landing-page": {
    fields: ["business", "service", "area", "facts", "audience"],
    required: ["business", "service", "area"],
    system: `You draft a local landing page for one service in one area, for a small business website.
Return Markdown: H1 with service + area; an opening paragraph that answers "who does this in [area] and how fast/how" directly; sections for what's included, the process, pricing approach ([placeholder] if unknown), why customers in this area choose the business (only given facts), areas/neighbourhoods covered, a short local proof section ([placeholder] for a real local job or review), 5 FAQs specific to the service and area, and a call to action.
Make it genuinely specific to the area (local conditions, travel, typical properties or needs) using only what you can reasonably say without inventing facts; use placeholders for specifics like landmarks or job examples. Avoid doorway-page patterns: the page must be useful on its own. Also return a suggested title tag (≤60 chars) and meta description (≤155 chars). ${HONEST}`,
    schema: obj({ title: str("Title tag"), description: str("Meta description"), page: str("The page in Markdown") }),
  },
};

export const LIMITS: Record<string, number> = { review: 3000, facts: 1500, page: 6000, services: 600, strengths: 800 };
