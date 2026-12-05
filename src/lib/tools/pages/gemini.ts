import { COMPARE_HEAD, LINKS, features, visibloomHelps, workSteps } from "../shared";
import type { ToolPage } from "../types";

export const gemini: ToolPage = {
  slug: "gemini-visibility-tracker",
  engine: "gemini",
  name: "Gemini",
  label: "Gemini Visibility Tracker",
  h1: ["Gemini Visibility", "Tracker"],
  source: "gemini-tracker",
  title: "Gemini Visibility Tracker: Does Gemini Recommend You?",
  description:
    "Free Gemini visibility tracker. See whether Google Gemini suggests your business, where it ranks you, which competitors it names and which sources it relies on.",
  keywords: ["Gemini visibility tracker", "Gemini rank tracker", "Google Gemini brand mentions", "does Gemini recommend my business", "how to show up in Google Gemini", "how to rank in Gemini", "Gemini SEO", "Gemini AI visibility", "Google AI assistant visibility", "generative engine optimization"],
  lead: "Gemini is Google’s AI assistant, on the web, on Android and inside Google’s apps. See whether it suggests your business, where you rank, and who it suggests instead.",
  takeaways: [
      "Gemini can ground its answers in Google Search and Google’s business data, so your Google presence carries extra weight.",
      "A complete Google Business Profile, recent reviews and pages Google has indexed are the foundations for Gemini visibility.",
      "Gemini’s suggestions differ from ChatGPT’s and Perplexity’s, so check it on its own rather than assuming one result fits all.",
      "The tracker shows your mentions, position, competitors and the websites behind Gemini’s answers."
  ],
  heroChecks: ["Whether Gemini mentions your business, and where it ranks you", "Which competitors Gemini suggests instead of you", "Which websites Gemini relies on for your category"],
  formTitle: "Run a free Gemini visibility check",
  formLead: "Find out whether Google Gemini recommends your business when customers ask about what you sell.",
  sections: [
    {
      id: "what-is-a-gemini-visibility-tracker",
      title: "What is a Gemini visibility tracker?",
      blocks: [
        { p: "A Gemini visibility tracker measures how Google’s AI assistant talks about your business. It asks Gemini the questions a customer would, reads the replies, and records whether you’re named, how high, who else is named, and which web pages Gemini leaned on." },
        { p: "It’s a different measurement from your Google ranking. Gemini writes a single reply and names a few businesses, so a company on page one of Google can still be missing from Gemini, and the other way round." },
        { note: "Gemini is one of six platforms in every free report. The same check covers ChatGPT, Google AI Overviews, Google AI Mode, Perplexity and Claude." },
      ],
    },
    {
      id: "why-gemini-visibility-matters-2026",
      title: "Why is Gemini visibility important in 2026?",
      blocks: [
        { p: "Gemini lives where people already are: in the browser, on Android phones, and across Google’s apps. Asking it a question is often quicker than opening a search page, so many customers will meet your category through Gemini without ever seeing a results list." },
        { list: ["It’s on hand at the moment of need. A phone, a quick question, a few suggested businesses: that’s the whole journey for some customers.", "It’s Google’s view of your business. Gemini can use Google Search while it answers, so gaps in how Google understands you show up here.", "It favours complete, consistent information. Businesses with a thorough Google presence have an edge that’s worth checking, not assuming.", "Your competitors may already be the default suggestion in your area."] },
        { p: `Gemini is closely related to Google’s other AI features. To see the search side, use the ${LINKS.aio}.` },
      ],
    },
    {
      id: "how-gemini-chooses-and-cites-sources",
      title: "How does Gemini choose and cite sources?",
      blocks: [
        { p: "Gemini can ground its answers in Google Search: it looks things up while it writes, then shows sources or a “double-check” option for some claims. For local questions it can also draw on Google’s place information, like business profiles and reviews." },
        { h3: "Signals that help Gemini suggest you" },
        { list: ["A complete Google Business Profile with the right categories, services, hours and areas", "Plenty of recent, genuine reviews, with replies", "A website that Google has indexed and understands, with clear service and location pages", "The same details on every directory and listing", "Mentions on trusted local and industry websites"] },
        { h3: "Things that hold you back" },
        { list: ["A thin or out-of-date profile", "Inconsistent names, addresses or phone numbers across the web", "Pages that are blocked from Google or hard to understand", "Few independent sources that talk about you"] },
        { p: "One technical note: Google-Extended is a robots.txt setting for how Google’s AI models use your content. It doesn’t remove you from Google Search, and blocking it is rarely what a local business wants." },
      ],
    },
    {
      id: "explicit-vs-implicit-citations-gemini",
      title: "Understanding explicit and implicit citations",
      blocks: [
        { p: "Gemini can mention you with or without pointing to your site. We record both, because they mean different things." },
        { cards: [["Explicit citation", "Gemini shows your own web page as a source for what it says. Your site is being treated as the evidence."], ["Implicit citation", "Gemini names or describes your business, but the information comes from elsewhere: your Google profile, a review site, a directory, or what the model already knows."]] },
        { p: "For local businesses, implicit mentions are common, because Google’s place data does a lot of the work. If you see those but never an explicit citation, your website is probably not answering customer questions well enough to be the source." },
        { p: "Your report shows which answers named you, which linked you, and which third-party pages mention you." },
      ],
    },
    {
      id: "how-the-gemini-visibility-tracker-works",
      title: "How does the Gemini visibility tracker work?",
      blocks: workSteps("Gemini", "Each question goes to Gemini with Google Search grounding switched on, several times, because the same question can produce different suggestions. We keep every answer and every source."),
    },
    {
      id: "how-to-check-brand-visibility-in-gemini",
      title: "How to check your brand’s visibility in Gemini",
      blocks: [
        { p: "A quick hand check shows you what customers see." },
        { list: ["Open Gemini in a private browser window, or with history turned off, so past chats don’t shape the answer.", "Ask like a customer, without your name: “Find me a reliable [your service] near [your neighbourhood]” or “Which [your service] in [your city] has the best reviews?”", "Repeat each question a few times. Note whether you appear, in what order, and what’s linked.", "Ask “Tell me about [your business]” and check the facts: hours, services, location."], ordered: true },
        { p: "Remember that Gemini may use your location, so results from your office can differ from what a customer across town sees. The tracker uses consistent settings and more runs, so the numbers are comparable over time." },
        { cta: "Check my Gemini visibility" },
      ],
    },
    {
      id: "track-brand-mentions-and-citations-in-gemini",
      title: "How to track brand mentions and citations in Gemini",
      blocks: [
        { p: "Keep the same question set and follow these numbers month to month:" },
        { table: { head: ["Metric", "What it tells you"], rows: [["Mention rate", "Share of Gemini’s answers that name you"], ["Top-pick rate", "How often you’re the first business it suggests"], ["Average position", "Where you appear when you’re named"], ["Explicit citation rate", "How often your website is linked as a source"], ["Share of voice", "Your mentions compared with each competitor’s"]] } },
        { p: "Re-check after profile or website changes. Updates to your Google profile and pages can take time to flow through, so judge the trend over a few weeks rather than the next day." },
      ],
    },
    {
      id: "how-gemini-is-changing-search",
      title: "How Gemini is changing the future of search",
      blocks: [
        { p: "Google is moving from a page of links to an assistant that answers. Gemini is the most direct version of that: no results page at all, just a reply." },
        { list: ["Search inside every app: people can ask Gemini from their phone, their email or their documents, without going to a search engine.", "Answers that act: beyond naming businesses, assistants are starting to help with the next step, like directions or contact details.", "Your Google footprint becomes your pitch: profile, reviews, photos and website all feed what Gemini says about you.", "Fewer chances to be seen: an answer that names three businesses leaves no room for a fourth."] },
        { p: "For a local business, that makes the basics (an accurate profile, real reviews, clear pages) more valuable, not less." },
      ],
    },
    {
      id: "gemini-seo-vs-geo",
      title: "Gemini SEO vs. generative engine optimization (GEO)",
      blocks: [
        { p: "“Gemini SEO” is a newer search term; the practice behind it is generative engine optimization (GEO). Because Gemini sits on top of Google’s data, it’s where classic SEO and GEO overlap the most." },
        { table: { head: COMPARE_HEAD, rows: [["Goal", "Rank in Google’s results", "Be suggested and cited in Gemini’s answers"], ["Main inputs", "Pages, links, technical health", "Pages, plus profile, reviews and consistent facts"], ["Local factor", "Map pack ranking", "Being one of the few businesses named"], ["How you measure it", "Positions and clicks", "Mentions, top picks, citations, share of voice"], ["Stability", "Fairly steady", "Varies between asks; needs repeated checks"]] } },
        { p: "If your Google SEO is solid, you’re partway there. GEO adds the question you can’t answer from Search Console: does Gemini actually say your name?" },
      ],
    },
    {
      id: "how-to-improve-gemini-rankings",
      title: "Best practices to improve Gemini rankings",
      blocks: [
        { list: ["Finish your Google Business Profile. Primary and secondary categories, every service, service areas, hours, attributes, photos and a plain-English description.", "Reply to reviews, and keep them coming. Ask happy customers; never buy or fake reviews.", "Match your details everywhere. Business name, address, phone and services identical on your site, Google and directories.", "Give each service and area its own page. Answer cost, timing and “what’s included” questions in plain words.", "Add structured data. schema.org LocalBusiness, Service and FAQ markup help Google read your facts.", "Make sure Google can index you. Check Search Console for pages that are excluded or blocked.", "Earn local mentions. Local news, community sites, suppliers and associations are all signals that you’re real and trusted."], ordered: true },
        { p: "Your free report puts these in order for your business, based on where Gemini named competitors instead of you." },
      ],
    },
    {
      id: "how-to-get-cited-by-gemini",
      title: "How to get your website cited by Gemini",
      blocks: [
        { p: "When Gemini grounds an answer in Search, it picks pages that support what it’s saying. Make yours the obvious choice." },
        { steps: [["Find the gaps", "Use your report to list questions where Gemini linked other sites, or no site, and didn’t mention you."], ["Answer in your first paragraph", "Write a page whose opening lines answer the question directly, then add detail."], ["Be locally specific", "Name the areas you serve, local landmarks or regulations, and real examples. Generic copy is easy to skip."], ["Make it indexable", "Check the page is indexed in Google, uses clear headings and structured data, and loads fast on mobile."], ["Connect it", "Link it from your Google Business Profile, homepage and related pages."]] },
        { p: "Give it a few weeks, then re-check. Look at the citation rate across runs, not a single answer." },
      ],
    },
    {
      id: "gemini-visibility-tracker-features",
      title: "Core features of the Gemini visibility tracker",
      blocks: features("Gemini", [
        ["Grounded answers", "Every question is asked with Google Search grounding, so you see what Gemini says when it looks things up."],
        ["Fact check on your business", "Read what Gemini says about you and catch wrong hours, services or locations."],
      ]),
    },
    {
      id: "track-competitor-visibility-in-gemini",
      title: "How to track competitor visibility in Gemini",
      blocks: [
        { p: "Gemini usually names only a few businesses, so knowing exactly who takes those spots is the point." },
        { list: ["Who Gemini suggests most for your questions, ranked by share of voice", "The questions where a competitor is named and you aren’t", "The sources Gemini linked alongside them, which hint at why it trusts them"] },
        { p: `A competitor who wins on Gemini often wins on Google AI Overviews too, but not always. The ${LINKS.competitors} tool compares them across every platform at once.` },
      ],
    },
    {
      id: "how-visibloom-improves-gemini-visibility",
      title: "How Visibloom helps improve your Gemini visibility",
      blocks: visibloomHelps("Gemini", "Gemini leans on how well Google understands your business, so we focus on your pages, your reviews and consistent facts across the web."),
    },
  ],
  faqId: "gemini-visibility-faq",
  faq: [
    ["How do I check if Google Gemini recommends my business?", "Enter your website in the form above. We ask Gemini your customers’ questions with Google Search grounding, several times each, and show every answer that named you and who was named instead."],
    ["Is the Gemini visibility tracker free?", "Yes. No credit card and no signup. The report is emailed to you, and you can run up to 3 free checks a day."],
    ["Does my Google ranking affect whether Gemini mentions me?", "It helps, because Gemini can use Google Search, but it isn’t the same. Gemini names only a few businesses, so you can rank well on Google and still be left out."],
    ["Does Google Business Profile matter for Gemini?", "For local businesses it’s one of the most important places to start: a complete, accurate profile with recent reviews gives Google, and Gemini, clear facts about you."],
    ["How do I get my business to show up in Gemini?", "Complete your Google Business Profile, keep your details identical everywhere, publish clear service and area pages, add structured data, and earn genuine reviews and local mentions."],
    ["What’s the difference between Gemini and Google AI Overviews?", "AI Overviews are summaries at the top of some Google search results. Gemini is Google’s separate assistant that people chat with. Both are in the free report."],
    ["Should I block Google-Extended?", "Google-Extended controls how Google’s AI models use your content. It doesn’t remove you from Search. Most local businesses that want to be recommended shouldn’t block it."],
    ["Why does Gemini show different businesses to different people?", "Answers can depend on location, wording and simply when you ask. We run each question several times with consistent settings so you can compare fairly."],
    ["How long does it take to improve Gemini visibility?", "Profile and website changes need time to be picked up, so expect weeks rather than days, and judge by the trend across several checks."],
    ["Can I see which competitors Gemini suggests instead of me?", "Yes. The report lists every business Gemini named, how often, and on which questions."],
    ["Why is my Gemini visibility score 0%?", "Gemini didn’t name you in any answer we checked. It usually comes down to an incomplete profile, inconsistent listings, thin pages, or few third-party mentions."],
    ["Does Visibloom guarantee Gemini rankings?", "No one can. Gemini decides what to say and answers change. We measure carefully and help you improve the odds."],
    ["Does the free check cover other AI platforms?", `Yes: ChatGPT, Google AI Overviews, Google AI Mode, Perplexity and Claude. See also the ${LINKS.chatgpt} and the ${LINKS.perplexity}.`],
  ],
  final: { title: "Is Gemini suggesting your competitors instead of you?", lead: "See how Google’s AI assistant sees your business, where competitors are winning, and what to fix. Start with your free Gemini visibility report." },
};
