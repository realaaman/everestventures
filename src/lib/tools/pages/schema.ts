import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const schema: ToolPage = {
  slug: "schema-markup-generator",
  kind: "utility",
  badge: "{ }",
  name: "schema markup",
  label: "Schema Markup Generator",
  h1: ["Local Business Schema", "Generator"],
  source: "schema-generator",
  title: "Local Business Schema Generator (JSON-LD), Free",
  description:
    "Free local business schema markup generator. Build LocalBusiness JSON-LD with address, hours, geo, services, areas served, sameAs links and FAQPage. No signup.",
  keywords: ["schema markup generator", "local business schema generator", "JSON-LD generator", "LocalBusiness schema", "structured data generator", "FAQ schema generator", "schema.org generator", "organization schema generator", "schema markup for AI", "local SEO schema", "opening hours schema", "sameAs schema"],
  lead: "Create the structured data that tells Google and AI exactly who you are, where you are and what you do. Fill in a form, copy the code, paste it into your site.",
  takeaways: [
      "Schema markup states your business facts (name, type, address, phone, hours) in a format Google and AI read directly.",
      "Use the most specific business type that’s accurate, and keep every detail identical to your Google Business Profile.",
      "Don’t mark up your own review stars: Google doesn’t show self-published ratings for local businesses.",
      "Validate with Google’s Rich Results Test, and avoid duplicate LocalBusiness blocks from several plugins."
  ],
  heroChecks: ["LocalBusiness JSON-LD with 35+ specific business types", "Hours, geo, services, areas served and profile links", "Optional FAQPage markup, all in one block"],
  formTitle: "Build your schema markup",
  formLead: "Start with the basics. Runs in your browser; nothing is sent to us.",
  sections: [
    {
      id: "what-is-schema-markup",
      title: "What is schema markup?",
      blocks: [
        { p: "Schema markup is structured data: a block of code that describes your business in a vocabulary search engines agreed on, published at schema.org. Instead of guessing your phone number from the footer, Google and AI tools read it directly: name, type, address, hours, services and links to your profiles." },
        { p: "The recommended format is JSON-LD, a script tag that sits in your page’s HTML and doesn’t change how the page looks. That’s what this generator builds." },
      ],
    },
    {
      id: "why-schema-markup-matters-for-ai-search",
      title: "Why schema markup matters for AI search and local SEO",
      blocks: [
        { list: ["It removes ambiguity. Structured facts are harder to misread than text scattered across a page.", "It connects your profiles. sameAs links tell search engines your website, Google profile, Yelp page and social accounts are the same business.", "It supports Google features. Valid LocalBusiness data can feed knowledge panels and local results.", "It makes your facts consistent. When your site, your markup and your Google profile agree, AI tools have one clear version to repeat."] },
        { note: "Schema markup helps machines understand you; it doesn’t guarantee rich results or AI recommendations. Those also depend on content, reviews and reputation." },
      ],
    },
    {
      id: "how-the-schema-generator-works",
      title: "How does the schema markup generator work?",
      blocks: [
        { steps: [["Pick your business type", "Choose the most specific type, such as Dentist, Plumber or Restaurant. Specific types carry more meaning than plain LocalBusiness."], ["Add your details", "Name, website, phone, address, coordinates, hours, price range, services and areas served."], ["Link your profiles", "Add your Google Business Profile, Yelp, Facebook and other listings as sameAs links."], ["Add FAQs if you have them", "Questions and answers that also appear on the page become FAQPage markup."], ["Copy the code", "One script tag with everything in an @graph, ready to paste."]] },
        { p: "Everything runs in your browser. We don’t store what you type." },
      ],
    },
    {
      id: "localbusiness-schema-properties",
      title: "The LocalBusiness properties that matter most",
      blocks: [
        {
          table: {
            head: ["Property", "What it is", "Priority"],
            rows: [
              ["name", "Your business name, exactly as on Google", "Required"],
              ["address", "Full PostalAddress", "Required for local businesses"],
              ["telephone", "Main phone, ideally with country code", "Strongly recommended"],
              ["url", "Your website", "Strongly recommended"],
              ["geo", "Latitude and longitude", "Recommended"],
              ["openingHoursSpecification", "Days and times you’re open", "Recommended"],
              ["sameAs", "Links to your profiles elsewhere", "Recommended"],
              ["areaServed", "Places you serve", "Useful for service-area businesses"],
              ["makesOffer / Service", "What you offer", "Useful"],
              ["priceRange", "e.g. $$", "Optional"],
            ],
          },
        },
      ],
    },
    {
      id: "choosing-the-right-schema-business-type",
      title: "Choosing the right business type",
      blocks: [
        { p: "schema.org has hundreds of LocalBusiness subtypes. Use the most specific one that’s accurate: Dentist rather than MedicalBusiness, Plumber rather than HomeAndConstructionBusiness. If nothing fits, LocalBusiness or ProfessionalService is fine." },
        { p: "Online-only businesses without a public address usually use Organization instead of LocalBusiness." },
      ],
    },
    {
      id: "faq-schema-generator",
      title: "FAQ schema: when to use it",
      blocks: [
        { p: "FAQPage markup describes questions and answers on a page. Since 2023, Google shows FAQ rich results only for a small set of authoritative government and health sites, so most businesses won’t see the dropdowns in search." },
        { p: "It’s still useful: it labels your Q&A content clearly for any system reading the page. The rule is simple: only mark up questions and answers that are visible on that same page." },
      ],
    },
    {
      id: "how-to-add-schema-markup-to-your-website",
      title: "How to add schema markup to your website",
      blocks: [
        { cards: [["WordPress", "Paste the code with a header-scripts plugin, or use your SEO plugin’s local business settings and compare with ours."], ["Shopify", "Add it to theme.liquid inside the <head>, or use a schema app."], ["Wix and Squarespace", "Use the custom code or code injection setting for the page’s head."], ["Custom sites", "Add the script tag to the <head> of your homepage or contact page."]] },
        { p: "Put LocalBusiness markup on one main page, usually the homepage. Multi-location businesses should have one block per location page." },
      ],
    },
    {
      id: "test-and-validate-schema-markup",
      title: "How to test and validate your schema markup",
      blocks: [
        { list: ["Google’s Rich Results Test checks what Google can use and flags errors.", "The Schema.org Markup Validator checks the code against the vocabulary.", "Search Console shows structured data issues across your whole site over time."], ordered: true },
        { p: "Warnings about optional properties are fine. Errors should be fixed." },
      ],
    },
    {
      id: "schema-markup-mistakes",
      title: "Common schema markup mistakes",
      blocks: [
        { list: ["Self-published review stars. Google doesn’t show review rich results for a business’s own reviews of itself, so we leave aggregateRating out.", "Details that don’t match your Google profile, such as an old phone number or a suite number missing.", "Marking up content that isn’t on the page.", "Several conflicting LocalBusiness blocks from different plugins.", "Opening hours that are out of date after a holiday or change."] },
      ],
    },
    {
      id: "schema-markup-and-ai-assistants",
      title: "Schema markup and AI assistants",
      blocks: [
        { p: "AI assistants that search the web, such as ChatGPT search, Perplexity and Google’s AI Overviews, build answers from pages their systems have read and indexed. Clean structured data is one of the clearest signals of what a page is about and which business it belongs to." },
        { p: `Pair it with readable content and open crawler access. Check both with the ${LINKS.readiness} and the ${LINKS.crawlers}.` },
      ],
    },
    {
      id: "schema-markup-for-multiple-locations",
      title: "Schema for businesses with several locations",
      blocks: [
        { p: "Give each location its own page with its own LocalBusiness block: its own address, phone, hours and geo. Link them to the parent brand with parentOrganization, or use the same sameAs profiles where they’re shared." },
      ],
    },
    {
      id: "more-ai-ready-files",
      title: "Other files that help AI understand your site",
      blocks: [
        { p: `Schema markup describes your business. An llms.txt file summarises your site for AI tools; build one with the ${LINKS.llms}. Your robots.txt controls which AI bots can read it; build one with the ${LINKS.robots}.` },
      ],
    },
    {
      id: "how-visibloom-helps-schema",
      title: "How Visibloom helps you get recommended by AI",
      blocks: [
        { p: "Structured data is one piece. Visibloom measures whether AI actually recommends you and works on everything that moves it." },
        { cards: [["AI visibility tracking", "ChatGPT, Gemini, Perplexity, Claude and Google’s AI, every week."], ["Site checks", "Schema, crawler access, content and more, flagged in your fix list."], ["A review-built website", "Structured data, llms.txt and fast pages built in, from your real reviews."], ["Pages written for you", "Drafts for the questions where you’re missing, approved by you."]] },
        { cta: "Build my schema markup" },
      ],
    },
  ],
  faqId: "schema-markup-generator-faq",
  faq: [
    ["Is this schema markup generator free?", "Yes, completely. It runs in your browser, needs no signup and doesn’t store what you type."],
    ["What is JSON-LD?", "A way of writing structured data as a script tag in your page. It’s the format Google recommends and doesn’t change how your page looks."],
    ["Where do I put the schema code?", "Inside the <head> of the page about your business, usually your homepage. Each location page gets its own block."],
    ["Will schema markup improve my Google rankings?", "Not directly. It helps Google understand your business and can make you eligible for some features. Rankings depend on much more."],
    ["Does schema markup help with ChatGPT and AI search?", `It makes your facts clearer to any system reading your pages. It isn’t a guarantee of recommendations; check where you stand with the ${LINKS.geo}.`],
    ["Why don’t you add review stars?", "Google doesn’t show review rich results when a business marks up reviews of itself, and doing it can break guidelines. Earn stars on Google and review sites instead."],
    ["Which business type should I choose?", "The most specific accurate one. If none fits, use LocalBusiness or ProfessionalService."],
    ["Can I add FAQ schema?", "Yes. Add questions in the editor; only include ones that also appear on the page."],
    ["How do I check the markup works?", "Use Google’s Rich Results Test and the Schema.org validator after publishing."],
    ["My SEO plugin already adds schema. Should I add this too?", "Avoid two conflicting LocalBusiness blocks. Compare the plugin’s output with ours and keep one complete version."],
  ],
  final: { title: "Tell AI exactly who you are", lead: "Build complete local business schema in minutes, paste it into your site, then check whether AI recommends you." },
};
