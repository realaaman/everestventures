import type { Business } from "../types";

/**
 * The consumer apps (ChatGPT, Gemini, Perplexity) answer "best dentist in
 * Austin?" with named recommendations. Their raw APIs, with no system prompt,
 * often ask clarifying questions instead, which would score as "not named"
 * for everyone. This instruction asks for the app's behaviour: answer directly,
 * from a web search, for someone in the business's area. It names no business
 * and doesn't favour anyone.
 */
export function answerStyle(b: Business) {
  const where = b.city ? [b.city, b.region, b.country].filter(Boolean).join(", ") : (b.searchCountry ?? b.country);
  return [
    `The user is located in ${where}.`,
    ...(b.language && b.language !== "English" ? [`Answer in ${b.language}.`] : []),
    "Search the web and answer the question directly, the way you would in the consumer app.",
    "When the user asks for local businesses, recommend specific named businesses.",
    "If details are missing, make sensible assumptions instead of asking follow-up questions.",
  ].join(" ");
}
