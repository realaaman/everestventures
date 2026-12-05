import { COMPARE_HEAD, LINKS, features, visibloomHelps, workSteps } from "../shared";
import type { ToolPage } from "../types";

export const perplexity: ToolPage = {
  slug: "perplexity-visibility-tracker",
  engine: "perplexity",
  name: "Perplexity",
  label: "Perplexity Visibility Tracker",
  h1: ["Perplexity Visibility", "Tracker"],
  source: "perplexity-tracker",
  title: "Perplexity Visibility Tracker: Free Citation Check",
  description:
    "Free Perplexity visibility tracker. Find out if Perplexity names your business, whether your website is one of its cited sources, and who it recommends instead.",
  keywords: ["Perplexity visibility tracker", "Perplexity rank tracker", "Perplexity AI citations", "how to get cited by Perplexity", "does Perplexity recommend my business", "Perplexity SEO", "how to rank in Perplexity AI", "Perplexity brand mentions", "track Perplexity citations", "answer engine optimization"],
  lead: "Perplexity answers with sources. Find out if your business is in the answer, if your website is one of the sources, and who Perplexity sends your customers to instead.",
  takeaways: [
      "Perplexity searches the web for nearly every question and shows its sources, so being cited is as important as being named.",
      "It favours pages that answer the question directly and early, with specific facts it can quote.",
      "Competitors who win on Perplexity often win through one or two well-cited pages, which you can see and out-answer.",
      "Track the same questions monthly: Perplexity’s sources shift as new pages are published."
  ],
  heroChecks: ["Whether Perplexity names your business, and in what position", "Whether your website is one of the sources it cites", "Which competitors and websites it relies on instead"],
  formTitle: "Run a free Perplexity visibility check",
  formLead: "See whether Perplexity recommends your business, and whether it cites your site when it does.",
  sections: [
    {
      id: "what-is-a-perplexity-visibility-tracker",
      title: "What is a Perplexity visibility tracker?",
      blocks: [
        { p: "A Perplexity visibility tracker measures how your business shows up when people ask Perplexity questions you’d want to be the answer to. It asks the questions your customers ask, reads each answer, and records two things that matter on Perplexity more than anywhere else: whether you’re named, and whether your website is one of the sources listed beside the answer." },
        { p: "Visibloom’s tracker does this for free. It builds the questions from your own website, runs each one more than once (Perplexity’s answers shift from one ask to the next), and gives you a score with the evidence behind it." },
        { note: "Perplexity is one of six platforms in every free report. The same check also covers ChatGPT, Google AI Overviews, Google AI Mode, Gemini and Claude." },
      ],
    },
    {
      id: "why-perplexity-visibility-matters-2026",
      title: "Why is Perplexity visibility important in 2026?",
      blocks: [
        { p: "People don’t open Perplexity to browse. They open it to decide: which contractor to call, which software to buy, which clinic has the best reputation. By the time someone reads a Perplexity answer, they’re close to acting on it." },
        { list: ["Short lists win. An answer usually names a handful of businesses. If you’re not one of them, the customer may never see your name.", "Sources get clicked. Every answer shows where it came from, and curious buyers open those sources to check. A cited website gets qualified visits.", "It reads the live web. What’s published today can shape tomorrow’s answers, so it rewards businesses that keep their information fresh.", "Your competitors may already be there. If a rival is named on the questions you care about, they’re collecting customers you never got a shot at."] },
        { p: `Perplexity isn’t the only AI people use, which is why the free report compares it side by side with the others. If most of your customers start on Google, also look at the ${LINKS.aio}.` },
      ],
    },
    {
      id: "how-perplexity-chooses-and-cites-sources",
      title: "How does Perplexity choose and cite sources?",
      blocks: [
        { p: "For most questions Perplexity runs a web search first, reads a set of pages, and writes an answer built from them, with numbered references pointing back to each page. That process shapes who gets named." },
        { h3: "What it tends to pick" },
        { list: ["Pages that answer the exact question in plain text, near the top", "Comparison pieces, “best of” lists and buyer’s guides for your category", "Review platforms and directories with real reviews", "Discussion threads, where people recommend businesses in their own words", "Business websites with clear, specific facts: services, prices, service areas, credentials"] },
        { h3: "What makes it skip a page" },
        { list: ["The answer is buried in images, PDFs or scripts it can’t read well", "The page is slow, blocked in robots.txt, or not indexed by search", "Vague marketing copy with no concrete facts to quote", "Information that contradicts what other sources say about you"] },
        { p: "Perplexity crawls with its own bot, PerplexityBot. If your robots.txt blocks it, your site is much less likely to be read and cited, even if people mention you elsewhere." },
      ],
    },
    {
      id: "explicit-vs-implicit-citations-perplexity",
      title: "Understanding explicit and implicit citations",
      blocks: [
        { p: "Not every mention is equal. We separate them into two kinds, because they need different fixes." },
        { cards: [["Explicit citation", "Your own page is listed as one of the answer’s sources. Readers can click straight through to you, and Perplexity is vouching for your page as evidence."], ["Implicit citation", "Your business is named or described, but the sources are someone else’s pages: a review site, a directory, a news story. You get the mention, but the click and the authority go elsewhere."]] },
        { p: "Both are good news, but they point to different work. Lots of implicit mentions and no explicit ones usually means people talk about you, but your own site doesn’t answer the question well enough to be the source. Explicit citations without mentions usually means your page is useful but doesn’t make clear who you are and why to choose you." },
        { p: "Your report shows both for every question, plus the third-party pages that mention you, so you can see which sites are carrying your reputation." },
      ],
    },
    {
      id: "how-the-perplexity-visibility-tracker-works",
      title: "How does the Perplexity visibility tracker work?",
      blocks: workSteps("Perplexity", "Each question goes to Perplexity several times, because the same question can produce a different answer and source list minutes later. We keep the full answer and every source it lists."),
    },
    {
      id: "how-to-check-brand-visibility-in-perplexity",
      title: "How to check your brand’s visibility in Perplexity",
      blocks: [
        { p: "You can spot-check by hand. It’s worth doing once, so you understand what the tracker measures." },
        { list: ["Write ten questions a new customer would ask, without your business name in them. Mix “best … in [city]”, comparisons, price and “who should I hire” questions.", "Ask each one in a fresh thread, so earlier questions don’t steer the answer.", "Ask each question at least three times. Note whether you’re named, your position, and every source listed.", "Count how often a competitor appears where you don’t."], ordered: true },
        { p: "Doing this properly takes an hour or two, and the results are noisy unless you repeat it. The tracker does the same thing automatically, with more questions and more runs, and keeps every answer as evidence." },
        { cta: "Check my Perplexity visibility" },
      ],
    },
    {
      id: "track-brand-mentions-and-citations-in-perplexity",
      title: "How to track brand mentions and citations in Perplexity",
      blocks: [
        { p: "One check is a snapshot. Tracking tells you whether things are getting better, and why. These are the numbers worth following over time:" },
        { table: { head: ["Metric", "What it tells you"], rows: [["Mention rate", "Share of answers that name your business"], ["Explicit citation rate", "Share of answers that list your website as a source"], ["Average position", "How high you appear when you are named"], ["Share of voice", "Your mentions compared with every competitor’s"], ["Source overlap", "Which cited sites mention you, and which only mention competitors"]] } },
        { p: "Re-check monthly at minimum, and after any change you make, like publishing a page or getting listed somewhere new. Because Perplexity reads the live web, the effect of a change can show up within days." },
        { p: "With a free Visibloom account, your scans are kept so you can see the trend, not just today’s number." },
      ],
    },
    {
      id: "how-perplexity-is-changing-search",
      title: "How Perplexity is changing the future of search",
      blocks: [
        { p: "Search used to end with a list of links and the work of reading them. Perplexity does the reading for you and hands back a summary, with the links as proof. That changes what “ranking” means." },
        { list: ["From ten links to a few names: being on page one isn’t the goal any more; being in the answer is.", "From keywords to questions: people type full sentences, with context like budget, location and urgency.", "From one visit to many sources: an answer is stitched from several pages, so your reputation across the web counts, not just your own site.", "From clicks to trust: fewer people click through, but those who do arrive already convinced."] },
        { p: "None of this makes classic SEO useless. Perplexity still needs to find and read pages. It means you also have to be quotable, consistent and present on the sites it trusts." },
      ],
    },
    {
      id: "perplexity-seo-vs-geo",
      title: "Perplexity SEO vs. generative engine optimization (GEO)",
      blocks: [
        { p: "“Perplexity SEO” is what most people search for; the wider practice is called generative engine optimization, or GEO. They overlap more than they differ." },
        { table: { head: COMPARE_HEAD, rows: [["Goal", "Rank a page in a list of results", "Be named and cited inside an AI answer"], ["Unit of competition", "Keywords", "Questions and conversations"], ["What gets measured", "Positions, clicks", "Mentions, citations, share of voice"], ["Where you need to be", "Mostly your own website", "Your website plus the sites AI cites"], ["How results vary", "Fairly stable day to day", "Changes between asks; needs repeated checks"]] } },
        { p: "For Perplexity, the overlap is large: crawlable pages, clear structure and genuine authority help both. The difference is that GEO also cares about how quotable your facts are and where else on the web you’re mentioned." },
      ],
    },
    {
      id: "how-to-improve-perplexity-rankings",
      title: "Best practices to improve Perplexity rankings",
      blocks: [
        { list: ["Answer first, then explain. Open each service page with a two- or three-sentence answer to the question it targets.", "Be specific. Prices or price ranges, service areas, turnaround times, credentials and guarantees give Perplexity facts it can quote.", "One page per job. A separate page for each service and each area you serve beats one long page that tries to cover everything.", "Keep facts identical everywhere. Your name, address, phone and services should match on your site and every listing.", "Add structured data. Mark up your business, services, reviews and FAQs with schema.org so there’s no ambiguity.", "Collect fresh, real reviews, and reply to them. Recent reviews on well-known platforms are a frequent Perplexity source.", "Let the crawlers in. Check robots.txt allows PerplexityBot and search engines, and that pages load fast."], ordered: true },
        { p: `Not sure which of these matters most for you? The free report ranks them for your business, based on what Perplexity actually said.` },
      ],
    },
    {
      id: "how-to-get-cited-by-perplexity",
      title: "How to get your website cited by Perplexity",
      blocks: [
        { p: "Getting mentioned and getting cited are different jobs. To become an explicit source, your page has to be the best available evidence for the question." },
        { steps: [["Find the questions you lose", "Use your report to list the questions where Perplexity cites other sites, and note which pages it chose."], ["Study the winners", "Look at what those pages have that yours doesn’t: a direct answer, a table, a price, a local detail."], ["Publish the better answer", "Write a page that answers that question more clearly and specifically than any of them, on your own domain."], ["Make it easy to read", "Plain HTML text, clear headings, a short summary at the top, structured data, and fast loading."], ["Earn a few references", "Get that page linked or mentioned from relevant local or industry sites, so it isn’t an island."]] },
        { p: "Then re-check. If the page is good and reachable, Perplexity can start citing it quickly." },
      ],
    },
    {
      id: "perplexity-visibility-tracker-features",
      title: "Core features of the Perplexity visibility tracker",
      blocks: features("Perplexity", [
        ["Explicit vs implicit citations", "See where Perplexity links your site as a source, and where it names you but credits someone else."],
        ["Every source, every answer", "The full list of pages Perplexity relied on for each question, ranked by how often they appear."],
      ]),
    },
    {
      id: "track-competitor-visibility-in-perplexity",
      title: "How to track competitor visibility in Perplexity",
      blocks: [
        { p: "Your report lists every business Perplexity names for your questions, how often, and alongside which sources. That shows you not just who’s ahead, but why." },
        { list: ["Share of voice: what slice of all mentions goes to each competitor, and to you.", "Question-level wins: the exact questions where a competitor is named and you’re not.", "Source advantage: the review sites, directories and articles that mention a competitor but not you. These are often the fastest gap to close."] },
        { p: `For a cross-platform view of who AI recommends instead of you, use the ${LINKS.competitors} tool. It compares competitors across Perplexity, ChatGPT, Gemini and Google in one report.` },
      ],
    },
    {
      id: "how-visibloom-improves-perplexity-visibility",
      title: "How Visibloom helps improve your Perplexity visibility",
      blocks: visibloomHelps("Perplexity", "Because Perplexity reads the live web, the work that moves it most is publishing better answers and getting listed on the sources it trusts, which is what we help you do."),
    },
  ],
  faqId: "perplexity-visibility-faq",
  faq: [
    ["How do I check if Perplexity mentions my business?", "Enter your website in the form above. We ask Perplexity the questions your customers ask, several times each, and show every answer that named you, every source it cited, and the competitors it named instead."],
    ["Is the Perplexity visibility tracker free?", "Yes. No credit card and no signup. The report is emailed to you, and you can run up to 3 free checks a day."],
    ["How do I get my website cited as a source in Perplexity?", "Publish a page that answers the question more directly and specifically than the pages Perplexity cites now, make sure PerplexityBot can crawl it, add structured data, and earn a few relevant mentions of that page."],
    ["What sources does Perplexity use for local businesses?", "It varies by question, but review platforms, directories, local news, “best of” articles, discussion threads and clear business websites come up often. Your report lists the exact sources for your category and city."],
    ["What’s the difference between an explicit and an implicit citation?", "An explicit citation lists your own web page as a source. An implicit one names or describes your business while crediting someone else’s page, such as a review site."],
    ["Why does Perplexity give different answers to the same question?", "It searches the web each time and writes a new answer, so the sources and the businesses named can change between asks. That’s why we run each question several times and report rates, not single results."],
    ["Should I block or allow PerplexityBot?", "If you want to be cited, allow it. Blocking PerplexityBot in robots.txt makes it much harder for Perplexity to read and cite your pages."],
    ["Does ranking on Google help me rank in Perplexity?", "It helps indirectly, because crawlable, well-structured, trusted pages do well in both. But Perplexity runs its own retrieval, so a top Google ranking doesn’t guarantee a citation."],
    ["How long does it take to improve Perplexity visibility?", "Often days to weeks for a new or improved page to start being cited, because Perplexity reads the live web. Reputation changes, like new reviews and listings, take longer to add up."],
    ["Can I see which competitors Perplexity recommends instead of me?", "Yes. The report shows every business named, how often, on which questions, and which sources mentioned them."],
    ["Why is my Perplexity visibility score 0%?", "Perplexity didn’t name you in any answer we checked. It’s common for smaller businesses and usually comes down to thin pages, a blocked crawler, or not being listed on the sources Perplexity uses."],
    ["Does Visibloom guarantee a Perplexity ranking?", "No one can. Answers change, and Perplexity decides what to cite. We measure carefully, show how sure each number is, and help you improve the odds."],
    ["Does the free check cover other AI platforms too?", `Yes: ChatGPT, Google AI Overviews, Google AI Mode, Gemini and Claude, in the same report. See also the ${LINKS.chatgpt} and the ${LINKS.gemini}.`],
  ],
  final: { title: "Is Perplexity citing your competitors instead of you?", lead: "See which businesses Perplexity names, which sites it trusts, and how to become one of them. Start with your free Perplexity visibility report." },
};
