import "server-only";
import { obj, str, structured } from "@/lib/sites/ai";
import type { Business } from "@/lib/scan/types";

const SYSTEM = `You write the owner's public reply to one Google review of their business.
- Sound like the owner: warm, plain, specific to what the reviewer said. 2-4 short sentences.
- Thank them and mention one detail from their review. For a low rating, apologise without arguing, and invite them to get in touch directly to put it right.
- Mention the business name once, and naturally the service they used, so AI and search can tell what the business does. No keyword stuffing.
- Never invent facts, offers, discounts, staff names or promises the business has not made. Never ask for a better rating.
- No emojis, no hashtags, no sign-off with a made-up name.`;

/** A draft reply the owner reviews, edits and posts on Google themselves. */
export async function draftReply(b: Business, review: { rating: number; text: string; author?: string }) {
  const user = [
    `Business: ${b.name} (${b.category}${b.city ? `, ${b.city}` : ""})`,
    b.services?.length ? `Services: ${b.services.join(", ")}` : "",
    b.phone ? `Phone: ${b.phone}` : "",
    `Review by ${review.author || "a customer"}, ${review.rating} out of 5 stars:`,
    review.text.slice(0, 2000),
  ]
    .filter(Boolean)
    .join("\n");
  const out = await structured<{ reply: string }>(SYSTEM, user, obj({ reply: str("The reply, ready to paste") }), "low");
  return out.reply.trim();
}
