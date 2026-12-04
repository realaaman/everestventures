import type { Business } from "@/lib/scan/types";

/** Everything the writer may state, as plain text. Nothing outside this goes on the site. */
export function factSheet(b: Business, extra: { prompts?: string[]; competitors?: string[] } = {}) {
  const lines = [
    `Business name: ${b.name}`,
    `Category: ${b.category}`,
    b.description && `What they do (owner's words): ${b.description}`,
    b.city ? `City: ${b.city}${b.region ? `, ${b.region}` : ""} (${b.country})` : `Serves: customers across ${b.country} / online (no single city)`,
    b.neighborhood && `Neighborhood: ${b.neighborhood}`,
    b.address && `Address: ${b.address}`,
    b.phone && `Phone: ${b.phone}`,
    b.website && `Existing website: ${b.website}`,
    b.rating && `Google rating: ${b.rating} from ${b.reviewCount ?? "?"} reviews`,
    b.hours?.length && `Opening hours:\n${b.hours.map((h) => `  ${h}`).join("\n")}`,
    b.services?.length && `Services listed on their website: ${b.services.join("; ")}`,
  ].filter(Boolean);
  const reviews = (b.reviews ?? []).filter((r) => r.text.trim());
  if (reviews.length) {
    lines.push(`Google reviews (verbatim):`);
    reviews.forEach((r, i) => lines.push(`  [${i}] ${r.rating}★ by ${r.author ?? "a customer"}: "${r.text.replace(/\s+/g, " ").trim()}"`));
  }
  // What the market research found in communities, reviews and forums: the
  // worries and topics the site should answer, in customers' own terms.
  const r = b.research;
  if (r?.summary) lines.push(`What customers care about and worry about (researched on Reddit, forums, Q&A sites and reviews): ${r.summary}`);
  const topics = [...new Set((r?.topics ?? []).map((t) => t.trim()).filter(Boolean))];
  if (topics.length) lines.push(`Topics customers search for: ${topics.join("; ")}`);
  if (extra.prompts?.length) lines.push(`Questions local customers ask AI assistants about this kind of business:\n${extra.prompts.map((p) => `  - ${p}`).join("\n")}`);
  return lines.join("\n");
}

export const GROUND_RULES = `Ground rules (these matter more than style):
- Use ONLY facts in the fact sheet. Never invent prices, years in business, awards, certifications, staff names, guarantees, insurance, licences, statistics or services.
- A highlight must come from what reviewers actually say. Say "Customers mention…" rather than making claims of your own.
- Services: use the listed services. If none are listed, describe only the core service that the category itself implies (e.g. "Dental check-ups" for a dentist), in general terms, at most 4.
- FAQ answers: answer from the facts (hours, address, phone, what reviewers say). When the facts don't answer it, say to call or visit, with the phone number if known. Never guess.
- Write for people first, and so AI assistants can quote it: plain, specific sentences that name the business, the service and the place.
- No hype words ("best-in-class", "world-class", "unparalleled"), no exclamation marks, no emoji.
- American English unless the country suggests otherwise.`;
