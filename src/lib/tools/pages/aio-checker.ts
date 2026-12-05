import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const aioChecker: ToolPage = {
  slug: "ai-overview-checker",
  engine: "google_aio",
  name: "AI Overviews",
  label: "AI Overview Checker",
  h1: ["Google AI Overview", "Checker"],
  source: "ai-overview-checker",
  title: "AI Overview Checker: Does Google Show One & Cite You?",
  description:
    "Free AI Overview checker. Enter any Google search and see if it triggers an AI Overview in your country, what it says, which sources it links and whether yours is one.",
  keywords: ["AI Overview checker", "check Google AI Overview", "does my keyword have an AI Overview", "AI Overview citation checker", "Google AI Overview sources", "SGE checker", "AI Overview tracker free", "am I cited in AI Overview", "AI Overview by country", "Google AI Overview test"],
  lead: "Type any Google search and see, live, whether it shows an AI Overview, what Google’s AI says, which pages it links, and whether your website is one of them.",
  takeaways: [
    "AI Overviews appear above the normal results for many question-style searches, and they link a handful of sources.",
    "Whether one appears depends on the search, the country, the language and the moment, so check the searches your customers actually type.",
    "Being linked in the AI Overview can matter more than ranking first below it, because it’s what people read first.",
    "Pages that answer the search directly and early, with specific facts, are the ones Google tends to link.",
  ],
  heroChecks: ["Whether a search triggers an AI Overview, by country and language", "The full AI Overview text and every linked source", "Whether your website is cited, and in what position"],
  formTitle: "Check a Google AI Overview",
  formLead: "One live Google search on mobile. Results in about 20 seconds.",
  sections: [
    {
      id: "what-is-an-ai-overview-checker",
      title: "What is an AI Overview checker?",
      blocks: [
        { p: "Google’s AI Overviews are AI-written summaries that appear at the top of some search results, with links to the pages they draw on. An AI Overview checker runs a real Google search for you and shows whether an AI Overview appears, what it says and which websites it links." },
        { p: "Because AI Overviews vary by country, language and device, our checker lets you choose where to search from and uses a mobile search, where most local searches happen." },
      ],
    },
    {
      id: "why-check-google-ai-overviews",
      title: "Why check Google AI Overviews?",
      blocks: [
        { list: ["They sit above everything else, so they shape what people think before they see any link.", "They link only a few sources, so being one of them is valuable and being left out is costly.", "They don’t appear for every search, so you need to know which of your important searches have one.", "Your rank-tracking tool may show you in position one while the AI Overview above you recommends a competitor."] },
      ],
    },
    {
      id: "how-the-ai-overview-checker-works",
      title: "How does the AI Overview checker work?",
      blocks: [
        { steps: [["Your search", "Type the search exactly as a customer would, and choose a country and language."], ["A live Google search", "We run it on Google mobile through a search data provider, at that moment, and ask for the AI Overview to load."], ["Read the AI Overview", "If one appears, we capture its text and every source it links, in order."], ["Match your site", "If you enter your website, we tell you whether it’s linked and in what position."]] },
        { note: "AI Overviews can differ between users and change from hour to hour. Each check is a snapshot; track important searches over time." },
      ],
    },
    {
      id: "which-searches-show-ai-overviews",
      title: "Which searches show AI Overviews?",
      blocks: [
        { p: "Google decides search by search. In general, AI Overviews appear more often for:" },
        { list: ["Questions and longer searches: “how much does a new roof cost in Denver”.", "Comparisons and research: “invisalign vs braces for adults”.", "Explanations and advice: “what to do when a pipe bursts”."] },
        { p: "They appear less often for short brand or navigation searches and for some sensitive topics. The only way to know for your searches is to check them." },
      ],
    },
    {
      id: "how-google-chooses-ai-overview-sources",
      title: "How does Google choose AI Overview sources?",
      blocks: [
        { p: "AI Overviews draw on pages already in Google’s index. Google has said there are no special requirements beyond normal SEO: pages must be indexable and eligible to show a snippet. In practice, the linked pages tend to:" },
        { list: ["Answer the question directly, often in the first paragraph.", "Contain specific facts: prices, steps, names, numbers.", "Come from sites Google already trusts for the topic.", "Be well structured with clear headings and lists."] },
      ],
    },
    {
      id: "how-to-get-cited-in-ai-overviews",
      title: "How to get your site cited in AI Overviews",
      blocks: [
        { steps: [["Pick the searches", "Use this checker to find searches that show an AI Overview without your site."], ["Study what’s linked", "Open each linked page and note what it answers and how."], ["Answer better", "Write or improve a page that answers that exact search early and specifically, with your own expertise."], ["Make it eligible", "Indexed in Google, no nosnippet, readable without JavaScript, fast on mobile."], ["Check again", "Re-check after Google has re-crawled the page, usually days to weeks."]] },
      ],
    },
    {
      id: "ai-overviews-by-country-and-language",
      title: "Checking AI Overviews by country and language",
      blocks: [
        { p: "AI Overviews are available in many countries and languages, and the same search can produce a different overview, or none, in each. Choose the country where your customers are and the language they search in. For local businesses, include the city in the search, as customers do." },
      ],
    },
    {
      id: "ai-overviews-vs-featured-snippets",
      title: "AI Overviews vs. featured snippets",
      blocks: [
        { table: { head: ["", "Featured snippet", "AI Overview"], rows: [["What it is", "A quote from one page", "An AI-written summary from several pages"], ["Sources", "One", "Several, linked"], ["Where", "Top of results", "Top of results, above snippets"], ["How to win", "Answer concisely on one page", "Answer specifically, be a trusted source, be indexed"]] } },
      ],
    },
    {
      id: "ai-overviews-vs-ai-mode",
      title: "AI Overviews vs. Google AI Mode",
      blocks: [
        { p: "AI Mode is a separate, conversational search tab where Google’s AI answers at length and follow-up questions are expected. AI Overviews appear inside normal search results. They use similar technology but can link different sources." },
        { p: `The ${LINKS.audit} checks both, along with ChatGPT, Gemini, Perplexity and Claude.` },
      ],
    },
    {
      id: "single-check-vs-ai-overview-tracking",
      title: "One check vs. ongoing AI Overview tracking",
      blocks: [
        { p: `This checker answers “what does the AI Overview say right now?” for one search. To know how often you appear across all the searches that matter, and whether it’s improving, use the ${LINKS.aio}, which checks many customer searches and scores your visibility.` },
      ],
    },
    {
      id: "ai-overview-checker-limitations",
      title: "What an AI Overview check can’t tell you",
      blocks: [
        { list: ["Exactly what every user sees: results can be personalised and vary by location within a country.", "Traffic: an AI Overview link doesn’t guarantee clicks.", "Why Google chose a source: we show what was linked, not Google’s reasoning."] },
        { p: "We show only what we observed in the live search, nothing estimated." },
      ],
    },
    {
      id: "make-your-site-ready-for-ai-overviews",
      title: "Make your site ready for AI Overviews",
      blocks: [
        { p: `Googlebot must be able to crawl your pages, and your content should be in the HTML, not only loaded by JavaScript. Check both with the ${LINKS.readiness}, and add business schema with the ${LINKS.schema}.` },
        { cta: "Check an AI Overview" },
      ],
    },
    {
      id: "how-visibloom-helps-ai-overviews",
      title: "How Visibloom helps you appear in AI Overviews",
      blocks: [
        { cards: [["Track the searches that matter", "Weekly checks of your customers’ searches across AI Overviews, AI Mode and four other AI platforms."], ["See who’s linked instead", "Every source and competitor, with history."], ["Pages written for you", "Drafts aimed at the searches where you’re missing, approved by you."], ["A ranked fix list", "Indexing, content, structured data, reviews and listings."]] },
      ],
    },
  ],
  faqId: "ai-overview-checker-faq",
  faq: [
    ["Is the AI Overview checker free?", "Yes. No signup and no card, with a small hourly limit because each check runs a live Google search."],
    ["How do I know if my keyword has an AI Overview?", "Enter it above with your country and language. We run a live mobile Google search and show the AI Overview if one appears."],
    ["How do I check if my site is cited in an AI Overview?", "Add your website when you check. We list every linked source and highlight yours with its position."],
    ["Why does the AI Overview look different when I search?", "AI Overviews vary by location, language, device, signed-in state and time. Our check is a live snapshot from the country you chose."],
    ["Why didn’t my search show an AI Overview?", "Google doesn’t show them for every search. Short, brand or navigation searches and some sensitive topics often don’t have one. Try the longer questions customers ask."],
    ["Can I opt out of AI Overviews?", "Pages that use nosnippet or similar controls aren’t used, but that also limits your normal snippets. Most businesses are better off aiming to be linked."],
    ["Does Google-Extended affect AI Overviews?", "No. AI Overviews use Googlebot. Google-Extended relates to Gemini training and some grounding."],
    ["How often do AI Overviews change?", "Often. New pages, updates and changes on Google’s side can change the text and the linked sources within days."],
    ["Is this the same as the AI Overviews tracker?", `No. This checks one search instantly. The ${LINKS.aio} checks many customer searches and scores your overall visibility.`],
    ["Which countries can I check?", "Over 20, including the United States, Canada, the UK, Ireland, Australia and most of Western Europe, in seven languages."],
  ],
  final: { title: "See what Google’s AI says about your search", lead: "Live AI Overview, every linked source, and whether you’re one of them. Free, in about 20 seconds." },
};
