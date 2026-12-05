import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const geo: ToolPage = {
  slug: "geo-rank-tracker",
  name: "AI search",
  label: "GEO Rank Tracker",
  badge: "#1",
  h1: ["Free GEO", "Rank Tracker"],
  source: "geo-rank-tracker",
  title: "Free GEO Rank Tracker: Your Ranking in AI Search",
  description:
    "Free GEO rank tracker. Check where your brand ranks in ChatGPT, Gemini, Perplexity and Google AI for the prompts customers ask, who beats you and what to fix.",
  keywords: [
    "GEO rank tracker",
    "generative engine optimization tool",
    "AI rank tracker",
    "ChatGPT rank tracker",
    "LLM rank tracking",
    "AI search ranking checker",
    "track brand in ChatGPT",
    "prompt tracking tool",
    "AI visibility checker free",
    "GEO tool free",
  ],
  lead: "Type the questions your customers ask AI. We ask them for you, several times and in several wordings, then show where you rank, who beats you, which sources AI trusts, and what to do next.",
  takeaways: [
      "GEO rank tracking asks AI the questions your customers ask, several times and in several wordings, then measures where you appear.",
      "Every prompt gets a visibility score, a competition score and your personal entry difficulty, with ranges instead of false precision.",
      "Mentions, recommendations and citations are measured separately, because AI can name you without recommending you.",
      "Every number links to the answers behind it, and the report ends with a prioritised action plan."
  ],
  heroChecks: ["Your rank and visibility score for each prompt", "How crowded each prompt is, and how hard it is for you to break in", "Every answer as evidence, plus a prioritised action plan"],
  formTitle: "Check your AI rankings, free",
  formLead: "Add up to three prompts. Your report is ready in a few minutes.",
  sections: [
    {
      id: "what-is-a-geo-rank-tracker",
      title: "What is a GEO rank tracker?",
      blocks: [
        { p: "GEO stands for generative engine optimization: making your brand show up in answers written by AI assistants like ChatGPT, Gemini, Perplexity, Claude and Google’s AI Overviews. A GEO rank tracker measures where you stand in those answers for the specific questions that matter to your business." },
        { p: "A classic rank tracker tells you that you’re in position 4 on Google for a keyword. A GEO rank tracker answers a different question: when someone asks AI for advice, does the answer name you, recommend you, link to your website, and how high on the list do you appear?" },
        { note: "AI answers change from one ask to the next. That’s why we ask every prompt several times and in several wordings, and show you a range, not a single lucky (or unlucky) result." },
      ],
    },
    {
      id: "why-track-rankings-in-ai-search",
      title: "Why track your rankings in AI search?",
      blocks: [
        { p: "More buying journeys now start with a question to an assistant instead of a list of blue links. The assistant writes a short answer with a handful of names. If yours isn’t one of them, the customer often never sees you at all." },
        {
          list: [
            "AI answers are short lists. Being fourth on Google still gets clicks; being left out of a three-name answer gets nothing.",
            "You can’t see it in your analytics. A customer steered to a competitor by ChatGPT never reaches your site, so nothing shows up in your reports.",
            "Different engines disagree. You can lead in Perplexity and be missing in ChatGPT for the same question.",
            "It’s measurable. Once you know which prompts you lose and why, you can fix specific pages and sources, and check again.",
          ],
        },
      ],
    },
    {
      id: "how-the-geo-rank-tracker-works",
      title: "How does the GEO rank tracker work?",
      blocks: [
        {
          steps: [
            ["Read your website", "We read a handful of your pages to learn your brand name, what you offer, and whether AI crawlers are allowed in."],
            ["Reword each prompt", "Each prompt gets a few same-intent rewordings, the way different customers would phrase the same need."],
            ["Ask the AI engine", "Every wording is asked several times through the engine’s official API, with live web search on and the country you chose."],
            ["Read every answer", "We record whether you’re named, recommended or cited, your position in any list, every competitor named and every source linked."],
            ["Score and explain", "The answers become a visibility score, a competition score, your entry difficulty, a leaderboard, citation analysis and an action plan, all with the raw answers attached."],
          ],
        },
      ],
    },
    {
      id: "what-the-geo-report-shows",
      title: "What does the GEO report show?",
      blocks: [
        {
          cards: [
            ["Visibility score", "One 0–100 number built from how often you’re mentioned, recommended and cited, and how high you appear."],
            ["Prompt Competition Score", "How firmly a few other brands already own the answers for this prompt, from Open opportunity to Dominated."],
            ["Your AI Entry Difficulty", "How hard it’s likely to be for you, specifically, to break in, with each factor shown separately."],
            ["Leaderboard", "Every brand AI named, with mention, recommendation and citation rates and share of voice."],
            ["Citation intelligence", "The review sites, directories, articles and competitor pages AI leans on, and which ones mention you."],
            ["Action plan", "What to do now, in 30 days and in 90 days, each step tied to evidence from the answers."],
          ],
        },
        { p: `Want to see one before you run your own? Open the [sample GEO report](/geo-rank-tracker/sample). It uses a fictional business and synthetic data, clearly labelled.` },
      ],
    },
    {
      id: "mentions-recommendations-and-citations",
      title: "Mentions, recommendations and citations: what’s the difference?",
      blocks: [
        { p: "Three things can happen when AI answers a question about your market, and they aren’t equally valuable:" },
        {
          table: {
            head: ["Outcome", "What it means", "Why it matters"],
            rows: [
              ["Mention", "Your brand appears anywhere in the answer", "You’re on the AI’s radar for this topic"],
              ["Recommendation", "The answer suggests you as a choice", "This is what actually sends customers your way"],
              ["Citation", "The answer links a page on your website as a source", "AI treats your site as an authority, and readers can click through"],
            ],
          },
        },
        { p: "A brand can be mentioned without being recommended (“some people also use X, but it’s pricey”) and cited without being recommended. The tracker counts each separately so you know which one to work on." },
      ],
    },
    {
      id: "prompt-competition-score-explained",
      title: "The Prompt Competition Score, explained",
      blocks: [
        { p: "Some questions have a settled answer: the same two or three brands appear every time, whatever the wording. Others are wide open, with different names on every ask. The Prompt Competition Score puts that on a 0–100 scale." },
        {
          table: {
            head: ["Score", "Band", "What it suggests"],
            rows: [
              ["0–19", "Open opportunity", "No brand owns this answer yet"],
              ["20–39", "Low competition", "A few names recur, but loosely"],
              ["40–59", "Competitive", "A clear group of regulars"],
              ["60–79", "Highly competitive", "The same few brands, most of the time"],
              ["80–100", "Dominated", "One or two brands own the answer"],
            ],
          },
        },
        { note: "This is our own heuristic, not a number any AI company publishes. When the sample is too small to place a prompt confidently, we show the range and don’t name a band." },
      ],
    },
    {
      id: "ai-entry-difficulty",
      title: "Your AI Entry Difficulty: why it’s personal",
      blocks: [
        { p: "Competition describes the prompt. Entry difficulty describes you. Two businesses looking at the same crowded prompt can face very different odds: one already has the right page, strong reviews on the sites AI cites, and crawlers allowed in; the other has none of that." },
        { p: "We combine the factors we can actually measure: whether you’re already mentioned or cited, whether the third-party sources AI uses include you, whether your site has a page focused on the prompt, technical access, and how far ahead the leader is. Anything we can’t measure for your report is marked “not measured” and left out of the score." },
      ],
    },
    {
      id: "how-to-choose-prompts-to-track",
      title: "How to choose the right prompts to track",
      blocks: [
        { p: "The best prompts are the questions a buyer asks just before choosing. Mix a few types:" },
        {
          list: [
            "Category questions: “best project management tool for small teams”.",
            "Local questions: “emergency plumber open now in Leeds”.",
            "Comparisons: “Notion vs Asana for agencies”.",
            "Alternatives: “cheaper alternatives to Mailchimp”.",
            "Trust questions: “is [your category] worth it for a five-person business?”.",
          ],
        },
        { p: "Not sure where to start? Enter your website and tap “Suggest prompts from my site”. The ideas come from what your pages say you do. They’re starting points, not measured search volume, so keep the ones that sound like your customers." },
      ],
    },
    {
      id: "how-to-improve-your-geo-rankings",
      title: "How to improve your GEO rankings",
      blocks: [
        {
          list: [
            "Publish a page that answers the prompt directly: who it’s for, what it costs, how it compares, in plain language near the top.",
            "Get included, accurately, on the review sites, directories and articles AI cites for your prompts. The report lists them.",
            "Make sure search crawlers like OAI-SearchBot, PerplexityBot, Googlebot and Bingbot can read your site.",
            "Add FAQ content and schema.org markup so your facts are unambiguous.",
            "Keep your name, services and details consistent everywhere they appear.",
            "Re-check the same prompts after each change. One measurement is a snapshot; the trend is what tells you it worked.",
          ],
        },
        { p: `For a wider view across many questions at once, run the ${LINKS.audit}.` },
      ],
    },
    {
      id: "geo-vs-seo",
      title: "GEO vs SEO: what changes?",
      blocks: [
        {
          table: {
            head: ["", "SEO", "GEO"],
            rows: [
              ["Goal", "Rank a page in search results", "Be named and recommended in AI answers"],
              ["Unit tracked", "Keyword", "Prompt (a natural-language question)"],
              ["Result", "A position on a page of links", "Inclusion, position and framing in a written answer"],
              ["Stability", "Fairly stable day to day", "Varies between asks, so it needs repeated sampling"],
              ["Main levers", "Content, links, technical SEO", "The same, plus third-party mentions and answer-ready pages"],
            ],
          },
        },
        { p: "Good SEO still helps: many AI engines search the web before answering. But ranking first on Google doesn’t guarantee being named by ChatGPT, which is why it’s worth measuring both." },
      ],
    },
    {
      id: "which-ai-engines-can-you-track",
      title: "Which AI engines can you track?",
      blocks: [
        {
          cards: [
            ["ChatGPT", `Asked through OpenAI’s API with web search, located in the country you choose. See also the ${LINKS.chatgpt}.`],
            ["Google AI Overviews and AI Mode", `Live Google mobile results for your country, collected through a search data provider. See the ${LINKS.aio}.`],
            ["Gemini", `Gemini’s API with Google Search grounding. See the ${LINKS.gemini}.`],
            ["Perplexity", `Perplexity’s API with live web search. See the ${LINKS.perplexity}.`],
            ["Claude", "Anthropic’s API with web search."],
            ["Microsoft Copilot", "Not available yet: there’s no integration we can measure reliably, so we don’t show numbers for it."],
          ],
        },
        { p: "The free check uses one engine at a time. Accounts can measure several engines together and track them over time." },
      ],
    },
    {
      id: "how-accurate-is-ai-rank-tracking",
      title: "How accurate is AI rank tracking?",
      blocks: [
        { p: "AI answers aren’t fixed, so any honest tracker has to deal with variation. Here’s how we handle it:" },
        {
          list: [
            "Repeated sampling. Each wording is asked several times, and each prompt in several wordings.",
            "Ranges, not just points. Rates come with 95% confidence intervals and scores with a likely range.",
            "Valid answers only. Errors, and searches where no AI answer appeared, are counted and shown but left out of the rates.",
            "Evidence attached. Every answer we collected is in the report, so you can check any number yourself.",
          ],
        },
        { note: "We measure through each provider’s API. That’s the most consistent method available, but it can differ from what a signed-in person sees in the consumer app, which may be personalised. Reports say so." },
      ],
    },
    {
      id: "free-geo-checker-vs-continuous-tracking",
      title: "Free GEO check vs continuous tracking",
      blocks: [
        {
          table: {
            head: ["", "Free GEO check", "Visibloom tracking"],
            rows: [
              ["Prompts", "Up to 3 per check", "Your full prompt list"],
              ["Engines", "One per check", "ChatGPT, Google AI Overviews, AI Mode, Gemini, Perplexity and Claude"],
              ["Frequency", "When you run it", "Re-measured on a schedule"],
              ["History", "One snapshot", "Trends and changes over time"],
              ["Fixes", "Action plan", "Done-for-you fixes and pages"],
            ],
          },
        },
        { p: `See the ${LINKS.plans} when you’re ready to track continuously.` },
      ],
    },
    {
      id: "who-should-use-a-geo-rank-tracker",
      title: "Who should use a GEO rank tracker?",
      blocks: [
        {
          cards: [
            ["Local businesses", "See whether AI names you when people nearby ask for the best option in your trade."],
            ["SaaS and online brands", "Check category, comparison and alternatives prompts where buyers shortlist tools."],
            ["Marketing agencies", "Show clients where they stand in AI search, with evidence they can verify."],
            ["Content and SEO teams", "Find the pages and sources to create or improve, and prove the change with a re-check."],
          ],
        },
      ],
    },
    {
      id: "related-free-ai-visibility-tools",
      title: "Related free AI visibility tools",
      blocks: [
        { p: `The GEO rank tracker goes deep on a few prompts you choose. For a broader picture, try the ${LINKS.audit}, which writes the questions for you and checks every engine, or the ${LINKS.competitors} to see who AI recommends instead of you. Every tool is listed on the ${LINKS.tools} page.` },
        { cta: "Run a free GEO check" },
      ],
    },
  ],
  faqId: "geo-rank-tracker-faq",
  faq: [
    ["Is the GEO rank tracker free?", "Yes. You can run a few free checks a day with up to three prompts each, with no card and no signup. We email you a link to the report."],
    ["What is a prompt?", "A question someone types into an AI assistant, such as “best accounting software for freelancers”. In GEO, prompts play the role keywords play in SEO."],
    ["How long does a check take?", "Usually a few minutes. The progress screen shows each stage and how many answers have been collected."],
    ["Why are my results different from what I see in ChatGPT?", "We ask through the provider’s API, with web search on and your chosen country. The consumer app can personalise answers for signed-in users, and every answer varies a little. That’s why we sample several times and show ranges."],
    ["Does it work in other countries and languages?", "Yes. Choose the country and language before you run the check. Google results use that country; the other engines are told where the user is and which language to answer in."],
    ["What does the Prompt Competition Score mean?", "How consistently a small group of other brands owns the answers for a prompt, from 0 (open) to 100 (dominated). It’s our own heuristic, not an official metric."],
    ["What’s the difference between competition and entry difficulty?", "Competition describes the prompt. Entry difficulty describes your chances on it, based on your existing mentions, citations, content and technical access."],
    ["Do you make up any of the numbers?", "No. Every number comes from the answers we collected, and those answers are in the report. If something couldn’t be measured, the report says “not measured” instead of guessing."],
    ["Can I track Microsoft Copilot?", "Not yet. We don’t have an integration we can measure reliably, so we don’t show Copilot numbers."],
    ["Can I track prompts over time?", `Yes, with a Visibloom account. Tracking re-asks your prompts on a schedule so you can see what changed. See the ${LINKS.plans}.`],
    ["Will you share my report?", "No. Your report has a private link that isn’t listed anywhere or indexed by search engines. It stays available for 90 days."],
  ],
  final: { title: "Find out where you rank in AI search", lead: "Pick the questions that matter. We’ll show you who AI recommends, why, and what to do about it." },
};
