import type { Block, Pair } from "./types";

// Sections whose structure is the same on every platform page. The platform's
// name and its own details are passed in, so each page still reads as its own.

export const LINKS = {
  chatgpt: "[ChatGPT visibility tracker](/chatgpt-visibility-tracker)",
  perplexity: "[Perplexity visibility tracker](/perplexity-visibility-tracker)",
  gemini: "[Gemini visibility tracker](/gemini-visibility-tracker)",
  aio: "[Google AI Overviews tracker](/google-ai-overviews-tracker)",
  competitors: "[AI competitor analysis](/ai-competitor-analysis)",
  audit: "[free AI visibility audit](/free-ai-audit)",
  sample: "[sample report](/report/sample)",
  plans: "[plans](/plans)",
  tools: "[free tools](/free-tools)",
  geo: "[GEO rank tracker](/geo-rank-tracker)",
  crawlers: "[AI crawler checker](/ai-crawler-checker)",
  llms: "[llms.txt generator](/llms-txt-generator)",
  schema: "[schema markup generator](/schema-markup-generator)",
  readiness: "[AI readiness checker](/ai-readiness-checker)",
  robots: "[robots.txt generator for AI bots](/robots-txt-generator)",
  brand: "[“Is my business on ChatGPT?” check](/is-my-business-on-chatgpt)",
  aioCheck: "[AI Overview checker](/ai-overview-checker)",
  faq: "[AI FAQ generator](/ai-faq-generator)",
  prompts: "[customer prompt ideas generator](/ai-prompt-ideas-generator)",
  reviewReply: "[review reply generator](/review-reply-generator)",
  gbp: "[Google Business Profile description generator](/google-business-profile-description-generator)",
  about: "[About us generator](/about-us-generator)",
  meta: "[meta title and description generator](/meta-title-description-generator)",
  comparison: "[comparison page generator](/comparison-page-generator)",
  landing: "[local landing page generator](/local-landing-page-generator)",
  reviewKit: "[review request kit](/review-request-generator)",
  rating: "[review rating calculator](/review-rating-calculator)",
  bots: "[AI crawler directory](/ai-bots)",
  gbpAudit: "[Google Business Profile audit](/google-business-profile-audit)",
  nap: "[NAP consistency checker](/nap-consistency-checker)",
  accuracy: "[AI hallucination checker](/ai-hallucination-checker)",
  sentiment: "[AI brand sentiment checker](/ai-brand-sentiment-checker)",
  sources: "[AI citation source finder](/ai-citation-source-finder)",
  sov: "[AI share of voice calculator](/ai-share-of-voice-calculator)",
  glossary: "[GEO glossary](/geo-glossary)",
};

/** "How does the tracker work": five steps, with the platform-specific middle step. */
export function workSteps(name: string, askStep: string): Block[] {
  return [
    { p: `Behind the form is the same scan our paying customers use, pointed at ${name}. It runs in five stages and takes a few minutes.` },
    {
      steps: [
        ["Read your website", "We read your homepage and key pages to learn what you sell, who you sell to and where you work."],
        ["Confirm the business", "You check what we found and fix anything wrong, so the questions match your real business, not a guess."],
        ["Write customer questions", "We research how people actually ask about businesses like yours, then write questions that sound like them: “near me” searches, comparisons, price and trust questions."],
        [`Ask ${name}`, askStep],
        ["Score and explain", "Every answer is checked for your name, your position, the competitors named and the sources used. You get a score, the evidence behind it and a ranked list of fixes."],
      ],
    },
  ];
}

/** "Core features" cards, with one or two platform-specific entries up front. */
export function features(name: string, own: Pair[]): Block[] {
  return [
    {
      cards: [
        ...own,
        ["Visibility score, 0–100", `One number for how visible you are in ${name}, built from how often you’re named, recommended and cited.`],
        ["Answer-by-answer evidence", "Every question, every answer, and why it counted for or against you. Nothing is a black box."],
        ["Competitor share of voice", "Who gets named instead of you, how often, and on which questions."],
        ["Source map", "The websites behind the answers, and which of them mention you."],
        ["Ranked fix list", "What to change first, ordered by how much it should help and how hard it is."],
        ["Shareable report", `A clean report you can send to a partner or client. See the ${LINKS.sample}.`],
      ],
    },
  ];
}

/** "How Visibloom helps": what happens after the free check. */
export function visibloomHelps(name: string, focus: string): Block[] {
  return [
    { p: `The free check tells you where you stand in ${name}. Visibloom is built to move that number, not just report it. ${focus}` },
    {
      cards: [
        ["A weekly report", "Every Monday you get what changed across the AI platforms: new mentions, lost ones, and competitors on the move."],
        ["Pages written for you", "We draft service, location and FAQ pages aimed at the questions you’re missing. Nothing goes live until you approve it."],
        ["Review reply drafts", "Thoughtful replies to your reviews, ready to copy and post, because fresh, answered reviews are a trust signal AI picks up."],
        ["A review-built website", "If your site is thin, we build a structured one-page site from your real reviews that AI can read and quote."],
      ],
    },
    { p: `Every plan starts with the same free check. When you want tracking and fixes, see the ${LINKS.plans}.` },
    { cta: "Start with a free check" },
  ];
}

export const COMPARE_HEAD = ["", "Traditional SEO", "Generative engine optimization (GEO)"];
