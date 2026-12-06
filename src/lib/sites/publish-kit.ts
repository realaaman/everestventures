import "server-only";
import { aiConfigured, arr, obj, str, structured } from "./ai";
import type { TopicPage } from "./types";

// Where and how a client publishes an approved page. The client posts each item
// themselves, from their own accounts. Nothing here posts on their behalf.

export type KitItem = {
  platform: string;
  where: string; // the place to publish it, and what to check first
  text: string; // ready-to-post text, written for this platform only
  disclosure: string; // how the post says who wrote it
};

export type PublishKit = { items: KitItem[] };

const PLATFORMS = ["Your website", "Google Business Profile", "LinkedIn", "Facebook", "Reddit", "Quora"];

const KIT_SCHEMA = obj({
  items: arr(
    obj({
      platform: str("One of: " + PLATFORMS.join(", ")),
      where: str("Exactly where to publish this on that platform, plus one check to run first. For Reddit: suggest 2-3 subreddit types to look for and remind the owner to read the rules. For Quora: suggest the kind of question to answer, and do not invent a question that nobody asks."),
      text: str("The ready-to-post text for this platform. Different wording on every platform, never a copy. Answer the question first, then the detail. Keep it within the platform's norms: a short post for LinkedIn and Facebook, a plain helpful answer for Reddit and Quora, a summary with a link for Google Business Profile, the page itself for your website."),
      disclosure: str("One short line saying who is posting, for example: 'Posted by the team at [business].'"),
    }),
    "One item per platform, in the order listed",
  ),
});

const SYSTEM = `You prepare posts for a local business to publish on its own accounts. Each post answers one customer question, using only the page you are given.
Rules you must follow:
- Write every platform's text differently. Never paste the same text twice.
- Every post says who it's from. Never write as a customer, never invent reviews or results, never use fake personas.
- Don't drop links into Reddit or Quora posts as the main content. A link is allowed only where it helps, and the answer must stand on its own without it.
- Keep claims to what the page says. Don't add prices, awards or statistics.
- Remind the owner in 'where' to read each community's rules before posting.`;

export async function publishKit(page: TopicPage, business: { name: string; city: string; url: string | null }): Promise<PublishKit | null> {
  if (!aiConfigured()) return null;
  const user = `Business: ${business.name}${business.city ? `, ${business.city}` : ""}
Website page for this question: ${business.url ? `${business.url.replace(/\/$/, "")}/${page.slug}` : `(not yet live: use "your website" for later)`}

Page title: ${page.title}
Short answer: ${page.answer}
Sections:
${page.sections.map((s) => `- ${s.heading}: ${s.body}`).join("\n")}
FAQs:
${page.faqs.map((f) => `- ${f.q} ${f.a}`).join("\n")}`;
  return structured<PublishKit>(SYSTEM, user, KIT_SCHEMA, "low");
}
