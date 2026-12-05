import { LINKS } from "../shared";
import type { ToolPage } from "../types";

// Citation source finder and AI share of voice calculator.

export const sources: ToolPage = {
  slug: "ai-citation-source-finder",
  badge: "src",
  name: "AI citation sources",
  label: "AI Citation Source Finder",
  h1: ["Which Sites Does AI", "Cite in Your Industry?"],
  source: "citation-sources",
  title: "AI Citation Source Finder: Sites ChatGPT Cites",
  description:
    "Free AI citation source finder. See which websites ChatGPT and Google’s AI Overviews cite when recommending businesses like yours, and where to get listed.",
  keywords: ["AI citation sources", "what sources does ChatGPT use", "which websites does ChatGPT cite", "AI Overview sources", "AI citations local business", "where does ChatGPT get information", "citation source finder", "sources AI search uses", "get cited by AI", "LLM citation sources"],
  lead: "See which websites ChatGPT and Google’s AI Overviews cite when people ask for the best business like yours, so you know exactly where to be listed, reviewed and mentioned.",
  takeaways: [
    "AI search answers lean on a fairly small set of sites for each category and area: directories, review sites, local media and “best of” lists.",
    "Being listed and well reviewed on those sites gives AI more reasons to name you.",
    "The sources differ by industry and city, so check yours rather than relying on generic lists.",
    "Sources change over time; re-check every few months.",
  ],
  heroChecks: ["Real questions to ChatGPT and Google’s AI Overviews", "Every cited website, counted and grouped by type", "Shows whether your own site is cited"],
  formTitle: "Find the sources AI cites",
  formLead: "What you do and where. About 40 seconds.",
  sections: [
    {
      id: "what-is-an-ai-citation",
      title: "What is an AI citation?",
      blocks: [
        { p: "When ChatGPT searches the web or Google shows an AI Overview, the answer usually links to the pages it drew on. Those links are citations. They show which websites the AI trusts for questions about your category and area." },
      ],
    },
    {
      id: "why-ai-sources-matter",
      title: "Why the sources AI cites matter to you",
      blocks: [
        { p: "If AI keeps citing the same directory, review site or local list when recommending businesses like yours, being on that site, with good reviews and correct details, is one of the most direct ways into its answers. If you’re missing from the sources, you’re often missing from the answer." },
      ],
    },
    {
      id: "how-the-source-finder-works",
      title: "How does the source finder work?",
      blocks: [
        { steps: [["Three customer questions", "Such as “best family dentist in Austin” and “top rated family dentist in Austin with good reviews”."], ["Ask the AI platforms", "Each question goes to ChatGPT with web search and to Google, where we read any AI Overview."], ["Count the sources", "Every cited website, counted once per answer, grouped by type."], ["Your site", "If you add your website, we show whether it’s cited."]] },
      ],
    },
    {
      id: "types-of-ai-sources",
      title: "The kinds of sites AI cites",
      blocks: [
        { cards: [["Reviews & directories", "Yelp, Tripadvisor, Healthgrades, Avvo, Angi and industry directories."], ["Platforms & social", "Google, Facebook, Instagram, YouTube."], ["Forums", "Reddit and Quora threads where people recommend businesses."], ["News & media", "Local news, magazines and “best of” lists."], ["Websites & blogs", "Business websites, local blogs and comparison articles."], ["Reference", "Wikipedia and similar sources."]] },
      ],
    },
    {
      id: "how-to-get-cited-by-ai",
      title: "How to get on the sources AI cites",
      blocks: [
        { steps: [["Claim your profiles", "On every directory and review site in your results."], ["Complete them", "Same name, address and phone, services, photos, hours."], ["Earn reviews there", `Ask customers on the sites that matter most. Use the ${LINKS.reviewKit}.`], ["Get onto lists", "See who writes the local “best of” articles and whether you can be considered."], ["Make your site citable", `Clear service pages and FAQs, and open access for AI bots. Check with the ${LINKS.readiness}.`]] },
        { note: "Don’t pay for fake reviews or placements that pretend to be independent. It breaks platform rules and consumer law in many countries." },
      ],
    },
    {
      id: "chatgpt-vs-ai-overview-sources",
      title: "Do ChatGPT and Google cite the same sources?",
      blocks: [
        { p: `Often not. Google’s AI Overviews draw on Google’s index; ChatGPT uses its own search. The table shows which platform cited each site, so you can cover both. Check any single search with the ${LINKS.aioCheck}.` },
        { cta: "Find the sources AI cites" },
      ],
    },
    {
      id: "how-visibloom-helps-sources",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Source map", "The sites behind every AI answer in your market, tracked weekly."], ["Competitor sources", "Where competitors are listed that you aren’t."], ["AI visibility tracking", "Six AI platforms, every week."], ["Ranked fix list", "Listings, reviews and content, by impact."]] },
      ],
    },
  ],
  faqId: "citation-source-finder-faq",
  faq: [
    ["Is the AI citation source finder free?", "Yes, with no signup and a small hourly limit, because each check runs real AI searches."],
    ["Which AI platforms does it check?", "ChatGPT with web search and Google’s AI Overviews."],
    ["How many questions does it ask?", "Three “best” and “recommended” questions for your category and area, on each platform."],
    ["Why isn’t my website cited?", `AI tends to cite directories and review sites for “best” questions. Make sure you’re listed there, and that your own site is clear and readable by AI. Check with the ${LINKS.readiness}.`],
    ["Are the site types accurate?", "They’re assigned automatically from the domain, so treat them as a guide."],
    ["Will I get the same results every time?", "No. AI answers vary between runs, so treat each check as a snapshot."],
    ["Can I download the list?", "Yes, as a CSV, or copy the domains."],
    ["Does it work for online businesses?", "Yes. Leave the city empty to ask about the best businesses in your category generally."],
  ],
  final: { title: "Be where AI looks", lead: "The websites ChatGPT and Google’s AI cite for your industry and area. Free, in about 40 seconds." },
};

export const sovCalc: ToolPage = {
  slug: "ai-share-of-voice-calculator",
  kind: "utility",
  badge: "%",
  name: "share of voice",
  label: "AI Share of Voice Calculator",
  h1: ["AI Share of Voice", "Calculator"],
  source: "sov-calculator",
  title: "AI Share of Voice Calculator (Free, No Signup)",
  description:
    "Free AI share of voice calculator. Enter how often AI names you and your competitors and see your share of voice and mention rate, side by side.",
  keywords: ["AI share of voice", "share of voice calculator", "AI share of voice calculator", "LLM share of voice", "share of model", "AI visibility metric", "brand mentions in AI", "how to measure AI visibility", "share of voice formula", "competitor share of voice"],
  lead: "Turn your AI checks into one comparable number: the share of AI mentions you get versus your competitors, plus how often each of you is named at all.",
  takeaways: [
    "AI share of voice compares how often AI names you with how often it names your competitors.",
    "Mention rate, the share of answers that name you, is the better number to track yourself over time.",
    "Both are only as good as the questions behind them: use realistic customer questions, asked more than once.",
    "Watch the trend, not one snapshot: AI answers vary from run to run.",
  ],
  heroChecks: ["Share of voice and mention rate for up to 10 businesses", "Clear bars, ranked, with you highlighted", "Runs in your browser; nothing is sent to us"],
  formTitle: "Calculate your AI share of voice",
  formLead: "Enter how many AI answers you checked and how often each business was named.",
  sections: [
    {
      id: "what-is-ai-share-of-voice",
      title: "What is AI share of voice?",
      blocks: [
        { p: "AI share of voice is the share of AI mentions that go to your business, compared with your competitors, across a set of customer questions. If AI names you 6 times and your three competitors 14 times in total, you have 30% share of voice in that group." },
      ],
    },
    {
      id: "share-of-voice-formula",
      title: "The formulas",
      blocks: [
        { table: { head: ["Metric", "Formula", "Use it for"], rows: [["Share of voice", "Your mentions ÷ mentions of all businesses compared", "Comparing yourself with competitors"], ["Mention rate", "Answers naming you ÷ answers checked", "Tracking yourself over time"]] } },
      ],
    },
    {
      id: "how-to-get-the-numbers",
      title: "How to get the numbers",
      blocks: [
        { steps: [["Choose questions", `5–10 questions customers ask, like “best family dentist in Austin”. Find ideas with the ${LINKS.prompts}.`], ["Ask the AI platforms", `Ask each one, or run them through the ${LINKS.geo}, which asks several times and counts mentions for you.`], ["Count mentions", "For each answer, note which businesses are named."], ["Enter the totals here", "Answers checked, and how many named each business."]] },
      ],
    },
    {
      id: "share-of-voice-vs-mention-rate",
      title: "Share of voice vs mention rate",
      blocks: [
        { p: "Share of voice depends on which competitors you include: add a new competitor and everyone’s share drops. Mention rate doesn’t, which makes it the better number to track month to month. Use share of voice to see who’s winning, and mention rate to see whether you’re improving." },
      ],
    },
    {
      id: "what-is-a-good-ai-share-of-voice",
      title: "What’s a good AI share of voice?",
      blocks: [
        { p: "There’s no universal benchmark: it depends on how many competitors you include and how crowded your market is. A useful goal is to be among the businesses AI names most often for your main questions, and to see your mention rate rise over time." },
      ],
    },
    {
      id: "how-to-increase-ai-share-of-voice",
      title: "How to increase your AI share of voice",
      blocks: [
        { list: ["Get listed and reviewed on the sites AI cites for your category.", "Publish clear pages for each service and area you cover.", "Keep your details consistent across your site and listings.", "Make sure AI search bots can read your site.", "Earn mentions in local media and “best of” lists."] },
        { p: `Find out which sites AI cites with the [AI citation source finder](/ai-citation-source-finder), and who wins instead of you with the ${LINKS.competitors}.` },
        { cta: "Calculate my share of voice" },
      ],
    },
    {
      id: "how-visibloom-helps-sov",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Automatic share of voice", "Calculated weekly across six AI platforms, no counting by hand."], ["Competitor tracking", "Who gains and loses mentions over time."], ["Source map", "The sites behind each competitor’s mentions."], ["Ranked fix list", "What to do next, by impact."]] },
      ],
    },
  ],
  faqId: "sov-calculator-faq",
  faq: [
    ["Is the AI share of voice calculator free?", "Yes. It runs in your browser with no signup."],
    ["What is share of voice in AI search?", "The share of AI mentions that go to your business compared with the competitors you include."],
    ["How is it different from mention rate?", "Mention rate is the share of answers that name you, regardless of competitors. It’s better for tracking yourself over time."],
    ["How many questions should I use?", "At least 5–10 realistic customer questions, each asked more than once if you can."],
    ["Where do I get the counts?", `Ask the AI platforms yourself, or use the ${LINKS.geo}, which counts mentions for you.`],
    ["Can I compare more than 3 competitors?", "Yes, up to 10 businesses in total."],
    ["What if a business is named twice in one answer?", "Count it once per answer. Share of voice is about how many answers name each business."],
    ["Is this the same as social media share of voice?", "Same idea, different channel: here the mentions are in AI answers instead of social posts or ads."],
  ],
  final: { title: "One number for your AI visibility", lead: "Share of voice and mention rate for you and your competitors, in seconds, free." },
};
