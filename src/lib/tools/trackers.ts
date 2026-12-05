import type { EngineId } from "@/lib/scan/types";

// Content for the public "<AI> visibility tracker" SEO pages. One template renders
// them all (src/components/tools/tracker-page.tsx); what differs is written per AI,
// because each one picks businesses differently and people search for them in
// different words. Keep every claim true to what the free scan measures:
// mentions, ranking position, competitors, direct and third-party citations.

type Pair = [string, string];

export type Tracker = {
  slug: string; // URL path, no leading slash
  engine: EngineId;
  name: string; // "ChatGPT"
  label: string; // "ChatGPT Visibility Tracker"
  source: string; // lead tag
  title: string; // <title> without the brand
  description: string;
  keywords: string[];
  lead: string;
  heroChecks: string[];
  formLead: string;
  intro: string[];
  whatIs: string;
  metrics: Pair[];
  asks: string[];
  how: { title: string; paras: string[]; points: Pair[] };
  matters: { lead: string; cards: Pair[] };
  rank: { title: string; lead: string; items: string[]; cta: string };
  steps: Pair[];
  improve: Pair[];
  faq: Pair[];
  final: { title: string; lead: string };
};

const metrics = (n: string, rank = "Where you appear in the list of businesses it recommends: first, third, or not at all."): Pair[] => [
  ["AI visibility score", `One number, 0 to 100, for how visible you are across the ${n} questions that matter to your business.`],
  ["Brand mentions", `How often ${n} names your business in its answers.`],
  ["Direct citations", `Answers that link to or quote your own website.`],
  ["Third-party citations", `The other websites ${n} cites, which shape who it recommends in your category.`],
  ["Ranking position", rank],
  ["Competitor visibility", `Every business ${n} names instead of you, and its share of the recommendations.`],
  [`How ${n} describes you`, `The actual answers, word for word, so you can see what ${n} says about your business.`],
];

const steps = (n: string): Pair[] => [
  ["Website analysis", "We read your website to understand your business, products, services, customers and industry."],
  ["Business and topic identification", "We find the topics, problems and buying intentions that matter for your business, and you confirm them."],
  ["Customer question generation", `We write the questions real customers ask ${n} about businesses like yours, based on live research into how people ask.`],
  ["AI response analysis", `Each question goes to ${n} more than once, because answers change. We record mentions, rank, citations and competitors.`],
  ["Results and recommendations", "You get a visibility report with ranked, practical fixes, emailed to you and ready to share."],
];

const sharedFaq = (n: string): Pair[] => [
  [`Is the ${n} visibility tracker free?`, "Yes. The check is free, with no credit card and no signup. We email the report to you. You can run up to 3 free checks a day."],
  [`Does the free check only cover ${n}?`, `No. The same free report covers ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, so you can compare ${n} with the other AI assistants your customers use.`],
  [`Can I see which competitors ${n} recommends instead of me?`, `Yes. The report lists every business ${n} named for your questions, how often each one came up, and their share of the recommendations compared with yours.`],
  [`Why is my ${n} visibility score 0%?`, `A score of 0% means ${n} didn’t name your business in any of the answers we checked. It’s common for small and local businesses, and it usually points to fixable gaps: thin service pages, missing structured data, or no presence on the sites ${n} cites.`],
  [`Does Visibloom guarantee ${n} rankings?`, `No one can. ${n}’s answers change between asks and over time. That’s why we ask each question more than once and show how sure each number is, then help you improve the odds.`],
  ["What is the difference between SEO and GEO?", "SEO (search engine optimization) helps your website rank in search results. GEO (generative engine optimization) helps your business get named and cited in AI answers from ChatGPT, Gemini, Perplexity and Google’s AI. Good GEO builds on good SEO."],
];

const matterCards = (n: string): Pair[] => [
  ["Customer acquisition", "Reach people while they’re actively researching what to buy and who to hire."],
  ["Brand authority", `Find out whether ${n} treats your business as a relevant, credible choice.`],
  ["Competitive advantage", `See exactly where competitors get recommended by ${n} and you don’t.`],
  ["Revenue opportunities", "Find the high-intent questions that could bring you new customers."],
];

export const TRACKERS: Tracker[] = [
  {
    slug: "chatgpt-visibility-tracker",
    engine: "chatgpt",
    name: "ChatGPT",
    label: "ChatGPT Visibility Tracker",
    source: "chatgpt-tracker",
    title: "ChatGPT Visibility Tracker (Free): Does ChatGPT Recommend Your Business?",
    description:
      "Free ChatGPT visibility tracker. See if ChatGPT mentions and recommends your business, where you rank, which competitors it names instead, and which websites it cites. No card, no signup.",
    keywords: ["ChatGPT visibility tracker", "ChatGPT rank tracker", "ChatGPT brand mentions", "does ChatGPT recommend my business", "how to show up in ChatGPT", "how to rank in ChatGPT", "ChatGPT SEO", "AI visibility checker", "generative engine optimization", "GEO tool"],
    lead: "Discover how visible your brand is in ChatGPT. Track brand mentions, website citations, ranking positions, and the questions that drive AI-powered recommendations.",
    heroChecks: ["Does ChatGPT mention your business, and where does it rank you?", "Which competitors ChatGPT recommends instead of you", "Which websites ChatGPT cites when it answers"],
    formLead: "Find out whether ChatGPT recommends your business when customers search for what you sell.",
    intro: [
      "The way customers find businesses is changing. Instead of only typing keywords into a search engine, people now ask ChatGPT for recommendations, product comparisons and help deciding who to buy from.",
      "But do you know whether ChatGPT recommends your business?",
      "Visibloom shows you how your brand appears in AI-generated answers, how you compare with competitors, and what to do to be recommended more often.",
    ],
    whatIs:
      "The Visibloom ChatGPT visibility tracker is a free tool that measures your brand’s presence in ChatGPT’s answers. It reads your website, works out the questions your customers ask, and checks how often your business is named, and how highly, when ChatGPT answers them.",
    metrics: metrics("ChatGPT", "Where you appear in ChatGPT’s list of recommendations: first, third, or not at all."),
    asks: ["What’s the best [your service] near me?", "Which [your service] company should I hire in [your city]?", "Who is the most trusted [your service] for small businesses?", "What are good alternatives to [your competitor]?", "Which [your service] offers the best value?"],
    how: {
      title: "How ChatGPT decides which businesses to recommend",
      paras: [
        "When someone asks ChatGPT for a recommendation, it often searches the web before it answers, then writes one reply that names a handful of businesses. There’s no page two: if you’re not in that short list, the customer never hears of you.",
        "What ChatGPT already knows, and what it finds when it searches, both shape the answer. Businesses that are described clearly and consistently across the web, and that show up on the sites ChatGPT trusts, get named more often.",
      ],
      points: [
        ["Clear, consistent facts", "Your name, services, location and contact details match everywhere they appear."],
        ["Pages that answer questions", "Service pages and FAQs that answer what customers ask, in plain words."],
        ["Trusted third-party mentions", "Reviews, directories, local press and industry sites that talk about you."],
      ],
    },
    matters: { lead: "Search is shifting from finding websites to getting direct answers. Businesses aren’t only competing for Google’s first page any more; they’re competing to be the name ChatGPT recommends.", cards: matterCards("ChatGPT") },
    rank: {
      title: "ChatGPT rank tracker: monitor your ranking positions",
      lead: "Being mentioned is only half of it. Where you appear compared with competitors tells you far more. Visibloom shows you:",
      items: ["Your position in ChatGPT’s recommendations", "Which questions bring up your brand", "Which competitors appear ahead of you", "How your visibility changes over time (with a free account)", "What could move you up"],
      cta: "Check my ChatGPT rankings",
    },
    steps: steps("ChatGPT"),
    improve: [
      ["Strengthen your brand identity", "Say clearly what you do, where, and for whom, on your website and everywhere your business is listed. Keep your name, address and phone number identical across the web."],
      ["Create authoritative content", "Publish accurate pages that directly answer your customers’ questions: one page per service, with prices, areas served and FAQs."],
      ["Build third-party authority", "Earn genuine mentions on reputable publications, industry directories, review platforms and local sites, especially the ones ChatGPT already cites."],
      ["Improve your website structure", "Make your site easy for search engines and AI to read: clear headings, schema.org structured data, fast pages, and nothing important hidden behind scripts."],
      ["Close competitor visibility gaps", "Find the questions where competitors are recommended and you’re missing, and use them to decide what to fix first."],
      ["Keep monitoring", "AI answers keep changing. Check your visibility, citations and competitors regularly so you catch new opportunities and losses early."],
    ],
    faq: [
      ["What is ChatGPT visibility?", "ChatGPT visibility is how often, and how prominently, your business shows up in ChatGPT’s answers when people ask questions your customers really ask, like “best plumber near me” or “which accountant is good for small businesses”."],
      ["How do I check if ChatGPT recommends my business?", "Enter your website above. Visibloom writes the questions your customers ask, puts each one to ChatGPT more than once, and shows you every answer that named you, every answer that named a competitor instead, and where you ranked."],
      ["What is a direct citation?", "A direct citation is when ChatGPT links to or quotes your own website as a source in its answer."],
      ["What is an indirect (third-party) citation?", "An indirect citation is when ChatGPT cites another website, such as a review site, directory, publication or forum, that talks about businesses like yours. Those sites shape who ChatGPT recommends, so being listed on them matters."],
      ["How do I rank higher in ChatGPT?", "Answer your customers’ questions clearly on your own site, add structured data (schema.org), keep your business details the same everywhere, collect genuine reviews, and earn mentions on the sites ChatGPT already cites for your category. The report ranks these fixes for your business."],
      ["How do I get my business mentioned by ChatGPT?", "ChatGPT tends to recommend businesses it can find clear, consistent and trusted information about. Start with the questions where competitors are named and you aren’t; those are listed in your report with the sources ChatGPT used."],
      ["How often do ChatGPT answers change?", "Often. The same question can get a different answer minutes later, and answers shift as ChatGPT’s models and web sources update. Checking once tells you where you stand; tracking over time tells you whether your fixes are working."],
      ["Is ChatGPT SEO different from Google SEO?", "They overlap. Google rewards pages that rank for keywords; ChatGPT builds an answer from several sources and names the businesses it trusts. Clear answers, structured data, reviews and third-party mentions help with both."],
      ...sharedFaq("ChatGPT"),
    ],
    final: { title: "Is ChatGPT recommending your competitors instead of you?", lead: "See how AI sees your business, where competitors are winning, and what you can do about it. Start with your free ChatGPT visibility report." },
  },

  {
    slug: "perplexity-visibility-tracker",
    engine: "perplexity",
    name: "Perplexity",
    label: "Perplexity Visibility Tracker",
    source: "perplexity-tracker",
    title: "Perplexity Visibility Tracker (Free): Is Perplexity Citing Your Business?",
    description:
      "Free Perplexity visibility tracker. See if Perplexity AI mentions your business, cites your website as a source, where you rank, and which competitors and sites it uses instead. No card, no signup.",
    keywords: ["Perplexity visibility tracker", "Perplexity rank tracker", "Perplexity AI citations", "how to get cited by Perplexity", "does Perplexity recommend my business", "Perplexity SEO", "rank in Perplexity AI", "Perplexity brand mentions", "AI search visibility", "answer engine optimization"],
    lead: "See whether Perplexity names your business and cites your website. Track mentions, source citations, ranking positions and the competitors Perplexity sends customers to instead.",
    heroChecks: ["Does Perplexity name your business, and in what position?", "Is your website one of the sources Perplexity cites?", "Which competitors and websites Perplexity relies on instead"],
    formLead: "Find out whether Perplexity recommends your business, and whether it cites your website when it does.",
    intro: [
      "Perplexity is an answer engine: ask it a question and it searches the web, reads the results and writes an answer with numbered sources beside it. People use it to research purchases, compare providers and pick who to call.",
      "Because every answer shows its sources, Perplexity is a two-way opportunity. You can be named in the answer, and your website can be one of the cited sources that people click through to.",
      "Visibloom shows you both: when Perplexity recommends you, when it cites you, and which businesses and websites win when it doesn’t.",
    ],
    whatIs:
      "The Visibloom Perplexity visibility tracker is a free tool that measures how your business appears in Perplexity AI. It works out the questions your customers ask, puts them to Perplexity, and records whether you’re named, where you rank, and which sources Perplexity cites, including your own site.",
    metrics: metrics("Perplexity", "Where you appear in Perplexity’s answer: the first business named, further down, or not at all."),
    asks: ["Who are the best-rated [your service] companies in [your city]?", "Compare [competitor] vs [competitor] for [your service]", "What should I look for when hiring a [your service]?", "Which [your service] has the best reviews?", "Is [your business] any good?"],
    how: {
      title: "How Perplexity chooses which businesses and sources to show",
      paras: [
        "Perplexity searches the live web for nearly every question, so what it says about your category depends on what it can find today, not only what an AI model learned months ago. A page you publish or a listing you fix can start to show up in answers far sooner than with most AI assistants.",
        "Each answer lists its sources. Perplexity leans on pages that answer the question directly: comparison articles, review sites, directories, forum threads like Reddit, and clear business websites. If those pages name your competitors and not you, Perplexity will too.",
      ],
      points: [
        ["Pages Perplexity can read", "Fast, crawlable pages with the answer in the text, not hidden in images or scripts."],
        ["Being on the cited sites", "Reviews, directories, “best of” lists and forum threads for your category and city."],
        ["Specific, factual answers", "Prices, service areas, hours and credentials stated plainly, so they can be quoted."],
      ],
    },
    matters: { lead: "People who use Perplexity are usually researching a decision. A mention, or a cited link to your site, puts you in front of them at exactly that moment.", cards: matterCards("Perplexity") },
    rank: {
      title: "Perplexity rank tracker: your position and your citations",
      lead: "With Perplexity there are two things to track: where you’re named in the answer, and whether your site is one of the sources. Visibloom shows you:",
      items: ["Your position in Perplexity’s answers", "Which questions cite your website as a source", "Which sources Perplexity cites most for your category", "Which competitors are named ahead of you", "How this changes over time (with a free account)"],
      cta: "Check my Perplexity rankings",
    },
    steps: steps("Perplexity"),
    improve: [
      ["Answer the question on your own page", "Perplexity quotes pages that answer clearly. Give each service its own page with what it costs, who it’s for, where you work and the questions customers ask."],
      ["Get onto the sources it already cites", "Your report lists the review sites, directories, articles and threads Perplexity cites for your category. Make sure you’re listed, accurately, on the ones that fit."],
      ["Make your site easy to crawl", "Check that your robots.txt lets AI and search crawlers in, that pages load fast, and that the important text isn’t only inside images or scripts."],
      ["Use structured data", "Add schema.org markup for your business, services, reviews and FAQs, so your facts are unambiguous."],
      ["Earn genuine reviews and mentions", "Recent, real reviews and mentions in local press or industry sites give Perplexity more trustworthy sources that name you."],
      ["Re-check after each change", "Perplexity searches live, so changes can show up quickly. Track your citations and mentions to see what worked."],
    ],
    faq: [
      ["What is Perplexity visibility?", "Perplexity visibility is how often Perplexity AI names your business in its answers, and how often it cites your website as a source, when people ask questions related to what you sell."],
      ["How do I check if Perplexity mentions my business?", "Enter your website above. We put your customers’ questions to Perplexity more than once and show you every answer that named you, every source it cited, and the competitors it named instead."],
      ["How do I get cited by Perplexity?", "Publish pages that directly answer your customers’ questions, make sure your site can be crawled, add structured data, and get listed on the review sites, directories and articles Perplexity already cites for your category."],
      ["What sources does Perplexity cite?", "It varies by question. For businesses it often cites review sites, directories, comparison and “best of” articles, forum threads such as Reddit, and business websites that answer the question well. Your report shows the exact sources for your category."],
      ["How is Perplexity different from ChatGPT?", "Perplexity searches the web for almost every question and always shows its sources, so citations are central. ChatGPT searches for some questions and writes a more conversational answer. Your report covers both."],
      ["Does Perplexity use Google?", "Perplexity runs its own web search and doesn’t simply copy Google’s results, so ranking well on Google doesn’t guarantee you’ll be cited by Perplexity, and the reverse is true too."],
      ["How fast can I improve my Perplexity visibility?", "Because Perplexity reads the live web, a new page or a fixed listing can show up in answers within days or weeks, often faster than with assistants that rely more on what they already learned."],
      ...sharedFaq("Perplexity"),
    ],
    final: { title: "Is Perplexity citing your competitors instead of you?", lead: "See which businesses Perplexity names, which websites it trusts, and how to become one of them. Start with your free Perplexity visibility report." },
  },

  {
    slug: "gemini-visibility-tracker",
    engine: "gemini",
    name: "Gemini",
    label: "Gemini Visibility Tracker",
    source: "gemini-tracker",
    title: "Gemini Visibility Tracker (Free): Does Google Gemini Recommend Your Business?",
    description:
      "Free Gemini visibility tracker. See if Google Gemini mentions and recommends your business, where you rank, which competitors it names, and which websites it cites. No card, no signup.",
    keywords: ["Gemini visibility tracker", "Gemini rank tracker", "Google Gemini brand mentions", "does Gemini recommend my business", "how to show up in Gemini", "Gemini SEO", "rank in Google Gemini", "Gemini AI visibility", "AI visibility checker", "generative engine optimization"],
    lead: "See whether Google Gemini recommends your business. Track brand mentions, citations, ranking positions and the competitors Gemini suggests to your customers.",
    heroChecks: ["Does Gemini mention your business, and where does it rank you?", "Which competitors Gemini suggests instead of you", "Which websites Gemini relies on for your category"],
    formLead: "Find out whether Google Gemini recommends your business when customers ask about what you sell.",
    intro: [
      "Gemini is Google’s AI assistant. It’s on the web, on Android phones and inside Google’s apps, so many of your customers can ask it for a recommendation without opening a search page.",
      "Gemini can ground its answers in Google Search, which means your existing presence on Google matters here, but it doesn’t answer the same way Google’s search results rank. A business on page one of Google can still be missing from Gemini’s answer.",
      "Visibloom shows you how Gemini talks about your business, who it suggests instead, and what to change.",
    ],
    whatIs:
      "The Visibloom Gemini visibility tracker is a free tool that measures your brand’s presence in Google Gemini’s answers. It works out the questions your customers ask, puts each to Gemini more than once, and records whether you’re named, where you rank, and which websites Gemini cites.",
    metrics: metrics("Gemini", "Where you appear in Gemini’s suggestions: first, further down, or not at all."),
    asks: ["Find me a good [your service] near [your neighborhood]", "Which [your service] in [your city] is open on weekends?", "What’s the best-reviewed [your service] around here?", "Recommend a [your service] for a small business", "Who should I call for [specific problem]?"],
    how: {
      title: "How Gemini decides which businesses to recommend",
      paras: [
        "Gemini can look things up with Google Search while it writes, so the information Google holds about your business, from your website to your Google Business Profile and reviews, can feed into its answers.",
        "But Gemini writes one answer and names a few businesses, rather than listing ten blue links. It favours businesses whose details are complete, consistent and backed by other sources, so gaps that barely matter in normal Google rankings can keep you out of Gemini’s short list.",
      ],
      points: [
        ["A complete Google Business Profile", "Correct category, services, hours, areas, photos and recent replies to reviews."],
        ["A website Google understands", "Indexed service pages, clear headings and schema.org structured data."],
        ["Consistent facts across the web", "The same name, address, phone and services on every listing and directory."],
      ],
    },
    matters: { lead: "Gemini sits inside the Google products your customers already use. Being the business it suggests means being found without a click on a search result.", cards: matterCards("Gemini") },
    rank: {
      title: "Gemini rank tracker: monitor your ranking positions",
      lead: "Gemini usually names only a few businesses. Knowing where you sit in that list, and who’s ahead of you, is what matters. Visibloom shows you:",
      items: ["Your position in Gemini’s recommendations", "Which questions bring up your brand", "Which competitors Gemini puts ahead of you", "How your visibility changes over time (with a free account)", "What could move you up"],
      cta: "Check my Gemini rankings",
    },
    steps: steps("Gemini"),
    improve: [
      ["Complete your Google Business Profile", "Fill in every field that applies: primary and secondary categories, services, service areas, hours, photos and a clear description. Reply to reviews."],
      ["Make your website easy for Google to understand", "Make sure your key pages are indexed, use clear headings, and add schema.org structured data for your business, services and FAQs."],
      ["Keep your details identical everywhere", "Your name, address, phone number and services should match on your site, Google, and every directory."],
      ["Answer the questions customers ask", "Publish service and location pages that answer real questions plainly: cost, timing, what’s included, and where you work."],
      ["Earn genuine reviews and mentions", "Recent, real reviews and mentions on trusted local and industry sites give Gemini more reasons to suggest you."],
      ["Track and compare", "Gemini’s answers change. Check regularly, and compare with ChatGPT and Google AI Overviews to see where you’re strongest."],
    ],
    faq: [
      ["What is Gemini visibility?", "Gemini visibility is how often, and how prominently, Google Gemini names your business when people ask it questions related to what you sell."],
      ["How do I check if Gemini recommends my business?", "Enter your website above. We put your customers’ questions to Gemini more than once and show you every answer that named you, the competitors it suggested instead, and where you ranked."],
      ["Does my Google ranking affect Gemini?", "It helps, because Gemini can use Google Search to ground its answers, but it isn’t the same thing. Gemini writes one answer and names a few businesses, so you can rank on Google’s first page and still be missing from Gemini."],
      ["Does Google Business Profile matter for Gemini?", "For local businesses it’s one of the most useful places to start: a complete, accurate profile with reviews gives Google, and Gemini, clear facts about what you do and where."],
      ["How is Gemini different from Google AI Overviews?", "AI Overviews are summaries at the top of some Google search results. Gemini is Google’s separate AI assistant that people chat with. Both are covered in your free report, alongside ChatGPT and Perplexity."],
      ["How do I rank higher in Gemini?", "Complete your Google Business Profile, keep your details consistent everywhere, publish pages that answer customer questions, add structured data, and earn genuine reviews and third-party mentions. The report ranks these fixes for your business."],
      ...sharedFaq("Gemini"),
    ],
    final: { title: "Is Gemini suggesting your competitors instead of you?", lead: "See how Google’s AI assistant sees your business, where competitors are winning, and what to fix. Start with your free Gemini visibility report." },
  },

  {
    slug: "google-ai-overviews-tracker",
    engine: "google_aio",
    name: "Google AI Overviews",
    label: "Google AI Overviews Tracker",
    source: "google-aio-tracker",
    title: "Google AI Overviews Tracker (Free): Are You in Google’s AI Overview?",
    description:
      "Free Google AI Overviews tracker. See if your business appears or is cited in Google’s AI Overviews, which searches show one, which competitors and sites it uses, and how to get included. No card, no signup.",
    keywords: ["Google AI Overviews tracker", "AI Overview rank tracker", "how to appear in Google AI Overviews", "how to get cited in AI Overviews", "Google AI Overview SEO", "AI Overviews visibility", "SGE tracker", "track AI Overviews", "AI Overview citations", "Google AI search visibility"],
    lead: "See whether your business shows up in Google’s AI Overviews. Track which searches trigger one, whether you’re named or cited, and which competitors and websites Google uses instead.",
    heroChecks: ["Which of your customers’ searches show an AI Overview", "Whether the AI Overview names your business or cites your site", "Which competitors and websites Google features instead"],
    formLead: "Find out whether Google’s AI Overviews mention your business when customers search for what you sell.",
    intro: [
      "AI Overviews are the AI-written summaries Google shows at the top of many search results, above the usual links. For the searches that show one, it’s the first thing your customer reads, and often the only thing.",
      "Not every search gets an AI Overview, and the ones that do link to a handful of sources. Ranking on page one isn’t enough on its own: you want to be named in the summary or linked as one of its sources.",
      "Visibloom checks your customers’ real searches, tells you which ones show an AI Overview, and shows who is featured in it.",
    ],
    whatIs:
      "The Visibloom Google AI Overviews tracker is a free tool that checks how your business appears in Google’s AI Overviews. It works out the searches your customers make, checks whether Google shows an AI Overview for each, and records whether you’re named, cited, or missing, and who’s there instead.",
    metrics: [
      ["AI visibility score", "One number, 0 to 100, for how visible you are across the Google searches that matter to your business."],
      ["AI Overview coverage", "Which of your customers’ searches show an AI Overview at all, and which don’t."],
      ["Brand mentions", "How often the AI Overview names your business."],
      ["Direct citations", "AI Overviews that link to your own website as a source."],
      ["Third-party citations", "The other websites Google links in its AI Overviews for your category."],
      ["Competitor visibility", "Every business the AI Overview names instead of you, and its share of mentions."],
      ["What Google says about you", "The AI Overview text, word for word, so you can see how Google summarizes your business."],
    ],
    asks: ["best [your service] near me", "[your service] [your city] cost", "how to choose a [your service]", "[your service] open now", "is [your business] legit"],
    how: {
      title: "How Google chooses what goes into an AI Overview",
      paras: [
        "Google shows AI Overviews when it judges a summary will help, more often for questions than for simple navigational searches. When it does, it builds the summary from pages in its search index and links some of them as sources.",
        "Google says there’s no special markup needed to appear: a page has to be indexed and eligible to show a snippet in normal search. In practice the pages that get linked answer the question directly, are trusted, and match what the searcher is trying to do.",
      ],
      points: [
        ["Indexed, snippet-eligible pages", "Your key pages are in Google’s index and not blocked from showing snippets."],
        ["Direct answers near the top", "Each page answers its question clearly, early, in plain text."],
        ["Strong local signals", "A complete Google Business Profile, consistent listings and genuine reviews."],
      ],
    },
    matters: { lead: "When a search shows an AI Overview, it sits above every other result. Being named or linked there is the new top position.", cards: matterCards("Google’s AI Overviews") },
    rank: {
      title: "AI Overview rank tracker: are you featured or not?",
      lead: "For each of your customers’ searches, Visibloom shows you:",
      items: ["Whether Google shows an AI Overview at all", "Whether you’re named in it, and in what position", "Whether your website is one of the linked sources", "Which competitors and sites are featured instead", "How this changes over time (with a free account)"],
      cta: "Check my AI Overview visibility",
    },
    steps: [
      ["Website analysis", "We read your website to understand your business, products, services, customers and industry."],
      ["Search identification", "We work out the searches your customers type into Google, and you confirm them."],
      ["AI Overview check", "We run each search and record whether Google shows an AI Overview for it."],
      ["Overview analysis", "Where there is one, we record who’s named, which sites are linked, and where you appear, if at all."],
      ["Results and recommendations", "You get a visibility report with ranked, practical fixes, emailed to you and ready to share."],
    ],
    improve: [
      ["Make sure Google can index your pages", "Check your important pages are indexed in Google Search Console and aren’t blocked by robots.txt, noindex or nosnippet."],
      ["Answer the search early and plainly", "Put a direct answer near the top of each page, then the detail. One clear page per service and per area you serve."],
      ["Strengthen your Google Business Profile", "Complete every relevant field, add photos, keep hours accurate, and reply to reviews."],
      ["Add structured data", "Use schema.org markup for your business, services, reviews and FAQs so Google reads your facts correctly."],
      ["Build trust signals", "Genuine reviews, consistent listings, and mentions on reputable local and industry sites help Google trust your pages."],
      ["Track the searches that matter", "AI Overviews come and go by search and over time. Monitor your key searches to see when you’re featured and when a competitor takes your place."],
    ],
    faq: [
      ["What are Google AI Overviews?", "AI Overviews are AI-generated summaries that Google shows at the top of some search results, with links to the sources it used. They used to be called the Search Generative Experience (SGE)."],
      ["How do I check if my business appears in AI Overviews?", "Enter your website above. We run your customers’ searches, record which ones show an AI Overview, and show you whether you’re named or linked, and who is featured instead."],
      ["How do I get my website cited in Google AI Overviews?", "Make sure your pages are indexed and allowed to show snippets, answer the searcher’s question directly near the top of the page, add structured data, and build trust with reviews and reputable mentions. There’s no separate sign-up or special markup."],
      ["Why doesn’t my search show an AI Overview?", "Google only shows one when it thinks a summary will help. Many searches, especially simple or navigational ones, don’t get one. Your report shows which of your customers’ searches do."],
      ["Is ranking #1 on Google enough to be in the AI Overview?", "Not always. The AI Overview can link pages from further down the results, and can name businesses that aren’t the top link. That’s why it’s worth tracking separately."],
      ["What is the difference between AI Overviews and AI Mode?", "AI Overviews appear on top of normal search results. AI Mode is a separate, conversational Google search experience. Your free report checks both, along with ChatGPT, Gemini, Perplexity and Claude."],
      ["Can I opt out of AI Overviews?", "Google’s controls, like nosnippet, limit how your content appears in search features, but they also limit normal snippets. For most local businesses, being included is the goal."],
      ...sharedFaq("Google AI Overviews"),
    ],
    final: { title: "Is Google’s AI Overview featuring your competitors instead of you?", lead: "See which searches show an AI Overview, who Google features, and how to get your business in. Start with your free AI Overviews report." },
  },
];

export const trackerBySlug = (slug: string) => TRACKERS.find((t) => t.slug === slug);
export const TRACKER_SOURCES = TRACKERS.map((t) => t.source);
