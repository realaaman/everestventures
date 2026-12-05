// "Visibloom vs X" comparison pages at /compare/[slug].
// Competitor facts come from each company's own website, pricing page or docs, checked on COMPARE_CHECKED.
// Where a fact could not be confirmed it is not stated. Keep it fair: say what they do well.

export const COMPARE_CHECKED = "2026-12-05";
export const COMPARE_CHECKED_LABEL = "December 2026";

/** Visibloom's own side of every table. Keep in step with src/lib/billing/plans.ts and the scan engines. */
export const VISIBLOOM = {
  price: "From $49/mo (Starter), $99 Pro, $249 Growth",
  trial: "Free AI visibility scan, no card. 7-day free trial on paid plans",
  engines: "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude",
  site: "Yes: builds a website from your Google reviews, with schema AI can read",
  content: "Yes: SEO articles written and published for you (15 a month on Starter)",
  reviews: "Yes: AI review replies, review link and QR code, Google Business Profile fixes",
  publishing: "WordPress, WooCommerce and Shopify",
  guarantee: "90-day money-back guarantee",
  bestFor: "A single local business (or an agency) that wants the fixes done, not just a report",
};

export type Competitor = {
  slug: string;
  name: string;
  url: string;
  /** One line on what the product is, in our words. */
  what: string;
  price: string;
  trial: string;
  engines: string;
  site: string;
  content: string;
  reviews: string;
  bestFor: string;
  /** What they genuinely do well. */
  strengths: string[];
  /** Where Visibloom is different. */
  differences: string[];
  chooseThem: string[];
  chooseUs: string[];
  takeaways: string[];
  faq: [string, string][];
  sources: [string, string][];
};

const NOT_LISTED = "Not listed on their website";

export const COMPETITORS: Competitor[] = [
  {
    slug: "wellows",
    name: "Wellows",
    url: "https://wellows.com",
    what: "an AI search visibility platform that tracks brand mentions across AI engines, finds citations you are missing and helps you win them through outreach and content",
    price: "From $29/mo (Basic), with Standard, Growth and Scale tiers up to $497/mo",
    trial: "7-day trial",
    engines: "ChatGPT, Gemini, Perplexity, Google AI Overviews and AI Mode",
    site: NOT_LISTED,
    content: "AI writing agent for citation-ready content and content briefs",
    reviews: NOT_LISTED,
    bestFor: "Marketing teams and agencies running AI visibility and outreach programs for brands",
    strengths: [
      "Finds “implicit” wins: answers where AI mentions competitors or uses your content without crediting you.",
      "Outreach built in: it surfaces the pages AI is citing in your space, with contact details, so you can pitch for a mention.",
      "Content opportunities come with a suggested title, intent and estimated citations.",
    ],
    differences: [
      "Visibloom builds a full website for a local business from its Google reviews, with schema AI can read. Wellows does not list a website builder.",
      "Visibloom works on the local signals AI uses to recommend nearby businesses: Google Business Profile fixes, review replies, review requests and answer pages for real customer questions.",
      "Visibloom is built to be run by a single business owner in a few minutes a week; Wellows is aimed more at brands and marketing teams.",
    ],
    chooseThem: [
      "You are a brand or SaaS company and AI citations from publishers and listicles matter most.",
      "You have someone to run outreach campaigns to the sites AI cites.",
    ],
    chooseUs: [
      "You run a local business (dentist, plumber, salon, law firm…) and want customers who ask AI for “the best near me”.",
      "You want the fixes done for you: website, pages, reviews and Google profile, not just a dashboard.",
      "You want to see your own AI visibility for free before paying anything.",
    ],
    takeaways: [
      "Wellows is strongest at finding missing AI citations and running outreach to win them.",
      "Visibloom is built for local businesses: it fixes the website, reviews and Google profile AI looks at.",
      "Both start under $50 a month; Visibloom adds a free scan with no card and a 90-day money-back guarantee.",
    ],
    faq: [
      ["Is Visibloom a Wellows alternative?", "Yes, for local businesses. Both track how AI engines talk about you. Wellows leans on citation outreach for brands; Visibloom fixes the things AI checks for local businesses, such as your website, reviews and Google Business Profile, and builds pages that answer customer questions."],
      ["Which is cheaper, Visibloom or Wellows?", "Wellows lists plans from $29 a month and Visibloom from $49 a month. What you get differs: Visibloom’s plans include a website, articles written for you and review tools. Check both pricing pages, because prices change."],
      ["Can I try Visibloom before paying?", "Yes. The AI visibility scan is free and needs no card, and paid plans start with a 7-day free trial."],
    ],
    sources: [
      ["Wellows pricing", "https://wellows.com/pricing/"],
      ["Wellows Implicit Wins", "https://wellows.com/features/implicit-wins/"],
      ["Wellows Outreach", "https://wellows.com/features/outreach/"],
    ],
  },
  {
    slug: "brightlocal",
    name: "BrightLocal",
    url: "https://www.brightlocal.com",
    what: "a long-running local SEO suite for rank tracking, citations, reviews and audits, which now includes a Local AI Visibility tool",
    price: "From $31/mo (Track plan, billed monthly)",
    trial: "Free trial",
    engines: "Google AI Overviews, Google AI Mode and ChatGPT (per its AI Visibility page)",
    site: NOT_LISTED,
    content: NOT_LISTED,
    reviews: "Yes: Reputation Manager to request, monitor and reply to reviews",
    bestFor: "Local SEO agencies and in-house teams managing many locations",
    strengths: [
      "A mature local SEO toolkit: local rank tracking, Local Search Grid, audits and reporting.",
      "Citation Builder submits your business to directories, paid per citation.",
      "Local AI Visibility shows which directories AI cites for your category and whether you’re listed there.",
    ],
    differences: [
      "Visibloom builds a review-based website for the business and writes and publishes SEO pages every month. BrightLocal does not list a website builder or content writing.",
      "Visibloom checks six AI engines in every scan, including Gemini, Perplexity and Claude.",
      "Visibloom is designed for an owner to use without local SEO know-how; BrightLocal is a professional toolkit with many separate tools.",
    ],
    chooseThem: [
      "You’re an agency that needs classic local rank tracking, citation building and white-label local SEO reports.",
      "Directory citations are your main gap.",
    ],
    chooseUs: [
      "You want AI to recommend your business, with the website, pages and review work done for you.",
      "You want one simple dashboard instead of a toolkit.",
      "You want to check your AI visibility free first.",
    ],
    takeaways: [
      "BrightLocal is a strong local SEO toolkit with citation building and rank tracking, now with AI visibility tracking.",
      "Visibloom focuses on getting recommended by AI: website from reviews, answer pages, review replies, Google profile fixes.",
      "BrightLocal starts at $31 a month; Visibloom at $49 with content and a website included.",
    ],
    faq: [
      ["Is Visibloom a BrightLocal alternative?", "For AI visibility, yes. BrightLocal is a wide local SEO toolkit. Visibloom is narrower and does more of the work: it builds your site from reviews, writes pages AI can quote and helps with reviews and your Google profile."],
      ["Does BrightLocal track ChatGPT?", "Yes. BrightLocal’s AI Visibility tracker lists Google AI Overviews, Google AI Mode and ChatGPT. Visibloom checks ChatGPT, Google AI Overviews, AI Mode, Gemini, Perplexity and Claude."],
      ["Can I use both?", "Yes. Some businesses keep BrightLocal for citations and rank tracking and use Visibloom for AI recommendations and content."],
    ],
    sources: [
      ["BrightLocal pricing", "https://www.brightlocal.com/pricing/"],
      ["BrightLocal Local AI Visibility", "https://www.brightlocal.com/local-ai-tools/local-ai-visibility/"],
      ["Which plans include Local AI Visibility", "https://help.brightlocal.com/hc/en-us/articles/38792699012882-Which-plans-include-Local-AI-Visibility"],
    ],
  },
  {
    slug: "local-falcon",
    name: "Local Falcon",
    url: "https://www.localfalcon.com",
    what: "a geo-grid rank tracker for Google Maps and Apple Maps that now runs AI visibility scans from every point on a map grid",
    price: "From $24.99/mo, billed by scan credits",
    trial: "100 free credits, no card (per Local Falcon)",
    engines: "ChatGPT, Google AI Overviews, Google AI Mode, Gemini and Grok",
    site: NOT_LISTED,
    content: NOT_LISTED,
    reviews: NOT_LISTED,
    bestFor: "Local SEO pros who want map-grid rankings and AI visibility by location",
    strengths: [
      "Geo-grid scans show rankings at every point in an area, from 3×3 to 21×21 grids.",
      "AI visibility by location: the same question is asked from each grid point.",
      "Metrics like Share of AI Voice and analysis from its Falcon AI assistant.",
    ],
    differences: [
      "Local Falcon measures. Visibloom measures and then fixes: it builds your website from reviews, writes answer pages and helps with reviews and your Google profile.",
      "Visibloom covers Perplexity and Claude as well as ChatGPT, Gemini and Google’s AI.",
      "Visibloom is a monthly plan with the work included; Local Falcon bills by scan credits.",
    ],
    chooseThem: [
      "You need street-by-street map rankings across a city.",
      "You already have a team doing the fixes and just want precise measurement.",
    ],
    chooseUs: [
      "You want more customers from AI, not just a map of where you rank.",
      "You don’t have time to turn a report into website changes, content and review work.",
    ],
    takeaways: [
      "Local Falcon is excellent at map-grid measurement, for Google Maps and AI answers.",
      "Visibloom turns findings into fixes: website, answer pages, reviews and Google profile.",
      "Local Falcon starts at $24.99 a month in credits; Visibloom at $49 with the work included.",
    ],
    faq: [
      ["Is Visibloom a Local Falcon alternative?", "They overlap on AI visibility tracking but do different jobs. Local Falcon is a measurement tool with geo-grids. Visibloom tracks AI answers and does the fixing work for you."],
      ["Does Visibloom do geo-grid scans?", "No. Visibloom checks the questions your customers ask AI in your city and tracks whether you are named, then works to improve that."],
      ["Which is better for a small business?", "If you want to see exactly where you rank on a map, Local Falcon. If you want AI to start recommending you without learning SEO, Visibloom."],
    ],
    sources: [
      ["Local Falcon pricing", "https://www.localfalcon.com/pricing"],
      ["Local Falcon AI visibility", "https://www.localfalcon.com/features/ai-visibility"],
      ["Local Falcon rank tracker", "https://www.localfalcon.com/features/local-rank-tracker"],
    ],
  },
  {
    slug: "otterly-ai",
    name: "Otterly.AI",
    url: "https://otterly.ai",
    what: "an AI search monitoring tool that tracks brand mentions and website citations for the prompts you choose",
    price: "From $29/mo (Lite, 15 prompts)",
    trial: "14-day free trial, no card",
    engines: "Google AI Overviews, ChatGPT and Perplexity; AI Mode and Gemini as paid add-ons",
    site: NOT_LISTED,
    content: NOT_LISTED,
    reviews: NOT_LISTED,
    bestFor: "Marketers and SEO teams monitoring brand mentions and citations in AI search",
    strengths: [
      "Tracks brand mentions and every cited domain and URL, week by week.",
      "A GEO audit that checks how AI-friendly your pages are.",
      "All features on every plan, priced by number of prompts.",
    ],
    differences: [
      "Visibloom builds and improves your website, writes pages and helps with reviews and your Google profile. Otterly.AI focuses on monitoring.",
      "Visibloom is built for local businesses: its questions come from what customers in your city ask.",
      "Visibloom includes Gemini, AI Mode and Claude without add-ons.",
    ],
    chooseThem: [
      "You want low-cost monitoring of a small set of prompts and citations.",
      "You have the team to act on the findings yourself.",
    ],
    chooseUs: [
      "You’re a local business and want AI to recommend you, with the work done.",
      "You want a website, content and reviews handled in the same place.",
    ],
    takeaways: [
      "Otterly.AI is a focused monitoring tool for mentions and citations in AI search.",
      "Visibloom monitors and fixes: website from reviews, answer pages, review replies, Google profile.",
      "Otterly.AI starts at $29 a month for 15 prompts; Visibloom at $49 with 25 tracked prompts and content.",
    ],
    faq: [
      ["Is Visibloom an Otterly.AI alternative?", "Yes, if you want more than monitoring. Both track AI answers; Visibloom also builds your site, writes pages and helps with reviews."],
      ["How many prompts does each track?", "Otterly.AI’s Lite plan includes 15 prompts. Visibloom’s Starter tracks 25 AI prompts, Pro 80 and Growth 300."],
      ["Do I need a card to try them?", "Otterly.AI offers a 14-day trial without a card. Visibloom’s scan is free with no card, and plans have a 7-day free trial."],
    ],
    sources: [
      ["Otterly.AI plans and pricing", "https://help.otterly.ai/pricing-of-otterlyai"],
      ["Otterly.AI features", "https://otterly.ai/features"],
    ],
  },
  {
    slug: "peec-ai",
    name: "Peec AI",
    url: "https://peec.ai",
    what: "an AI search analytics platform for marketing teams that measures visibility, position, sentiment and sources across AI models",
    price: "From $95/mo (50 prompts), $245 and $495 tiers; Enterprise on request",
    trial: "7-day trial",
    engines: "Three AI models of your choice per plan (e.g. ChatGPT, Perplexity, Google AI Overviews)",
    site: NOT_LISTED,
    content: NOT_LISTED,
    reviews: NOT_LISTED,
    bestFor: "Brand and marketing teams that want AI search analytics",
    strengths: [
      "Clear analytics: visibility, average position and sentiment per prompt.",
      "Shows the sources and URLs answers draw on.",
      "Benchmarks you against competitors over time.",
    ],
    differences: [
      "Visibloom starts at $49 a month and includes six AI engines, not a choice of three.",
      "Visibloom builds your website from reviews, writes pages and handles review and Google profile work. Peec AI is analytics.",
      "Visibloom is built for local businesses and agencies serving them.",
    ],
    chooseThem: [
      "You’re a brand team that wants detailed AI search analytics and reporting.",
      "You track many prompts across markets.",
    ],
    chooseUs: [
      "You’re a local business that wants to be recommended by AI.",
      "You want the work done, at a small-business price.",
    ],
    takeaways: [
      "Peec AI is polished AI search analytics for marketing teams.",
      "Visibloom is built for local businesses and does the work: website, pages, reviews, Google profile.",
      "Peec AI starts at $95 a month; Visibloom at $49.",
    ],
    faq: [
      ["Is Visibloom a cheaper Peec AI alternative?", "For local businesses, yes: Visibloom starts at $49 a month against Peec AI’s $95, and includes a website and content. Peec AI offers deeper analytics for brand teams."],
      ["Which AI engines do they cover?", "Peec AI plans let you choose three AI models. Visibloom checks ChatGPT, Google AI Overviews, AI Mode, Gemini, Perplexity and Claude."],
      ["Can agencies use Visibloom?", "Yes. The Growth plan covers up to 10 businesses, with an agency dashboard."],
    ],
    sources: [
      ["Peec AI pricing update", "https://peec.ai/blog/pricing-update"],
      ["Peec AI docs: understanding your performance", "https://docs.peec.ai/understanding-your-performance"],
    ],
  },
  {
    slug: "birdeye",
    name: "Birdeye",
    url: "https://birdeye.com",
    what: "a reputation and customer-experience platform for multi-location brands, with AI agents for reviews, listings, social and its Search AI product",
    price: "Quote-based; depends on locations and products",
    trial: "Demo first",
    engines: "AI search prompts via Search AI (engines not listed publicly)",
    site: NOT_LISTED,
    content: NOT_LISTED,
    reviews: "Yes: review requests, AI replies and review marketing are core features",
    bestFor: "Multi-location businesses that want an all-in-one reputation suite",
    strengths: [
      "A deep reviews product: requests, AI-written replies and showcasing reviews.",
      "Listings management across Google, Facebook, Bing and 50+ other sites.",
      "Built for multi-location brands, with messaging, surveys and social in one place.",
    ],
    differences: [
      "Visibloom has public prices from $49 a month and a free scan with no card. Birdeye pricing is by quote.",
      "Visibloom builds a website from your reviews and writes pages AI can quote.",
      "Visibloom is self-serve for a single business; Birdeye is sold mostly to multi-location brands.",
    ],
    chooseThem: [
      "You run many locations and want one suite for reviews, listings, messaging and surveys.",
      "You prefer a sales-led setup with account management.",
    ],
    chooseUs: [
      "You’re a single local business or a small agency.",
      "You want clear prices and to start today, with AI visibility as the goal.",
    ],
    takeaways: [
      "Birdeye is a broad reputation suite for multi-location brands, priced by quote.",
      "Visibloom is self-serve, from $49 a month, focused on getting recommended by AI.",
      "Both help with reviews; only Visibloom builds a website from them.",
    ],
    faq: [
      ["Is Visibloom a Birdeye alternative?", "For a single local business focused on AI visibility, yes. Birdeye is a larger reputation suite for multi-location brands."],
      ["How much does Birdeye cost?", "Birdeye doesn’t publish prices; it quotes by number of locations and products. Visibloom’s prices are public: $49, $99 and $249 a month."],
      ["Does Visibloom manage reviews?", "Yes: AI review replies, a review request link and QR code, and Google Business Profile fixes are included."],
    ],
    sources: [
      ["Birdeye pricing", "https://birdeye.com/pricing/"],
      ["Birdeye listings", "https://birdeye.com/cmp/listings/"],
    ],
  },
];

export const competitorBySlug = (slug: string) => COMPETITORS.find((c) => c.slug === slug);
