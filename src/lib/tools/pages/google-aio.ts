import { COMPARE_HEAD, LINKS, features, visibloomHelps, workSteps } from "../shared";
import type { ToolPage } from "../types";

export const googleAio: ToolPage = {
  slug: "google-ai-overviews-tracker",
  engine: "google_aio",
  name: "Google AI Overviews",
  label: "Google AI Overviews Tracker",
  h1: ["Google AI Overviews", "Tracker"],
  source: "google-aio-tracker",
  title: "Google AI Overviews Tracker: Free AIO Check",
  description:
    "Free Google AI Overviews tracker. See which customer searches trigger an AI Overview, whether it names or links your business, and who Google features instead.",
  keywords: ["Google AI Overviews tracker", "AI Overview rank tracker", "how to appear in Google AI Overviews", "how to get cited in AI Overviews", "AI Overviews SEO", "track AI Overviews", "AI Overview citations", "SGE tracker", "is my business in AI Overviews", "Google AI search visibility"],
  lead: "AI Overviews sit above every other Google result. Find out which of your customers’ searches show one, whether it names or links your business, and who Google features instead.",
  takeaways: [
      "AI Overviews appear above the regular results, so being named or linked in one can matter more than ranking first below it.",
      "They are built from pages Google has already indexed and ranks, so classic SEO foundations still count.",
      "Not every search shows an AI Overview; the tracker tells you which of your customers’ searches do.",
      "Pages that answer the search clearly, with specific facts and good structure, are the ones Google links most."
  ],
  heroChecks: ["Which of your customers’ searches show an AI Overview", "Whether the AI Overview names your business or links your site", "Which competitors and websites Google features instead"],
  formTitle: "Run a free AI Overviews check",
  formLead: "Find out whether Google’s AI Overviews feature your business when customers search for what you sell.",
  sections: [
    {
      id: "what-is-a-google-ai-overviews-tracker",
      title: "What is a Google AI Overviews tracker?",
      blocks: [
        { p: "AI Overviews are the AI-written summaries Google places at the top of many search results, with links to the pages they drew from. A Google AI Overviews tracker runs the searches your customers make and records three things: whether an AI Overview appeared at all, whether it named your business, and whether it linked your website." },
        { p: "Visibloom’s tracker runs real Google searches, on mobile, from your customers’ area, because AI Overviews differ by location and device. It keeps the full text of each overview and every source it linked." },
        { note: "AI Overviews are one of six platforms in every free report, alongside Google AI Mode, ChatGPT, Gemini, Perplexity and Claude." },
      ],
    },
    {
      id: "why-google-ai-overviews-matter-2026",
      title: "Why are Google AI Overviews important in 2026?",
      blocks: [
        { p: "Google is still where most people start looking for a local business. When a search shows an AI Overview, that summary is the first thing they read, and for many it’s enough to decide." },
        { list: ["It’s the new top spot. An AI Overview appears above the ads, the map and the organic results.", "It picks a few names. A summary that recommends three businesses quietly demotes everyone else on the page.", "It links its sources. The pages it cites get prominent placement and the trust that comes with it.", "It changes what ranking #1 is worth. Fewer people scroll past a good summary to the links underneath."] },
        { p: `Google also has a conversational search, AI Mode, which the free report covers too. For Google’s chat assistant, see the ${LINKS.gemini}.` },
      ],
    },
    {
      id: "how-google-ai-overviews-choose-sources",
      title: "How do Google AI Overviews choose and cite sources?",
      blocks: [
        { p: "Google decides search by search whether a summary would help. When it shows one, it builds it from pages in Google’s index and links some of them as sources, often a mix of top-ranking results and pages from further down that answer a specific part of the question." },
        { h3: "What Google says it needs" },
        { list: ["The page must be indexed in Google Search", "It must be eligible to show a snippet (not blocked with nosnippet or similar)", "There’s no special AI Overview markup or sign-up; normal SEO best practice applies"] },
        { h3: "What tends to get linked in practice" },
        { list: ["Pages that answer the searcher’s question directly, near the top", "Specific, factual content: prices, steps, comparisons, local detail", "Sources Google already trusts for the topic", "For local searches, information that matches your Google Business Profile and reviews"] },
      ],
    },
    {
      id: "explicit-vs-implicit-citations-ai-overviews",
      title: "Understanding explicit and implicit citations",
      blocks: [
        { p: "Being in an AI Overview can mean two different things, and we track them separately." },
        { cards: [["Explicit citation", "The AI Overview links your own page as one of its sources. Your site gets a visible card or link right at the top of the results."], ["Implicit citation", "The AI Overview names or describes your business, but the links go to other pages: a directory, a review site, a “best of” article that lists you."]] },
        { p: "Many local businesses get implicit mentions through directories and review sites long before their own pages are linked. That’s useful, but it means another website is getting the click. The aim is both: named in the text and linked as a source." },
        { p: "Your report shows, for each search, whether you were named, linked, both or neither, and which third-party pages mentioned you." },
      ],
    },
    {
      id: "how-the-google-ai-overviews-tracker-works",
      title: "How does the Google AI Overviews tracker work?",
      blocks: workSteps("Google", "Each search runs on Google from your customers’ area, on mobile. We record whether an AI Overview appeared, then keep its full text and every source it linked."),
    },
    {
      id: "how-to-check-if-you-appear-in-ai-overviews",
      title: "How to check if your business appears in AI Overviews",
      blocks: [
        { p: "You can look for yourself, with a few precautions." },
        { list: ["Use a private window, signed out, so your search history doesn’t personalise results.", "Search the way customers do: “[service] near me”, “best [service] [city]”, “how much does [service] cost in [city]”.", "Note whether an AI Overview appears, whether you’re named, and which links it shows. Expand it if it’s collapsed.", "Repeat on your phone. Mobile and desktop can differ, and most local searches happen on phones."], ordered: true },
        { p: "Your own location affects what you see, so searching from your office isn’t the same as a customer across town. The tracker searches from your customers’ area, consistently, so you can compare over time." },
        { cta: "Check my AI Overviews" },
      ],
    },
    {
      id: "track-brand-mentions-and-citations-in-ai-overviews",
      title: "How to track brand mentions and citations in AI Overviews",
      blocks: [
        { p: "AI Overviews come and go, search by search. These are the numbers to follow:" },
        { table: { head: ["Metric", "What it tells you"], rows: [["AI Overview coverage", "Share of your searches that show an AI Overview at all"], ["Mention rate", "Share of overviews that name your business"], ["Explicit citation rate", "Share of overviews that link your website"], ["Average position", "Where you’re named when you appear"], ["Share of voice", "Your mentions compared with each competitor’s"]] } },
        { p: "Coverage matters: if a search stops showing an overview, your mention rate on it isn’t a loss. Track the same searches each month so the comparison is fair." },
      ],
    },
    {
      id: "how-ai-overviews-are-changing-search",
      title: "How AI Overviews are changing the future of search",
      blocks: [
        { p: "For twenty years, the goal was the top blue link. AI Overviews add a layer above it, and change how people use the page." },
        { list: ["Answers before links: many people read the summary and stop there.", "Being named beats being ranked: a business named in the overview can be noticed more than the business in position one below it.", "Sources get spotlighted: linked pages get a prominent, trusted spot at the top.", "Longer, more specific searches: people type fuller questions because Google now answers them directly."] },
        { p: "Traditional rankings still matter, because AI Overviews draw from Google’s index. But tracking only rankings no longer shows you the whole page." },
      ],
    },
    {
      id: "ai-overviews-seo-vs-geo",
      title: "AI Overviews SEO vs. generative engine optimization (GEO)",
      blocks: [
        { p: "AI Overviews are where SEO and GEO meet: the pages come from Google’s index, but the result is an AI-written answer." },
        { table: { head: COMPARE_HEAD, rows: [["Goal", "Rank a page in the results", "Be named and linked in the AI Overview"], ["What gets measured", "Positions, clicks, impressions", "Overview coverage, mentions, citations"], ["What wins", "Relevance and authority", "Direct answers, clear facts, trust"], ["Where you compete", "The results list", "The summary above it"], ["Tools", "Rank trackers, Search Console", "AI Overview tracking"]] } },
        { p: "Search Console doesn’t tell you when you’re named in an AI Overview. That’s the gap an AI Overviews tracker fills." },
      ],
    },
    {
      id: "how-to-appear-in-google-ai-overviews",
      title: "Best practices to appear in Google AI Overviews",
      blocks: [
        { list: ["Get indexed. Check your important pages in Google Search Console and fix anything excluded.", "Don’t block snippets. Avoid nosnippet and overly tight max-snippet settings on pages you want featured.", "Answer early. Put a clear two- or three-sentence answer at the top of each page, then the detail.", "Match search intent. Write pages for the searches customers actually make: services, prices, areas, “how to choose”.", "Strengthen your Google Business Profile. Accurate categories, services, hours and photos, and replies to reviews.", "Use structured data. LocalBusiness, Service, Review and FAQ markup help Google understand your page.", "Build trust signals. Genuine reviews, consistent listings, and mentions on reputable local and industry sites."], ordered: true },
        { p: "The free report lists the searches where an overview appeared without you, which is the best place to start." },
      ],
    },
    {
      id: "how-to-get-cited-in-ai-overviews",
      title: "How to get your website cited in AI Overviews",
      blocks: [
        { p: "To be linked, your page has to be the clearest answer Google can find for part of the question." },
        { steps: [["Pick a search", "From your report, choose a search that shows an AI Overview but doesn’t link you."], ["Read the overview", "Note what it says and which pages it links. What part of the question does each one answer?"], ["Write the better answer", "Create or update a page that answers that exact question, directly and specifically, near the top."], ["Check eligibility", "Make sure the page is indexed, snippet-eligible, mobile-friendly and fast."], ["Support it", "Link it from related pages and your Google Business Profile, and earn a relevant mention or two."]] },
        { p: "Google needs to recrawl the page before anything changes, so re-check after a few weeks and look at the trend." },
      ],
    },
    {
      id: "google-ai-overviews-tracker-features",
      title: "Core features of the Google AI Overviews tracker",
      blocks: features("Google AI Overviews", [
        ["AI Overview coverage", "See which of your customers’ searches show an AI Overview and which don’t."],
        ["Real local searches", "Searches run on mobile from your customers’ area, the way they actually search."],
      ]),
    },
    {
      id: "track-competitor-visibility-in-ai-overviews",
      title: "How to track competitor visibility in AI Overviews",
      blocks: [
        { p: "For every search that shows an overview, the report records which businesses were named and which pages were linked." },
        { list: ["Who gets named most often across your searches", "Which competitors’ websites Google links, and on which searches", "Directories and review sites that list competitors but not you, which are often quick wins"] },
        { p: `To compare those competitors on ChatGPT, Perplexity and Gemini too, use the ${LINKS.competitors} tool.` },
      ],
    },
    {
      id: "how-visibloom-improves-ai-overviews-visibility",
      title: "How Visibloom helps you appear in AI Overviews",
      blocks: visibloomHelps("Google AI Overviews", "AI Overviews draw on Google’s index, so we focus on pages that answer real searches, your Google profile and the trust signals around them."),
    },
  ],
  faqId: "google-ai-overviews-faq",
  faq: [
    ["How do I check if my business appears in Google AI Overviews?", "Enter your website in the form above. We run your customers’ searches on Google from their area, record which ones show an AI Overview, and show whether you were named or linked, and who was featured instead."],
    ["Is the Google AI Overviews tracker free?", "Yes. No credit card and no signup. The report is emailed to you, and you can run up to 3 free checks a day."],
    ["How do I get my website cited in Google AI Overviews?", "Make sure the page is indexed and snippet-eligible, answer the searcher’s question directly near the top, add structured data, and build trust with reviews and reputable mentions. There’s no special markup or sign-up."],
    ["Why doesn’t my search show an AI Overview?", "Google only shows one when it thinks a summary will help, so many searches, especially short or navigational ones, don’t get one. Your report shows which of your customers’ searches do."],
    ["Is ranking #1 on Google enough to be in the AI Overview?", "Not always. Overviews can link pages from further down the results and can name businesses that aren’t the top link."],
    ["What’s the difference between AI Overviews and AI Mode?", "AI Overviews appear above normal results for some searches. AI Mode is a separate, conversational way to search Google. The free report checks both."],
    ["Are AI Overviews the same as SGE?", "Yes. Google tested AI summaries as the Search Generative Experience (SGE), then launched them as AI Overviews."],
    ["Do AI Overviews show differently on mobile?", "They can. Results vary by device and location, which is why we search on mobile from your customers’ area."],
    ["Can I stop Google using my site in AI Overviews?", "Controls like nosnippet limit how your content appears, but they also limit normal snippets. For most local businesses, being included is the goal."],
    ["How long does it take to appear in AI Overviews?", "Google has to recrawl your updated pages first, so expect weeks, not days. Track the same searches over time."],
    ["Can I see which competitors appear in AI Overviews instead of me?", "Yes. The report lists every business named and every site linked, search by search."],
    ["Why is my AI Overviews visibility 0%?", "Either the overviews for your searches don’t name you, or few of your searches show one. The report separates the two so you know which problem you have."],
    ["Does the free check cover other AI platforms?", `Yes: Google AI Mode, ChatGPT, Gemini, Perplexity and Claude. See also the ${LINKS.chatgpt} and the ${LINKS.perplexity}.`],
  ],
  final: { title: "Is Google’s AI Overview featuring your competitors instead of you?", lead: "See which searches show an AI Overview, who Google features, and how to get your business in. Start with your free AI Overviews report." },
};
