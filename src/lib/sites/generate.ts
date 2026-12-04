import "server-only";
import type { Business } from "@/lib/scan/types";
import { aiConfigured, arr, obj, str, structured } from "./ai";
import { GROUND_RULES, factSheet } from "./facts";
import type { ReviewPick, SiteContent } from "./types";

type Draft = Pick<SiteContent, "tagline" | "headline" | "subheadline" | "about" | "highlights" | "services" | "faqs" | "areas" | "cta" | "seo"> & {
  reviewPicks: { index: number; quote: string }[];
};

const SCHEMA = obj({
  tagline: str("3-6 words, e.g. 'Family dentistry in South Congress'"),
  headline: str("Hero headline, max 9 words. Specific to this business and place, grounded in what reviewers praise."),
  subheadline: str("One or two sentences: what they do, where, and the strongest thing reviewers say."),
  about: arr(str("A paragraph"), "2 short paragraphs about the business, only from the facts"),
  highlights: arr(obj({ title: str("2-5 words"), body: str("1-2 sentences, citing what customers mention") }), "3 reasons customers choose them, each grounded in the reviews"),
  services: arr(obj({ name: str("Service name"), description: str("One plain sentence") }), "3-6 services"),
  faqs: arr(obj({ q: str("A question a local customer would ask"), a: str("2-3 sentence answer from the facts only") }), "6 FAQs, drawn from the customer questions and the facts"),
  areas: arr(str("A place name"), "Neighborhood and city they serve, only places in the fact sheet"),
  cta: str("Primary button label, 2-3 words, e.g. 'Book a visit' or 'Call now'"),
  seo: obj({ title: str("Under 60 characters: name, service, city"), description: str("Under 155 characters") }),
  reviewPicks: arr(
    obj({ index: { type: "integer", description: "Review number from the fact sheet" }, quote: str("An EXACT, unedited excerpt (one or two full sentences) copied character for character from that review") }),
    "Up to 5 of the strongest reviews to feature, best first",
  ),
});

const SYSTEM = `You write one-page websites for local businesses, built from their real Google reviews. The site must read as premium and specific, and it must be true.
${GROUND_RULES}
- Review quotes are copied exactly. Do not fix spelling, shorten mid-sentence or merge reviews.
- Build the page around the research: the headline, about, highlights and FAQs should speak to the worries and topics customers have, using the words they search with. Answer those worries only with the business's facts and reviews.`;

export async function writeSite(b: Business, prompts: string[]): Promise<Omit<SiteContent, "pages" | "showPhotos">> {
  let draft: Draft | null = null;
  let generatedBy: SiteContent["generatedBy"] = "basic";
  if (aiConfigured()) {
    try {
      draft = await structured<Draft>(SYSTEM, `Write the website for this business.\n\n${factSheet(b, { prompts })}`, SCHEMA, "medium");
      generatedBy = "ai";
    } catch (e) {
      console.error("site writer failed, using basic copy", e);
    }
  }
  draft ??= basicDraft(b, prompts);
  return {
    name: b.name,
    category: b.category,
    tagline: draft.tagline,
    headline: draft.headline,
    subheadline: draft.subheadline,
    about: draft.about.filter(Boolean).slice(0, 3),
    highlights: draft.highlights.slice(0, 3),
    services: draft.services.slice(0, 6),
    faqs: draft.faqs.slice(0, 8),
    areas: draft.areas.slice(0, 6),
    cta: draft.cta,
    seo: { title: draft.seo.title.slice(0, 70), description: draft.seo.description.slice(0, 170) },
    reviews: pickReviews(b, draft.reviewPicks),
    phone: b.phone,
    address: b.address,
    city: b.city,
    region: b.region,
    country: b.country,
    lat: b.lat,
    lng: b.lng,
    hours: b.hours,
    rating: b.rating,
    reviewCount: b.reviewCount,
    website: b.website,
    placeId: b.placeId,
    generatedBy,
    generatedAt: new Date().toISOString(),
  };
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** Featured quotes: the writer's excerpt only if it really is in the review; otherwise our own cut. */
export function pickReviews(b: Business, picks: { index: number; quote: string }[]): ReviewPick[] {
  const reviews = (b.reviews ?? []).filter((r) => r.text.trim() && r.rating >= 4);
  const all = b.reviews ?? [];
  const out: ReviewPick[] = [];
  const used = new Set<number>();
  for (const p of picks) {
    const r = all[p.index];
    if (!r || used.has(p.index) || r.rating < 4 || !r.text.trim()) continue;
    const full = squash(r.text);
    const q = squash(p.quote).replace(/^["“]|["”]$/g, "");
    out.push({ author: r.author, rating: r.rating, quote: q.length >= 20 && full.includes(q) ? q : excerpt(full) });
    used.add(p.index);
  }
  for (const r of reviews) {
    if (out.length >= 5) break;
    const i = all.indexOf(r);
    if (used.has(i)) continue;
    out.push({ author: r.author, rating: r.rating, quote: excerpt(squash(r.text)) });
    used.add(i);
  }
  return out.slice(0, 5);
}

/** Whole sentences from the start of a review, up to ~260 characters. */
export function excerpt(text: string, max = 260) {
  if (text.length <= max) return text;
  const sentences = text.match(/[^.!?]+[.!?]+["”)]?\s*/g) ?? [text];
  let out = "";
  for (const s of sentences) {
    if ((out + s).length > max) break;
    out += s;
  }
  return out.trim() || `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Copy without the AI writer: plain, true, and still decent. */
export function basicDraft(b: Business, prompts: string[]): Draft {
  const place = [b.neighborhood, b.city].filter(Boolean).join(", ") || "nationwide";
  const inCity = b.city ? ` in ${b.city}` : "";
  const cat = b.category.toLowerCase();
  const rated = b.rating && b.reviewCount ? `Rated ${b.rating} from ${b.reviewCount} Google reviews.` : "";
  const services = (b.services?.length ? b.services : [b.category]).slice(0, 6).map((s) => ({
    name: s,
    description: `${s} from ${b.name}${inCity}.`,
  }));
  const call = b.phone ? `call us on ${b.phone}` : "get in touch";
  const faqs = [
    b.hours?.length && { q: `When is ${b.name} open?`, a: `Our hours are: ${b.hours.join("; ")}.` },
    b.address && { q: `Where is ${b.name}?`, a: `We're at ${b.address}.` },
    { q: `How do I book with ${b.name}?`, a: `The quickest way is to ${call}.` },
    ...prompts.slice(0, 3).map((p) => ({ q: p.replace(/^./, (c) => c.toUpperCase()).replace(/\??$/, "?"), a: `${b.name} is a ${cat} in ${place}. ${rated} To ask about your situation, ${call}.`.replace(/\s+/g, " ") })),
  ].filter(Boolean) as { q: string; a: string }[];
  return {
    tagline: `${b.category} in ${place}`,
    headline: `${b.name}, ${place}`,
    subheadline: `${b.category}${b.city ? ` serving ${b.city}${b.region ? `, ${b.region}` : ""}` : ""}. ${rated}`.trim(),
    about: [`${b.name} is a ${cat} in ${place}.${b.address ? ` You'll find us at ${b.address}.` : ""}`, rated && `Customers have rated us ${b.rating} out of 5 on Google.`].filter(Boolean) as string[],
    highlights: [
      b.rating ? { title: `${b.rating}★ on Google`, body: `${b.reviewCount ?? "Many"} customers have reviewed us on Google.` } : null,
      b.city ? { title: `Local to ${b.neighborhood ?? b.city}`, body: `Based in ${place}${b.address ? `, at ${b.address}` : ""}.` } : null,
      b.phone ? { title: "Easy to reach", body: `Call ${b.phone} and talk to us directly.` } : null,
    ].filter(Boolean) as { title: string; body: string }[],
    services,
    faqs,
    areas: [b.neighborhood, b.city].filter(Boolean) as string[],
    cta: b.phone ? "Call now" : "Get in touch",
    seo: { title: `${b.name} · ${b.category}${inCity}`, description: `${b.name} is a ${cat} in ${place}. ${rated}`.trim().slice(0, 155) },
    reviewPicks: [],
  };
}

const RESERVED = new Set(["www", "app", "api", "admin", "mail", "smtp", "dashboard", "login", "help", "support", "status", "blog", "docs", "visibloom", "static", "assets", "cdn"]);

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export function validSlug(s: string) {
  return /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(s) && !RESERVED.has(s) && !s.includes("--");
}
