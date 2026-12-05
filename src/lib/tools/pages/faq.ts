import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const faq: ToolPage = {
  slug: "ai-faq-generator",
  kind: "utility",
  badge: "FAQ",
  name: "FAQ",
  label: "AI FAQ Generator",
  h1: ["AI FAQ", "Generator"],
  source: "faq-generator",
  title: "AI FAQ Generator: FAQs + FAQ Schema for Your Site",
  description:
    "Free AI FAQ generator for businesses. Get 12 questions customers really ask, answered from your own facts with no made-up claims, plus FAQ HTML and FAQPage schema.",
  keywords: ["AI FAQ generator", "FAQ generator", "FAQ schema generator", "FAQ page generator", "generate FAQs for website", "FAQ answers for small business", "FAQPage JSON-LD", "questions customers ask", "FAQ for SEO", "FAQ for AI search", "free FAQ generator"],
  lead: "Get the 12 questions your customers ask AI before choosing a business like yours, answered in your voice from your real facts, with copy-paste HTML and FAQ schema.",
  takeaways: [
    "FAQs written in your customers’ words match how people ask ChatGPT, Google and voice assistants, which makes them easy for AI to quote.",
    "The answers only use facts you give us or that are on your website; anything missing becomes a [placeholder] for you to fill in.",
    "Lead every answer with the direct answer, then add one or two specific details.",
    "Add the FAQ to the page where customers need it, and mark up only questions that are visible on that page.",
  ],
  heroChecks: ["12 real customer questions for your business and city", "Answers from your facts only, never invented", "FAQ HTML and FAQPage JSON-LD, ready to paste"],
  formTitle: "Generate your FAQs",
  formLead: "Tell us the basics. Add your website and we’ll use facts from it.",
  sections: [
    {
      id: "what-is-an-ai-faq-generator",
      title: "What is an AI FAQ generator?",
      blocks: [
        { p: "An AI FAQ generator writes the frequently asked questions for your website: the questions customers have before they buy, and clear answers to them. Visibloom’s generator focuses on the questions people ask AI assistants and search engines when choosing a business like yours: cost, timing, process, trust and comparisons." },
        { p: "Unlike generic generators, it never invents facts. Answers use what you tell us and what’s on your website. Where a fact is needed and we don’t have it, you get a placeholder such as [your typical price range]." },
      ],
    },
    {
      id: "why-faqs-matter-for-ai-search",
      title: "Why FAQs matter for AI search and SEO",
      blocks: [
        { list: ["AI assistants answer questions. A page that already states the question and a clear answer is easy for them to use and quote.", "FAQs capture long, specific searches, like “how long does a crown take”, that broad pages miss.", "They answer objections before a customer calls, which helps conversion as much as visibility.", "Our AI readiness checks treat a missing FAQ as a high-impact gap, because it’s one of the most common ones."] },
      ],
    },
    {
      id: "how-the-faq-generator-works",
      title: "How does the AI FAQ generator work?",
      blocks: [
        { steps: [["Your basics", "Business name, what you do, your city, and any facts you want used."], ["Your website (optional)", "We read up to four pages for facts like services, hours and areas."], ["Questions customers ask", "Claude, Anthropic’s AI model, writes 12 questions in customers’ own words, covering cost, timing, process, trust and comparisons."], ["Answers from your facts", "Each answer leads with the direct answer, in your voice, using only your facts, with placeholders where something’s missing."], ["Edit and copy", "Edit, remove or add questions, then copy the FAQ HTML and the FAQPage schema."]] },
      ],
    },
    {
      id: "how-to-write-faqs-ai-can-quote",
      title: "How to write FAQs that AI can quote",
      blocks: [
        { list: ["Phrase the question as a customer would say it, including the city for local questions.", "Answer in the first sentence: “A crown usually takes two visits, about two weeks apart.”", "Add one or two specifics: prices, ranges, timeframes, what’s included.", "Keep each answer short: two to four sentences.", "Avoid claims you can’t prove, like “the best in town”."] },
      ],
    },
    {
      id: "faq-examples-by-industry",
      title: "FAQ examples by industry",
      blocks: [
        { cards: [["Dentist", "“Do you take emergency patients the same day?” “How much is a new patient exam without insurance?”"], ["Plumber", "“Do you charge extra for nights and weekends?” “How fast can you get here for a burst pipe?”"], ["Lawyer", "“How much does an initial consultation cost?” “How long does a typical case take?”"], ["Restaurant", "“Do you take reservations for large groups?” “Do you have vegan or gluten-free options?”"], ["Salon", "“How long does a balayage appointment take?” “What’s your cancellation policy?”"], ["Contractor", "“Do you handle permits?” “What does a kitchen remodel cost in [your city]?”"]] },
      ],
    },
    {
      id: "faq-schema-explained",
      title: "FAQ schema (FAQPage) explained",
      blocks: [
        { p: "FAQPage schema is structured data that labels each question and answer on a page. Since 2023 Google shows FAQ rich results only for a small group of authoritative government and health sites, so most businesses won’t see FAQ dropdowns in search." },
        { p: `It still clearly labels your Q&A for any system reading the page, and it’s quick to add. The generator gives you both the visible HTML and the schema. For your business details, use the ${LINKS.schema}.` },
      ],
    },
    {
      id: "where-to-put-your-faq",
      title: "Where to put your FAQ",
      blocks: [
        { list: ["A main FAQ page linked from your navigation.", "Short FAQs on each service page, with questions about that service.", "Location pages, with questions about that area.", "Never hidden behind a login or only inside a chat widget, where crawlers can’t read it."] },
      ],
    },
    {
      id: "finding-questions-customers-ask",
      title: "Finding the questions your customers really ask",
      blocks: [
        { p: "The generator gives you a strong start. Make it yours with questions from:" },
        { list: ["Calls and emails: what do new customers always ask?", "Your reviews: what do people praise or worry about?", "Google’s “People also ask” box for your main searches.", "Forums and community groups in your area."] },
      ],
    },
    {
      id: "faq-mistakes-to-avoid",
      title: "FAQ mistakes to avoid",
      blocks: [
        { list: ["Publishing answers with placeholders still in them.", "Inventing facts, prices or guarantees to sound impressive.", "Stuffing keywords into every question.", "Copying another business’s FAQ.", "Marking up questions in schema that aren’t visible on the page."] },
      ],
    },
    {
      id: "faqs-and-ai-assistants",
      title: "How FAQs help with ChatGPT, Perplexity and Google’s AI",
      blocks: [
        { p: `AI assistants that search the web look for pages that answer the question directly. A good FAQ is exactly that. Combine it with open crawler access and clear service pages, then check whether AI recommends you with the ${LINKS.geo}.` },
      ],
    },
    {
      id: "is-ai-written-content-ok",
      title: "Is AI-written FAQ content OK for Google?",
      blocks: [
        { p: "Google’s guidance is about quality, not who wrote it: content made to help people is fine; content mass-produced to manipulate rankings isn’t. Use the generator as a draft, check every answer is true, add your own detail and experience, and publish only what you’d say to a customer." },
      ],
    },
    {
      id: "more-tools-for-ai-ready-content",
      title: "More tools for AI-ready content",
      blocks: [
        { p: `Check your site with the ${LINKS.readiness}, give AI tools a summary with the ${LINKS.llms}, and make sure AI bots can get in with the ${LINKS.crawlers}.` },
        { cta: "Generate my FAQs" },
      ],
    },
    {
      id: "how-visibloom-helps-faq",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Pages written for you", "Visibloom drafts FAQ, service and location pages aimed at the questions where AI doesn’t name you yet. You approve before anything goes live."], ["Weekly AI tracking", "See whether those pages get you mentioned on ChatGPT, Gemini, Perplexity, Claude and Google’s AI."], ["Ranked fix list", "Content, crawler access, structured data, reviews and listings, by impact."], ["Review-built website", "A fast site from your real reviews, with an FAQ built in."]] },
      ],
    },
  ],
  faqId: "ai-faq-generator-faq",
  faq: [
    ["Is the AI FAQ generator free?", "Yes, with no signup. There’s a small hourly limit because each run uses an AI model."],
    ["Will the generator make up facts about my business?", "No. It only uses facts you enter or that we read on your website. Missing facts become [placeholders] for you to fill in."],
    ["How many FAQs does it write?", "Twelve, and you can edit, remove or add your own."],
    ["Do I get FAQ schema too?", "Yes. You get the visible FAQ section as HTML and FAQPage JSON-LD for the same questions."],
    ["Will FAQ schema give me rich results on Google?", "Probably not: Google now shows FAQ rich results mainly for authoritative government and health sites. The FAQ content itself is still valuable."],
    ["Which AI writes the FAQs?", "Claude, by Anthropic, with instructions to answer only from your facts."],
    ["Can I use the FAQs on several pages?", "Use each question once, on the page where it fits best. Repeating the same FAQ everywhere adds little."],
    ["Is AI-written FAQ content bad for SEO?", "Not if it’s accurate and helpful. Review every answer, add your own detail and publish only what’s true."],
    ["How long should FAQ answers be?", "Two to four sentences, with the direct answer first."],
    ["Do you store what I enter?", "We use it to write your FAQs and don’t publish it anywhere."],
  ],
  final: { title: "Answer the questions customers ask AI", lead: "Twelve real customer questions, answered from your facts, with HTML and schema ready to paste. Free, in about 30 seconds." },
};
