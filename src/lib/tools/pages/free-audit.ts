import { COMPARE_HEAD, LINKS, features, visibloomHelps, workSteps } from "../shared";
import type { ToolPage } from "../types";

// The free AI visibility audit: the cross-platform report. Its own form lives in
// src/app/(app)/free-ai-audit/form.tsx; this is the guide around it.

export const freeAudit: ToolPage = {
  slug: "free-ai-audit",
  name: "AI search",
  label: "Free AI Visibility Audit",
  badge: "AI",
  h1: ["Free AI Visibility", "Audit"],
  source: "free-audit",
  title: "Free AI Visibility Audit: AI SEO & GEO Report",
  description:
    "Free AI visibility audit for ChatGPT, Google AI Overviews, AI Mode, Gemini, Perplexity and Claude. See who AI recommends, what it cites and what to fix.",
  keywords: [
    "free AI visibility audit",
    "AI visibility audit",
    "AI SEO audit",
    "GEO audit",
    "generative engine optimization audit",
    "AI search audit",
    "LLM visibility audit",
    "AI brand visibility report",
    "does AI recommend my business",
    "check if ChatGPT recommends my business",
    "AI visibility checker",
    "AI search optimization",
    "answer engine optimization audit",
    "AEO audit",
    "Google AI Overviews visibility",
    "AI share of voice",
    "AI citation audit",
    "local business AI visibility",
  ],
  lead: "One free report across six AI platforms: whether AI recommends your business, who it names instead, which sites it trusts as sources, and the fixes that will move the needle first.",
  takeaways: [
    "An AI visibility audit asks the AI assistants your customers use the questions they really ask, then measures how often your business is named, recommended and cited.",
    "Six platforms are checked in one run: ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, because each one picks businesses differently.",
    "Every question is asked more than once. AI answers change between asks, so one screenshot is not a measurement.",
    "The most useful part is the gap list: the questions where a competitor is recommended and you are not, with the sources AI used to decide.",
    "Most fixes are ordinary, durable work: clear service pages, consistent listings, reviews, structured data and being mentioned on the sites AI already cites.",
  ],
  heroChecks: [
    "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude in one run",
    "Who AI recommends instead of you, and the sites it trusts",
    "A shareable report with a ranked fix list, emailed when it’s ready",
  ],
  formTitle: "Run a free audit",
  formLead: "Takes a few minutes. We’ll email you the report.",
  sections: [
    {
      id: "what-is-an-ai-visibility-audit",
      title: "What is an AI visibility audit?",
      blocks: [
        { p: "An AI visibility audit measures how your business shows up when people ask AI assistants for advice instead of scrolling search results. It answers three plain questions: does AI mention you, does it recommend you, and does it use your website as a source?" },
        { p: "Visibloom’s free audit works out the questions your customers actually ask from your own website and location, puts them to six AI platforms, reads every answer, and turns what it finds into a score, a competitor list, a list of the websites AI cites, and a short list of fixes ranked by impact." },
        { note: "It is sometimes called an AI SEO audit, a GEO audit (generative engine optimization), an AEO audit (answer engine optimization) or an LLM visibility audit. They all describe the same job: checking how AI answers talk about you." },
      ],
    },
    {
      id: "why-ai-visibility-matters-2026",
      title: "Why does AI visibility matter in 2026?",
      blocks: [
        { p: "More buying decisions now start with a question to an AI assistant or with Google’s AI answer at the top of the results page. Those answers don’t show ten blue links. They name a handful of businesses, and often suggest one." },
        { list: [
          "The shortlist is made before anyone visits your website. If AI doesn’t name you, the customer may never see your offer.",
          "AI answers sound like advice from someone who knows, so the businesses named start with more trust.",
          "Google’s AI Overviews and AI Mode sit above the traditional results, so even strong organic rankings can be pushed out of view.",
          "Competitors who are easier for AI to describe win the answer, even if your service is better.",
        ] },
        { p: `If you only care about one platform, start with the ${LINKS.chatgpt} or the ${LINKS.aio}. The audit covers all of them at once.` },
      ],
    },
    {
      id: "what-the-free-ai-audit-checks",
      title: "What does the free AI audit check?",
      blocks: [
        { table: { head: ["Check", "What you learn"], rows: [
          ["Mentions", "How often your business is named across all questions and platforms."],
          ["Recommendations", "How often you are the top pick or near the top, not just listed."],
          ["Citations", "How often AI links your own website as a source."],
          ["Competitors", "Every business AI named instead of you, ranked by share of voice."],
          ["Sources", "The review sites, directories and articles AI relies on for your category."],
          ["Accuracy", "Wrong or outdated facts AI repeats about you: hours, services, locations."],
          ["Website readiness", "Whether AI crawlers can reach and understand your pages."],
          ["Fix list", "What to change first, ordered by likely impact."],
        ] } },
      ],
    },
    {
      id: "which-ai-platforms-are-audited",
      title: "Which AI platforms does the audit cover?",
      blocks: [
        { cards: [
          ["ChatGPT", "The most used AI assistant. Often runs a live web search before recommending businesses."],
          ["Google AI Overviews", "The AI summary at the top of Google results, built from pages Google already indexes."],
          ["Google AI Mode", "Google’s conversational search mode, which explores more sources per question."],
          ["Gemini", "Google’s assistant, drawing on Google’s index and its own knowledge."],
          ["Perplexity", "An answer engine that cites its sources openly, so citations are easy to see."],
          ["Claude", "Anthropic’s assistant, increasingly used for research and comparisons."],
        ] },
        { p: `Each platform has its own guide: the ${LINKS.chatgpt}, ${LINKS.perplexity}, ${LINKS.gemini} and ${LINKS.aio}.` },
      ],
    },
    {
      id: "how-ai-chooses-which-businesses-to-recommend",
      title: "How does AI choose which businesses to recommend?",
      blocks: [
        { p: "No AI platform publishes a ranking formula, but the pattern across platforms is consistent. AI recommends businesses it can describe confidently, from several sources that agree." },
        { h3: "Signals that help" },
        { list: [
          "Clear pages that state what you do, where, for whom and roughly what it costs",
          "The same name, address, phone and services on your site, Google Business Profile and directories",
          "Recent, genuine reviews that mention the services people ask about",
          "Mentions on the third-party sites AI already cites for your category",
          "Structured data (schema markup) that spells out your business details",
        ] },
        { h3: "Signals that hurt" },
        { list: [
          "Thin or vague service pages, or key facts hidden in images",
          "AI crawlers blocked in robots.txt or by a firewall",
          "Conflicting details across listings, so AI can’t be sure which is right",
          "Few independent mentions compared with competitors",
        ] },
      ],
    },
    {
      id: "mentions-recommendations-and-citations",
      title: "Mentions, recommendations and citations: what’s the difference?",
      blocks: [
        { cards: [
          ["Mention", "Your business is named somewhere in the answer, even in passing."],
          ["Recommendation", "AI puts you forward as a good choice, usually first or near the top."],
          ["Citation", "AI links your own web page as a source for what it says."],
        ] },
        { p: "You can be mentioned without being recommended, and recommended without being cited. Each points to a different fix: mentions grow with reputation, recommendations with clear proof that you fit the question, and citations with pages that answer the question better than anyone else’s." },
      ],
    },
    {
      id: "how-the-ai-visibility-audit-works",
      title: "How does the free AI visibility audit work?",
      blocks: workSteps("every AI platform", "Each question goes to all six platforms, several times over, because the same question can get a different answer on the next try. We keep every answer and every link."),
    },
    {
      id: "how-to-read-your-ai-visibility-score",
      title: "How to read your AI visibility score",
      blocks: [
        { p: "Your score (0 to 100) summarises how often and how prominently AI named you across every question and platform. It is a starting point, not a verdict." },
        { table: { head: ["Score", "What it usually means"], rows: [
          ["0–20", "AI rarely names you. Common for smaller businesses; the fixes are often simple."],
          ["21–50", "You appear for some questions but competitors win most of them."],
          ["51–75", "You’re a regular choice; the gaps are specific questions or platforms."],
          ["76–100", "AI recommends you often. Protect it: keep content fresh and reviews coming."],
        ] } },
        { p: "Because answers vary, the report shows how sure each number is. Look at the per-question breakdown and the competitor list before drawing conclusions from the headline score." },
      ],
    },
    {
      id: "ai-seo-audit-vs-traditional-seo-audit",
      title: "AI SEO audit vs traditional SEO audit",
      blocks: [
        { table: { head: COMPARE_HEAD, rows: [
          ["What it measures", "Rankings for keywords in the results list", "Whether AI names, recommends and cites you in its answer"],
          ["Unit of success", "A position on page one", "Being part of the answer itself"],
          ["Main inputs", "Links, content, technical health", "Clear facts, consistent listings, reviews, mentions on trusted sites"],
          ["How results vary", "Fairly stable day to day", "Answers change between asks, so you measure over many runs"],
          ["Tooling", "Rank trackers and crawlers", "AI visibility trackers that ask the platforms directly"],
        ] } },
        { p: "You still need SEO. AI platforms read the web, and pages that rank and load well are easier for them to use. The audit shows where the two diverge for your business." },
      ],
    },
    {
      id: "how-to-improve-ai-visibility",
      title: "How to improve your visibility in AI answers",
      blocks: [
        { steps: [
          ["Answer the real questions", `Write a page for each question where competitors win. Use the ${LINKS.prompts} and the ${LINKS.faq} to find and answer them.`],
          ["Make your facts consistent", "Use the same name, address, phone, hours and services everywhere: website, Google Business Profile, Yelp, industry directories."],
          ["Let AI crawlers in", `Check robots.txt and firewalls with the ${LINKS.crawlers}, and add an llms.txt with the ${LINKS.llms}.`],
          ["Add structured data", `Describe your business, services, reviews and FAQs with the ${LINKS.schema}.`],
          ["Earn mentions where AI looks", "Get listed and reviewed on the sites the audit shows AI citing for your category."],
          ["Keep reviews coming", `Ask happy customers in one tap with the [Google review link & QR code](/review-request-generator), and reply with the ${LINKS.reviewReply}.`],
        ] },
      ],
    },
    {
      id: "how-to-get-cited-by-ai",
      title: "How to get your website cited by AI",
      blocks: [
        { p: "AI links pages that answer the exact question asked, quickly and specifically. A general homepage rarely gets cited; a focused page often does." },
        { list: [
          "Open with a direct one or two sentence answer, then the detail",
          "Use the words customers use, including the place and the service",
          "Include facts AI can quote: prices or ranges, service areas, hours, credentials",
          "Add a short FAQ with FAQPage markup",
          "Keep the page fast, crawlable and free of pop-ups that hide the text",
        ] },
        { p: `The ${LINKS.readiness} checks a page for these basics in under a minute.` },
      ],
    },
    {
      id: "free-ai-audit-features",
      title: "Core features of the free AI visibility audit",
      blocks: features("AI", [
        ["Six platforms, one report", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude side by side."],
        ["Shareable report", "A link you can send to your team or agency, plus the email copy."],
      ]),
    },
    {
      id: "ai-competitor-visibility-analysis",
      title: "See which competitors AI recommends instead of you",
      blocks: [
        { p: "Every business named for your questions goes into the report, with how often it appeared and on which platforms." },
        { list: [
          "Share of voice: who AI names most across all questions",
          "Head-to-head gaps: questions where a rival is named and you aren’t",
          "Their sources: the pages and listings AI used when it named them",
        ] },
        { p: `For a deeper comparison, run the ${LINKS.competitors} or track positions over time with the ${LINKS.geo}.` },
      ],
    },
    {
      id: "who-the-ai-audit-is-for",
      title: "Who is the free AI audit for?",
      blocks: [
        { cards: [
          ["Local businesses", "Dentists, roofers, restaurants, law firms, clinics, salons and trades who win work from “best near me” questions."],
          ["Online stores", "Shopify, WooCommerce and other shops whose buyers ask AI which product or brand to choose."],
          ["Service companies", "Agencies, consultants and B2B firms that get shortlisted before the first call."],
          ["Marketing agencies", "Teams that want a clear AI visibility baseline for each client, ready to share."],
        ] },
      ],
    },
    {
      id: "how-visibloom-improves-ai-visibility",
      title: "How Visibloom helps after the audit",
      blocks: visibloomHelps("AI search", "The audit shows where you stand; the platform keeps measuring every week and does the fixing with you: pages, listings, reviews and structured data."),
    },
  ],
  faqId: "free-ai-audit-faq",
  faq: [
    ["Is the AI visibility audit really free?", "Yes. No card and no sign-up. Enter your website and email, and the report is emailed to you. You can run up to 3 free audits a day."],
    ["How long does the audit take?", "A few minutes. We ask every question on six platforms more than once, so it isn’t instant, and we email the report when it’s ready."],
    ["What is a GEO audit?", "GEO stands for generative engine optimization: improving how AI assistants describe and recommend you. A GEO audit measures where you stand today across those assistants, which is what this free audit does."],
    ["What’s the difference between an AI SEO audit and a normal SEO audit?", "A normal SEO audit checks rankings, links and technical health for search results. An AI SEO audit checks whether AI answers name, recommend and cite your business. You need both, and the audit shows where they differ."],
    ["Which AI platforms are included?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude."],
    ["How do I know if ChatGPT recommends my business?", `Run the audit, or the quick ${LINKS.brand}. The report shows every question where ChatGPT named you, where it ranked you, and who it named instead.`],
    ["Why do I get a different result each time I ask AI myself?", "AI writes each answer fresh and may search different pages each time. That’s why we ask each question several times and report how often you appear, not a single screenshot."],
    ["Why is my AI visibility score so low?", "It’s common for small and new businesses. The usual causes are unclear service pages, inconsistent listings, few reviews, or AI crawlers being blocked. The fix list tells you which applies to you."],
    ["Can AI say wrong things about my business?", "Yes. It repeats whatever it found, including old hours or services. The audit flags inaccurate statements so you can correct the sources AI is reading."],
    ["Do I need a website for the audit?", "A website gives the best results because we read it to work out your services and questions. Businesses without one can start with the free scan using their Google Business Profile."],
    ["Will the audit change anything on my website?", "No. It only reads public pages and asks AI platforms questions. Nothing is changed or posted."],
    ["How often should I run an AI visibility audit?", "Monthly at least, because AI answers shift as platforms update and competitors publish. Paid plans track your questions every week automatically."],
    ["Can agencies use the audit for clients?", "Yes. Run it for each client and share the report link. Paid plans add white-label reports and tracking for many businesses in one account."],
    ["Does Visibloom guarantee AI rankings?", "No one can guarantee what an AI says. We measure carefully, show how sure each number is, and help you improve the odds with work that also helps your normal search results."],
  ],
  final: { title: "Find out if AI recommends you, and what to fix first", lead: "Six AI platforms, one free report: your score, who AI names instead of you, the sources it trusts, and a ranked fix list." },
};
