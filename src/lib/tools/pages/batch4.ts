import type { ToolPage } from "../types";

// Browser-only utilities: no paid data, no AI calls.

export const localScore: ToolPage = {
  slug: "local-seo-score-checker",
  kind: "utility",
  badge: "L",
  name: "local SEO score",
  label: "Local SEO Score Checker",
  h1: ["Local SEO Score", "Checker"],
  source: "local-seo-score",
  title: "Local SEO Score Checker: How Strong Is Your Local Presence?",
  description: "Free local SEO score checker. Answer 12 quick questions about your Google profile, reviews, listings and website to get a score and your top fixes.",
  keywords: ["local SEO score", "local SEO checker", "free local SEO audit", "Google Business Profile checklist", "local SEO checklist", "how good is my local SEO", "local SEO assessment"],
  lead: "Answer twelve yes-or-no questions about how your business shows up locally. Get a score out of 100, grouped by area, and the fixes that matter most.",
  takeaways: [
    "Local visibility rests on four things: a complete Google profile, real reviews, consistent listings and a website that names the city and service.",
    "The fixes that cost nothing often matter most: correct categories, accurate hours and replies to reviews.",
    "A self-check shows where to start. A live scan shows what AI actually says about you.",
  ],
  heroChecks: ["Twelve questions, answered in under two minutes", "Scored by area with the top fixes first", "Runs in your browser; answers are not stored"],
  formTitle: "Check your local presence",
  formLead: "Answer honestly. Runs in your browser.",
  sections: [
    {
      id: "what-the-score-measures",
      title: "What the score measures",
      blocks: [
        { table: { head: ["Area", "What it covers"], rows: [["Google profile", "Claimed, correct category, hours, photos, services, description"], ["Reviews", "Enough recent reviews, a healthy rating, replies to customers"], ["Listings", "Same name, address and phone on the main directories"], ["Website", "City and service named in text, phone number clickable, structured data"]] } },
        { p: "This checklist covers the fundamentals that local search and AI tools both draw on. It measures what you control, not your ranking, which also depends on competitors and where the searcher is standing." },
      ],
    },
    {
      id: "what-to-fix-first",
      title: "What to fix first",
      blocks: [
        { list: ["Claim and verify your Google profile if you haven't. Nothing else on this list works without it.", "Set the primary category to the service most customers search for, and keep hours accurate, including holidays.", "Ask recent customers for reviews and reply to every one, good or bad.", "Make sure the name, address and phone number match exactly across your website and the main directories."] },
      ],
    },
    {
      id: "after-the-checklist",
      title: "After the checklist",
      blocks: [
        { p: "Once the basics are in place, check how AI tools describe you. Some answer from your profile, some from your website and some from directories, so a gap in one can show up as a wrong or missing recommendation." },
      ],
    },
  ],
  faqId: "local-seo-faq",
  faq: [
    ["Is this the same as a Google ranking report?", "No. It checks the things you control. It doesn't measure where you rank for a search, which needs a rank tool and a location."],
    ["How long does it take to improve the score?", "Profile and listing fixes can take a few days to a few weeks to show. Reviews and content build over months."],
    ["Does my answer get saved?", "No. The score is calculated in your browser and nothing you enter is stored."],
  ],
  final: { title: "See what AI says about your business", lead: "Run the free scan to see whether ChatGPT, Gemini, Perplexity and Google's AI name you for the questions your customers ask." },
};

export const localKeywords: ToolPage = {
  slug: "local-keyword-generator",
  kind: "utility",
  badge: "kw",
  name: "local keywords",
  label: "Local Keyword Generator",
  h1: ["Local Keyword", "Generator"],
  source: "local-keywords",
  title: "Local Keyword Generator: Service and City Phrase Ideas",
  description: "Free local keyword generator. Combine your services, city and neighborhoods into the phrases customers search, grouped by intent. No sign-up.",
  keywords: ["local keyword generator", "local keyword ideas", "service area keywords", "keywords for local business", "city keyword ideas", "near me keywords", "local SEO keywords"],
  lead: "Enter your services and where you work. Get a list of local search phrases grouped by what the customer wants, ready to check in a keyword tool.",
  takeaways: [
    "Local searches combine a service with a place, and often with an intent word like 'emergency' or 'cost'.",
    "Generated phrases are ideas. They show no search volume, so check them in a keyword tool before you build pages around them.",
    "Only build pages for places you actually serve. A page for a town you don't work in won't help customers.",
  ],
  heroChecks: ["Phrases grouped by intent: service, near me, cost, emergency", "Works from your services, city and neighborhoods", "Runs in your browser; nothing is stored"],
  formTitle: "Generate local keyword ideas",
  formLead: "One service per line. Runs in your browser.",
  sections: [
    {
      id: "how-local-keywords-are-built",
      title: "How local keywords are built",
      blocks: [
        { p: "Most local searches follow a few patterns: the service with the city, the service with 'near me', an intent word such as 'emergency', 'cost' or 'same day', or a neighborhood name. This generator combines your inputs into those patterns so you can see the full set at once." },
      ],
    },
    {
      id: "checking-the-ideas",
      title: "Checking the ideas before you use them",
      blocks: [
        { list: ["Paste the list into a keyword tool or Google Ads Keyword Planner to see which phrases people actually search.", "Drop phrases nobody searches. Keep the ones with real volume and a clear service match.", "Pick one main phrase per page, and write the page for the customer who types it."] },
      ],
    },
    {
      id: "avoid-thin-pages",
      title: "Avoid thin pages",
      blocks: [
        { p: "It's tempting to make a page for every city-and-service pair. Search engines treat near-identical pages with only the place name changed as low quality. Make one page per service that you truly deliver, and add real local detail to each: the neighborhoods you cover, the jobs you've done there, and the questions customers in that area ask." },
      ],
    },
  ],
  faqId: "local-keywords-faq",
  faq: [
    ["Do these phrases show how many people search them?", "No. The generator builds the phrases only. Search volume comes from a keyword tool."],
    ["How many keywords should I target?", "Usually one main phrase per page, plus a few close variations. More pages only help when each one has real content."],
    ["Does my list get saved?", "No. The phrases are built in your browser and nothing you enter is stored."],
  ],
  final: { title: "See which of these phrases AI recommends you for", lead: "Run the free scan to check the questions your customers ask ChatGPT, Gemini and Perplexity, and which businesses they name." },
};
