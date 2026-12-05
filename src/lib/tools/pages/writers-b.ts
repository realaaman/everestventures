import { LINKS } from "../shared";
import type { ToolPage } from "../types";

// Free AI writers, part B: meta tags, customer prompt ideas, comparison
// outlines, local landing pages.

export const metaTags: ToolPage = {
  slug: "meta-title-description-generator",
  kind: "utility",
  badge: "<t>",
  name: "meta tags",
  label: "Meta Title & Description Generator",
  h1: ["Meta Title & Description", "Generator"],
  source: "meta-generator",
  title: "Meta Title & Description Generator (Free, AI)",
  description:
    "Free meta title and description generator. Get 5 title tag and meta description pairs with character counts and a Google preview. Can read your page for accuracy.",
  keywords: ["meta title generator", "meta description generator", "title tag generator", "SEO title generator", "meta tag generator", "how long should a meta description be", "title tag length", "SERP preview tool", "write meta descriptions", "AI meta description"],
  lead: "Five title tag and meta description pairs for any page, each with character counts and a Google-style preview. Paste your URL and we’ll read the page to keep them accurate.",
  takeaways: [
    "Title tags around 50–60 characters and meta descriptions around 140–160 usually display in full on Google.",
    "Put the main topic first in the title, and the city if the page is local.",
    "A meta description doesn’t directly change rankings, but a clear one can earn more clicks.",
    "Google sometimes rewrites titles and descriptions; accurate ones that match the page are rewritten less.",
  ],
  heroChecks: ["5 title and description pairs, each from a different angle", "Character counts and a Google-style preview", "Reads your page so the tags match the content"],
  formTitle: "Write your title tags",
  formLead: "Describe the page or paste its URL. About 15 seconds.",
  sections: [
    {
      id: "what-are-meta-titles-and-descriptions",
      title: "What are meta titles and descriptions?",
      blocks: [
        { p: "The title tag is the page title in your HTML. Google usually shows it as the blue headline in search results, and browsers show it on the tab. The meta description is a short summary that Google often shows under the headline. Together they’re your page’s advert in search." },
      ],
    },
    {
      id: "title-tag-and-meta-description-length",
      title: "How long should titles and descriptions be?",
      blocks: [
        { table: { head: ["", "Aim for", "Why"], rows: [["Title tag", "50–60 characters", "Google truncates by pixel width, roughly 600px on desktop"], ["Meta description", "140–160 characters", "Longer text is usually cut off with an ellipsis"]] } },
        { p: "These are guides, not rules. A shorter title that says exactly what the page is beats a long one stuffed with keywords." },
      ],
    },
    {
      id: "how-to-write-a-good-title-tag",
      title: "How to write a title tag that gets clicks",
      blocks: [
        { list: ["Lead with the main topic: “Emergency Dentist in Austin”.", "Be specific: “Same-Day Appointments” says more than “Quality Care”.", "Add your brand at the end if there’s room.", "Make every page’s title unique.", "Match the page: if the title promises prices, show prices."] },
      ],
    },
    {
      id: "how-to-write-a-meta-description",
      title: "How to write a meta description",
      blocks: [
        { list: ["Say what the page offers and who it’s for.", "Include the main keyword naturally; Google bolds matching words.", "Add a specific detail: hours, areas, a price range, a guarantee you offer.", "End with a soft next step: “See prices and book online.”"] },
      ],
    },
    {
      id: "meta-tag-examples",
      title: "Title and description examples",
      blocks: [
        { cards: [["Local service", "Title: “Emergency Plumber in Austin | 24/7 Call-Outs” · Description: “Burst pipe or no hot water? Licensed Austin plumbers on call 24/7, with upfront pricing. Call now or book online.”"], ["Guide", "Title: “How Much Does a Crown Cost in 2026?” · Description: “Typical dental crown prices, what affects the cost, and how insurance helps, explained by an Austin family dentist.”"]] },
      ],
    },
    {
      id: "how-the-meta-generator-works",
      title: "How does the generator work?",
      blocks: [
        { steps: [["Describe the page", "What it’s about, the main keyword and the city if it’s local."], ["Or paste the URL", "We read the page’s current title, description, headings and text."], ["Five angles", "Claude writes five pairs: direct, benefit-led, question, local and specific."], ["Check and copy", "See character counts and a preview, then copy the HTML."]] },
      ],
    },
    {
      id: "why-google-rewrites-titles",
      title: "Why does Google rewrite titles and descriptions?",
      blocks: [
        { p: "Google may show different text when it thinks something else on the page better matches a search, or when the title is too long, stuffed with keywords or doesn’t match the content. Accurate, specific, readable tags are rewritten less often." },
      ],
    },
    {
      id: "meta-tags-and-ai-search",
      title: "Do meta tags matter for AI search?",
      blocks: [
        { p: `AI systems that read your pages use titles and descriptions as quick signals of what a page is about. Missing or duplicate titles are flagged in our ${LINKS.readiness}. Clear tags help both search results and AI understand your pages.` },
      ],
    },
    {
      id: "meta-tag-mistakes",
      title: "Common meta tag mistakes",
      blocks: [
        { list: ["The same title on every page.", "Titles that are only the business name.", "Keyword lists instead of sentences.", "Descriptions that promise something the page doesn’t deliver.", "Leaving the CMS default (“Home”, “Untitled”)."] },
        { cta: "Write my title tags" },
      ],
    },
    {
      id: "how-visibloom-helps-meta",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Site checks", "Missing, short or duplicate titles and descriptions, page by page."], ["Pages written for you", "New service and FAQ pages come with their titles and descriptions."], ["AI visibility tracking", "See whether better pages get you recommended by AI."], ["Ranked fix list", "Everything to fix, ordered by impact."]] },
      ],
    },
  ],
  faqId: "meta-generator-faq",
  faq: [
    ["Is the meta title and description generator free?", "Yes, with no signup and a small hourly limit."],
    ["What’s the ideal title tag length?", "About 50–60 characters, so it shows in full on most screens."],
    ["What’s the ideal meta description length?", "About 140–160 characters."],
    ["Do meta descriptions affect rankings?", "Not directly, but a clear description can improve how many people click."],
    ["Can the tool read my existing page?", "Yes. Paste the URL and we read the current title, description, headings and text."],
    ["Should I put my city in the title?", "For local pages, yes, once, naturally."],
    ["Should every page have a unique title?", "Yes. Duplicate titles make it harder for search engines and AI to tell pages apart."],
    ["Why doesn’t Google show my meta description?", "Google may choose page text that better matches a search. Accurate, specific descriptions are shown more often."],
  ],
  final: { title: "Write titles people click", lead: "Five title and description pairs with counts and a preview, in seconds." },
};

export const promptIdeas: ToolPage = {
  slug: "ai-prompt-ideas-generator",
  kind: "utility",
  badge: "?",
  name: "customer prompts",
  label: "Customer Prompt Ideas Generator",
  h1: ["What Do Customers", "Ask AI?"],
  source: "prompt-ideas",
  title: "What Do Customers Ask AI? Free Prompt Ideas Generator",
  description:
    "Free prompt ideas generator. Find 24 questions customers ask ChatGPT, Gemini and Perplexity about your type of business, grouped by intent, ready to track.",
  keywords: ["what do customers ask ChatGPT", "AI prompt ideas for business", "prompt research", "GEO keyword research", "AI search queries", "LLM prompt tracking ideas", "questions customers ask AI", "prompt list for AI visibility", "ChatGPT queries for local business", "AI search keyword research"],
  lead: "Find the questions your customers ask AI assistants before choosing a business like yours, grouped by intent, with one click to see who AI recommends for each.",
  takeaways: [
    "People ask AI longer, more specific questions than they type into Google, often with their situation included.",
    "The questions that matter most are the ones with no business name in them: “best X in city”, comparisons and urgent needs.",
    "These are ideas, not measured volumes: AI platforms don’t publish what people ask.",
    "Pick 5–10 prompts close to a sale and track them over time.",
  ],
  heroChecks: ["24 realistic customer prompts for your business and area", "Grouped by intent: discovery, comparison, cost, trust, urgent", "One click to check who AI recommends for each"],
  formTitle: "Find your customers’ AI prompts",
  formLead: "Tell us what you do and where. About 20 seconds.",
  sections: [
    {
      id: "what-is-prompt-research",
      title: "What is prompt research?",
      blocks: [
        { p: "Prompt research is keyword research for AI search: working out what people ask ChatGPT, Gemini, Perplexity and Google’s AI when they’re looking for something you sell. Those questions, or prompts, are what you then check and track for your visibility." },
      ],
    },
    {
      id: "how-ai-prompts-differ-from-keywords",
      title: "How AI prompts differ from Google keywords",
      blocks: [
        { table: { head: ["", "Google keyword", "AI prompt"], rows: [["Length", "2–4 words", "Often a full sentence or two"], ["Context", "Little", "Situation, budget, preferences"], ["Example", "“dentist austin”", "“I need a dentist in Austin who’s good with nervous kids and open Saturdays”"], ["Result", "A list of links", "A short answer naming a few businesses"]] } },
      ],
    },
    {
      id: "types-of-customer-prompts",
      title: "The types of prompts customers ask",
      blocks: [
        { cards: [["Discovery", "“Best family dentist in North Austin”"], ["Comparison", "“Invisalign or braces for a 30-year-old?”"], ["Cost", "“How much is a crown without insurance in Austin?”"], ["Trust", "“Is Northside Dental any good?”"], ["Specific need", "“Dentist for someone with a fear of needles”"], ["Urgent", "“Emergency dentist open now near me”"]] },
      ],
    },
    {
      id: "how-the-prompt-ideas-generator-works",
      title: "How does the prompt generator work?",
      blocks: [
        { steps: [["Your category and area", "What you do, where, and optionally who your customers are."], ["24 prompts", "Claude writes prompts across the buying journey, phrased the way people talk to AI."], ["Grouped by intent", "So you can choose the ones closest to a sale."], ["Check any prompt", "Each one links to the GEO rank tracker to see who AI recommends today."]] },
        { note: "AI companies don’t publish what people ask, so no tool can give real prompt volumes. These are informed ideas; your own customer conversations are the best check." },
      ],
    },
    {
      id: "how-to-choose-prompts-to-track",
      title: "How to choose which prompts to track",
      blocks: [
        { list: ["Close to a sale: discovery, urgent and comparison prompts first.", "Without your name in them: those are where new customers come from.", "Realistic for you: services and areas you actually cover.", "A mix of short and long versions of the same need."] },
        { p: `Then check them with the ${LINKS.geo}, which asks each prompt several times in several wordings.` },
      ],
    },
    {
      id: "find-real-customer-questions",
      title: "Where to find the real questions customers ask",
      blocks: [
        { list: ["Calls, emails and chat logs: the first question new customers ask.", "Your reviews: what people praise or were worried about.", "Google’s “People also ask” box for your main searches.", "Reddit and local forums in your area.", "Your sales team or front desk."] },
      ],
    },
    {
      id: "turn-prompts-into-content",
      title: "Turning prompts into pages that AI can use",
      blocks: [
        { p: `Each important prompt deserves a clear answer on your site: a service page, a location page, an FAQ entry. Draft FAQs with the ${LINKS.faq} and local pages with the [local landing page generator](/local-landing-page-generator).` },
        { cta: "Find my customers’ prompts" },
      ],
    },
    {
      id: "how-visibloom-helps-prompts",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Prompt research from your market", "Visibloom researches how people ask about businesses like yours before every scan."], ["Weekly tracking", "Your visibility on each prompt across six AI platforms."], ["Pages for missing prompts", "Drafts aimed at the prompts where you’re not named."], ["Competitor view", "Who wins each prompt, and with which sources."]] },
      ],
    },
  ],
  faqId: "prompt-ideas-faq",
  faq: [
    ["Is the prompt ideas generator free?", "Yes, with no signup and a small hourly limit."],
    ["Can I see how many people ask each prompt?", "No tool can show real AI prompt volumes, because AI companies don’t publish them. These are informed ideas."],
    ["How many prompts should I track?", "Start with 5–10 close to a sale, then expand."],
    ["Should prompts include my business name?", "Mostly no. Discovery prompts without your name show whether AI recommends you to new customers."],
    ["How do I check who AI recommends for a prompt?", `Click “See who AI recommends” under any prompt, or use the ${LINKS.geo}.`],
    ["Can I download the prompts?", "Yes, as a CSV, or copy them all."],
    ["Are prompts different by city?", "Yes. Local prompts should include your city or neighbourhood, as customers write them."],
    ["How is this different from keyword research?", "Keywords are short search terms; prompts are full questions with context, and the answer names a few businesses instead of listing links."],
  ],
  final: { title: "Know what customers ask AI", lead: "24 realistic prompts for your business, grouped by intent, with one click to see who AI recommends." },
};

export const comparison: ToolPage = {
  slug: "comparison-page-generator",
  kind: "utility",
  badge: "vs",
  name: "comparison pages",
  label: "Comparison & Alternatives Page Generator",
  h1: ["Comparison Page", "Generator"],
  source: "comparison-generator",
  title: "Comparison & Alternatives Page Generator (Free)",
  description:
    "Free comparison page generator. Outline a fair “You vs Competitor” or “Alternatives to Competitor” page with a comparison table, sections and FAQs, with no false claims.",
  keywords: ["comparison page generator", "vs page template", "alternatives page", "competitor comparison page", "X vs Y page", "comparison table template", "alternative to competitor page", "how to write a comparison page", "versus page SEO", "comparison content for AI"],
  lead: "Outline a “You vs Competitor” or “Alternatives to Competitor” page that’s fair, accurate and useful, the kind of comparison customers trust and AI assistants cite.",
  takeaways: [
    "Comparison questions (“X vs Y”, “alternatives to X”) are some of the most common prompts people ask AI before buying.",
    "AI assistants often cite comparison pages, but only credible ones: accurate, balanced and specific.",
    "Never state facts about a competitor you haven’t verified; mark them and check them.",
    "Say honestly who each option is best for. It builds more trust than claiming to win everything.",
  ],
  heroChecks: ["A complete outline with a comparison table", "Fair “who should choose which” section and FAQs", "Every unverified competitor fact marked [verify]"],
  formTitle: "Outline your comparison page",
  formLead: "You, a competitor, and your real strengths. About 20 seconds.",
  sections: [
    {
      id: "what-is-a-comparison-page",
      title: "What is a comparison or alternatives page?",
      blocks: [
        { p: "A comparison page sets your business side by side with a named competitor (“Northside Dental vs Lone Oak Dental”). An alternatives page lists options for people considering a competitor (“Alternatives to Lone Oak Dental”). Both answer questions buyers already ask." },
      ],
    },
    {
      id: "why-comparison-pages-matter-for-ai",
      title: "Why comparison pages matter for AI search",
      blocks: [
        { p: "Ask an AI assistant “X or Y?” and it looks for pages that compare them directly. If yours is the clearest, fairest comparison, it can be the one quoted. If you don’t have one, AI uses someone else’s, sometimes your competitor’s." },
      ],
    },
    {
      id: "how-to-write-a-fair-comparison-page",
      title: "How to write a fair comparison page",
      blocks: [
        { list: ["Compare what customers care about: price, services, availability, location, experience, reviews.", "Use facts you can verify, and date them.", "Admit where the competitor is stronger.", "End with who each option suits best.", "Keep the tone respectful; no disparaging claims."] },
        { note: "Comparative claims must be accurate and fair. Misleading claims about a competitor can break advertising law and platform rules, and they destroy trust. If in doubt, leave it out." },
      ],
    },
    {
      id: "comparison-page-structure",
      title: "A comparison page structure that works",
      blocks: [
        { steps: [["Title and summary", "“Northside Dental vs Lone Oak Dental: which is right for you?” and a two-line answer."], ["Comparison table", "The key factors side by side."], ["Section per factor", "Short, specific, with evidence."], ["Who should choose which", "Honest recommendations by situation."], ["FAQs", "The follow-up questions people ask."]] },
      ],
    },
    {
      id: "how-the-comparison-generator-works",
      title: "How does the generator work?",
      blocks: [
        { steps: [["You and the competitor", "Names, what you both do, your city."], ["Your strengths", "What genuinely sets you apart."], ["Competitor facts you’ve verified", "Optional; anything else becomes [verify: …]."], ["Outline in Markdown", "Title, table, sections with notes, a fair verdict and five FAQs, ready to fill in."]] },
      ],
    },
    {
      id: "alternatives-pages",
      title: "When to write an alternatives page instead",
      blocks: [
        { p: "If customers search for a well-known competitor and you’re a real alternative, an “Alternatives to …” page can help. List several options honestly, including yours, with who each one suits." },
      ],
    },
    {
      id: "find-competitors-to-compare",
      title: "Which competitors should you compare against?",
      blocks: [
        { p: `The ones AI already recommends instead of you. Find them with the ${LINKS.competitors}, which also shows the questions where they win.` },
        { cta: "Outline my comparison page" },
      ],
    },
    {
      id: "how-visibloom-helps-comparison",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Competitor tracking", "Who AI recommends instead of you, on which questions, every week."], ["Source map", "The sites behind each competitor’s recommendations."], ["Pages written for you", "Drafts for the comparison and service pages you’re missing, approved by you."], ["Ranked fix list", "Content, reviews and listings, by impact."]] },
      ],
    },
  ],
  faqId: "comparison-generator-faq",
  faq: [
    ["Is the comparison page generator free?", "Yes, with no signup and a small hourly limit."],
    ["Is it legal to compare my business with a competitor?", "Generally yes, when comparisons are accurate, fair and verifiable. Laws differ by country; avoid misleading or disparaging claims."],
    ["Will it make claims about my competitor?", "No. It only uses facts you enter; everything else is marked [verify: …] for you to check."],
    ["Do comparison pages help with AI search?", "They answer comparison questions directly, which AI assistants look for. Accuracy and balance make them more credible."],
    ["Should I say where the competitor is better?", "Yes, honestly. It builds trust with readers and makes the page more believable."],
    ["What format is the outline in?", "Markdown with a comparison table, ready for most site builders."],
    ["How many comparison pages should I write?", "Start with the one or two competitors AI recommends most often instead of you."],
    ["Can I compare more than two businesses?", "Use an alternatives page for that: several options with who each suits."],
  ],
  final: { title: "Win the “X or Y?” question", lead: "A fair, accurate comparison page outline in seconds, with every competitor claim marked for checking." },
};

export const landingPage: ToolPage = {
  slug: "local-landing-page-generator",
  kind: "utility",
  badge: "📍",
  name: "local landing pages",
  label: "Local Landing Page Generator",
  h1: ["Local Landing Page", "Generator"],
  source: "landing-page-generator",
  title: "Local Landing Page Generator: Service Area Pages",
  description:
    "Free local landing page generator. Draft a service area page for any service and town with title tag, meta description, FAQs and local sections, with no invented facts.",
  keywords: ["local landing page generator", "service area page", "location page generator", "city landing page", "local SEO landing page", "service area pages for SEO", "location pages template", "local service page", "doorway pages", "multi-location pages"],
  lead: "Draft a useful page for one service in one area: what you do there, how fast, what it costs, local FAQs and a clear next step, ready for your real local details.",
  takeaways: [
    "A page per service and area helps people, and AI assistants, match you to “service in town” questions.",
    "Each page must be genuinely useful on its own; near-identical pages with only the town swapped are doorway pages Google penalises.",
    "Real local proof (jobs, reviews, areas covered, travel times) is what makes a location page work.",
    "Open with a direct answer: who does this in that area, and how quickly.",
  ],
  heroChecks: ["A complete page draft for one service in one area", "Title tag, meta description and 5 local FAQs", "Placeholders for real local proof, never invented"],
  formTitle: "Draft a local landing page",
  formLead: "One service, one area. About 30 seconds.",
  sections: [
    {
      id: "what-is-a-local-landing-page",
      title: "What is a local landing page?",
      blocks: [
        { p: "A local landing page (also called a service area or location page) targets one service in one place: “Emergency plumbing in Round Rock”. It tells people searching there exactly what you offer, how quickly you can help and why to choose you." },
      ],
    },
    {
      id: "why-local-pages-matter-for-ai",
      title: "Why local pages matter for AI search",
      blocks: [
        { p: "When someone asks an AI assistant for a service in a town, it looks for businesses clearly associated with that service and place. A specific, helpful page is one of the clearest signals you can publish. Our readiness checks flag businesses with no page per service or area." },
      ],
    },
    {
      id: "doorway-pages-warning",
      title: "Avoid doorway pages",
      blocks: [
        { p: "Google’s spam policies target doorway pages: many near-identical pages that exist only to rank for each town. To stay on the right side:" },
        { list: ["Only create pages for areas you really serve.", "Make each page useful on its own, with local details: neighbourhoods, travel times, local regulations, typical properties.", "Add proof from that area: a job, a photo, a review.", "Don’t create dozens of pages at once with the town name swapped."] },
      ],
    },
    {
      id: "local-landing-page-structure",
      title: "A local landing page structure that works",
      blocks: [
        { steps: [["Direct answer first", "Who does this in the area and how quickly."], ["What’s included", "The service, in customers’ words."], ["Process and pricing", "How it works and how you price it."], ["Local proof", "A real local job or review."], ["Areas covered", "Neighbourhoods and nearby towns."], ["Local FAQs", "Questions specific to the service and area."], ["Call to action", "One clear next step."]] },
      ],
    },
    {
      id: "how-the-landing-page-generator-works",
      title: "How does the generator work?",
      blocks: [
        { steps: [["Service and area", "Plus your business name, customers and facts."], ["Draft in Markdown", "Claude writes the full page following the structure above."], ["Title and description", "A title tag and meta description come with it."], ["Placeholders", "Every local detail we can’t know is a [placeholder] for you to fill with real facts."]] },
      ],
    },
    {
      id: "location-pages-for-multi-location-businesses",
      title: "Location pages for businesses with several branches",
      blocks: [
        { p: `If you have physical branches, each gets its own page with its address, hours, phone, team and directions, plus its own LocalBusiness schema from the ${LINKS.schema}.` },
      ],
    },
    {
      id: "measure-local-page-impact",
      title: "Measure the impact of your local pages",
      blocks: [
        { p: `Check the “service in town” prompts before and after publishing with the ${LINKS.geo}. Find more prompts to target with the [prompt ideas generator](/ai-prompt-ideas-generator).` },
        { cta: "Draft my landing page" },
      ],
    },
    {
      id: "how-visibloom-helps-local-pages",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Pages written for you", "Visibloom drafts service and area pages aimed at the questions where AI doesn’t name you. You approve before anything goes live."], ["AI visibility tracking", "See whether each page gets you recommended."], ["Keyword-focused, not stuffed", "Pages written to be useful and safe for your domain."], ["A review-built website", "If you need a site, one built from your real reviews."]] },
      ],
    },
  ],
  faqId: "landing-page-generator-faq",
  faq: [
    ["Is the local landing page generator free?", "Yes, with no signup and a small hourly limit."],
    ["Are location pages bad for SEO?", "Not when each is genuinely useful. Near-identical pages for every town are doorway pages, which Google penalises."],
    ["How many location pages should I create?", "One per area you really serve and can make specific, added gradually."],
    ["Will it invent local details?", "No. Local specifics like jobs, landmarks and reviews are [placeholders] for your real details."],
    ["What should be on a service area page?", "A direct answer, the service, process, pricing approach, local proof, areas covered, local FAQs and a clear call to action."],
    ["Do I need an address in each town?", "No, for service area pages. Physical branches should have their own location pages with address and schema."],
    ["What format is the draft in?", "Markdown, plus a title tag and meta description."],
    ["Can I use this for every service?", "Yes, one service and one area per page."],
  ],
  final: { title: "Be the obvious choice in every area you serve", lead: "A complete, honest local page draft in about 30 seconds, ready for your real local details." },
};
