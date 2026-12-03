// The promotion shown beside sign-in. Edit this file to run a campaign.
// A `code` is only shown when checkout can actually apply it; leave it empty
// until then, so nobody is promised a discount they can't get.

export type Promo = {
  badge: string;          // small pill, e.g. "Free for new businesses"
  headline: string;       // big line; the part in `highlight` gets the orange marker
  highlight: string;
  sub: string;
  code?: string;          // promo code to copy (only once checkout honors it)
  codeNote?: string;
  endsAt?: string;        // ISO date: shows a live countdown until then
};

export const PROMO: Promo = {
  badge: "Free AI visibility report",
  headline: "Be the business AI recommends",
  highlight: "AI recommends",
  sub: "See exactly what ChatGPT, Gemini, Perplexity and Google’s AI say when customers ask for a business like yours. Then we fix it.",
  code: process.env.NEXT_PUBLIC_PROMO_CODE || undefined,
  codeNote: process.env.NEXT_PUBLIC_PROMO_NOTE || undefined,
  endsAt: process.env.NEXT_PUBLIC_PROMO_ENDS || undefined,
};
