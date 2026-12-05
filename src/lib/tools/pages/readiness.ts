import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const readiness: ToolPage = {
  slug: "ai-readiness-checker",
  kind: "utility",
  badge: "✓",
  name: "AI readiness",
  label: "AI Readiness Checker",
  h1: ["AI Readiness", "Checker"],
  source: "ai-readiness-checker",
  title: "AI Readiness Checker: Is Your Site Ready for AI Search?",
  description:
    "Free AI readiness checker. Score your website out of 100 for ChatGPT and AI search: crawler access, readable content, schema, FAQ, llms.txt and 15 more checks.",
  keywords: ["AI readiness checker", "is my website AI ready", "AI SEO checker", "GEO audit", "AI search readiness", "website AI audit free", "LLM SEO checker", "ChatGPT SEO checker", "AI website grader", "generative engine optimization audit", "AI crawlability test", "AEO checker"],
  lead: "Get a score out of 100 for how easy your website is for ChatGPT, Perplexity, Gemini and Google’s AI to read, understand and quote, with a ranked list of fixes.",
  takeaways: [
      "AI readiness means AI can reach your pages, read them without JavaScript, understand who you are and find enough detail to quote.",
      "The biggest blockers are usually blocked AI crawlers, JavaScript-only content and missing business schema.",
      "A high score means your site isn’t holding you back; recommendations still depend on reviews, listings and reputation.",
      "Every failed check comes with the affected pages and, where one exists, a free tool that fixes it."
  ],
  heroChecks: ["20+ checks across access, content and trust signals", "A score out of 100, with each fix ranked by impact", "Links to free tools that fix the gaps"],
  formTitle: "Check your AI readiness",
  formLead: "Enter your website. Results in under a minute.",
  sections: [
    {
      id: "what-is-an-ai-readiness-checker",
      title: "What is an AI readiness checker?",
      blocks: [
        { p: "An AI readiness checker looks at your website the way AI systems do and tells you what gets in their way. It answers a practical question: if ChatGPT, Perplexity or Google’s AI looked at your site today, could they read it, understand what you do and trust the details enough to repeat them?" },
        { p: "Visibloom’s checker reads up to 12 of your pages and runs the same site checks as our full audit. Everything it reports is observed on your site; nothing is estimated." },
      ],
    },
    {
      id: "what-the-ai-readiness-check-covers",
      title: "What the AI readiness check covers",
      blocks: [
        { cards: [["Access", "Secure https, AI crawler rules in robots.txt, content that loads without JavaScript, sitemap, llms.txt, speed and mobile setup."], ["Content", "Clear titles and summaries, one main heading per page, pages with real substance, FAQ content, service pages, an about page and image descriptions."], ["Trust signals", "Business schema markup and how complete it is, a visible phone number, reviews shown on the site and share previews."]] },
        { p: "Each check has a weight based on how much it tends to matter for AI. Your score is the share of that weight you pass." },
      ],
    },
    {
      id: "how-the-ai-readiness-checker-works",
      title: "How does the AI readiness checker work?",
      blocks: [
        { steps: [["Find your pages", "We start at your homepage and follow your sitemap and links, preferring service, about, FAQ, pricing and contact pages."], ["Read like a crawler", "We fetch the raw HTML, without running JavaScript, the way many AI crawlers do, and respect your robots.txt."], ["Run the checks", "Over 20 checks on access, content and trust signals, page by page."], ["Score and rank", "A weighted score out of 100 and every failed check, most important first, with the pages affected."]] },
      ],
    },
    {
      id: "why-ai-readiness-matters",
      title: "Why AI readiness matters in 2026",
      blocks: [
        { p: "More customers start with a question to an AI assistant instead of a list of links. The assistant answers with a few businesses, drawn from pages it could read and sources it trusts." },
        { list: ["If AI can’t read your site, it describes you from other people’s pages, or not at all.", "If your details are unclear or inconsistent, AI may get them wrong or pick a competitor whose details are clear.", "If your pages are thin, there’s nothing worth quoting."] },
        { p: `Readiness is the foundation. Whether AI actually recommends you is the next question; the ${LINKS.geo} answers it.` },
      ],
    },
    {
      id: "ai-crawler-access-check",
      title: "AI crawler access",
      blocks: [
        { p: `The highest-weighted check. If robots.txt blocks OAI-SearchBot, PerplexityBot or Googlebot, those platforms can’t use your pages. For a deeper test, including firewall and CDN blocks, use the ${LINKS.crawlers}.` },
      ],
    },
    {
      id: "javascript-rendering-and-ai",
      title: "Content AI can read without JavaScript",
      blocks: [
        { p: "Many AI crawlers fetch your HTML and don’t run scripts. If your words only appear after JavaScript runs, as on some site builders and single-page apps, the crawler sees an almost empty page." },
        { p: "We flag this when your pages have very little text in the HTML but a lot of scripts. The fix is server-side rendering, static generation or a builder that outputs real HTML." },
      ],
    },
    {
      id: "structured-data-for-ai",
      title: "Structured data and business details",
      blocks: [
        { p: `Schema markup states your name, type, address, phone and hours in a format machines read directly. We check that it exists and that it includes the key details. Build yours with the ${LINKS.schema}.` },
        { p: "We also check your phone number is visible on the site, because AI and customers both need a way to reach you." },
      ],
    },
    {
      id: "content-ai-can-quote",
      title: "Content AI can quote",
      blocks: [
        { list: ["Pages over 250 words that answer real questions: what you do, for whom, prices, process, areas.", "A page for each main service, so AI can recommend you for that service.", "An FAQ in your customers’ words.", "An about page with who you are and how long you’ve served the area.", "Reviews quoted on your site, with permission."] },
      ],
    },
    {
      id: "llms-txt-and-sitemaps",
      title: "llms.txt and sitemaps",
      blocks: [
        { p: `A sitemap helps crawlers find every page. llms.txt is an optional file that gives AI tools a summary of your site; it carries a low weight because its use is still emerging. Create one with the ${LINKS.llms}.` },
      ],
    },
    {
      id: "ai-readiness-score-explained",
      title: "How to read your AI readiness score",
      blocks: [
        { table: { head: ["Score", "Meaning"], rows: [["85–100", "Excellent. The basics are in place; focus on reputation and content depth."], ["70–84", "Good. A few gaps worth closing."], ["50–69", "Needs work. Some important checks fail."], ["0–49", "Poor. AI likely struggles to read or trust your site."]] } },
        { note: "A high readiness score doesn’t mean AI recommends you. It means your site isn’t holding you back. Recommendations also depend on reviews, listings and what other sites say about you." },
      ],
    },
    {
      id: "ai-readiness-vs-seo-audit",
      title: "AI readiness check vs. a traditional SEO audit",
      blocks: [
        { table: { head: ["", "Traditional SEO audit", "AI readiness check"], rows: [["Main question", "Can Google rank this page?", "Can AI read, understand and quote this site?"], ["Focus", "Keywords, links, technical errors", "Crawler access, plain-HTML content, structured facts, answerable content"], ["Bots considered", "Googlebot", "OAI-SearchBot, PerplexityBot, ClaudeBot, Googlebot and more"]] } },
        { p: "They overlap a lot. Good SEO foundations make a site AI-ready too." },
      ],
    },
    {
      id: "how-to-improve-ai-readiness",
      title: "How to improve your AI readiness, step by step",
      blocks: [
        { list: ["Fix anything marked high impact first, usually crawler access, JavaScript-only content or missing schema.", "Add or expand service pages and an FAQ.", "Make your name, address and phone identical everywhere.", "Add llms.txt and a sitemap if missing.", "Run the checker again to confirm."], ordered: true },
        { cta: "Check my AI readiness" },
      ],
    },
    {
      id: "how-visibloom-helps-ai-readiness",
      title: "How Visibloom helps",
      blocks: [
        { p: `The readiness check covers your website. The ${LINKS.audit} goes further: it asks the AI platforms your customers’ questions and shows who they recommend. With a plan, Visibloom tracks it weekly and works on the fixes.` },
        { cards: [["Weekly AI tracking", "Your visibility on ChatGPT, Gemini, Perplexity, Claude and Google’s AI."], ["Fix list", "Site, content, reviews and listings, ranked by impact."], ["Pages written for you", "Drafts for questions you’re missing, approved by you."], ["Review-built website", "If your site is the problem, a fast structured one from your reviews."]] },
      ],
    },
  ],
  faqId: "ai-readiness-checker-faq",
  faq: [
    ["Is the AI readiness checker free?", "Yes. No signup, no card, within a fair hourly limit."],
    ["What does “AI ready” mean for a website?", "AI systems can reach your pages, read the text without running JavaScript, understand what the business is from clear titles and structured data, and find enough detail to quote."],
    ["Does a high score mean ChatGPT will recommend me?", `No. It means your site isn’t in the way. Check whether AI actually names you with the ${LINKS.geo}.`],
    ["How many pages do you check?", "Up to 12, starting with your homepage and prioritising service, about, FAQ, pricing and contact pages."],
    ["Why does my JavaScript website fail?", "If most of your text only appears after scripts run, crawlers that don’t run JavaScript see very little. Server-side rendering fixes it."],
    ["Is llms.txt required?", "No. It’s optional and low-weight in the score. It’s quick to add, though."],
    ["How is the score calculated?", "Each check has a weight by typical importance. Your score is the weighted share of checks you pass."],
    ["Is this the same as the full Visibloom audit?", "It’s the website part. The full audit also asks the AI platforms your customers’ questions and analyses the answers."],
    ["How often should I run it?", "After site changes, redesigns or plugin updates, and every few months anyway."],
    ["Do you change anything on my site?", "No. We only read public pages."],
  ],
  final: { title: "Find out if your website is ready for AI", lead: "Twenty-plus checks, a score out of 100 and a ranked fix list in under a minute. Free, no signup." },
};
