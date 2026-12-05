import { COMPARE_HEAD, LINKS, features, visibloomHelps, workSteps } from "../shared";
import type { ToolPage } from "../types";

export const chatgpt: ToolPage = {
  slug: "chatgpt-visibility-tracker",
  engine: "chatgpt",
  name: "ChatGPT",
  label: "ChatGPT Visibility Tracker",
  h1: ["ChatGPT Visibility", "Tracker"],
  source: "chatgpt-tracker",
  title: "ChatGPT Visibility Tracker: Free ChatGPT Rank Check",
  description:
    "Free ChatGPT visibility tracker. See if ChatGPT mentions or recommends your business, where it ranks you, which competitors it names and which sites it cites.",
  keywords: ["ChatGPT visibility tracker", "ChatGPT rank tracker", "ChatGPT brand mentions", "does ChatGPT recommend my business", "how to show up in ChatGPT", "how to rank in ChatGPT", "how to get mentioned by ChatGPT", "ChatGPT SEO", "AI visibility checker", "generative engine optimization"],
  lead: "When someone asks ChatGPT who to hire or what to buy, is your business in the answer? Track your mentions, ranking position, citations and the competitors ChatGPT names instead.",
  takeaways: [
      "ChatGPT recommends businesses using live web search plus what it learned in training, so reviews, listings and clear pages all matter.",
      "Visibility is measured over many answers, not one: ChatGPT’s answers vary between chats, so a single check can mislead.",
      "Being named, being recommended and having your site cited are three different results, and the tracker reports each.",
      "The fastest wins usually come from pages that answer customer questions directly and from the review sites ChatGPT already cites."
  ],
  heroChecks: ["Whether ChatGPT mentions your business, and where it ranks you", "Which competitors ChatGPT recommends instead of you", "Which websites ChatGPT cites when it answers"],
  formTitle: "Run a free ChatGPT visibility check",
  formLead: "Find out whether ChatGPT recommends your business when customers ask about what you sell.",
  sections: [
    {
      id: "what-is-a-chatgpt-visibility-tracker",
      title: "What is a ChatGPT visibility tracker?",
      blocks: [
        { p: "A ChatGPT visibility tracker tells you how often ChatGPT brings up your business when people ask it for help choosing. It puts realistic customer questions to ChatGPT, reads every answer, and records whether you were named, how high you came, which rivals were named, and which web pages were linked as sources." },
        { p: "Visibloom’s version is free and built for real businesses, not just big brands. It works out the questions from your own website, asks each one more than once, and shows you the answers word for word, so you can see exactly what ChatGPT says about you." },
        { note: "ChatGPT is one of six platforms in every free report. The same check covers Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude." },
      ],
    },
    {
      id: "why-chatgpt-visibility-matters-2026",
      title: "Why is ChatGPT visibility important in 2026?",
      blocks: [
        { p: "ChatGPT has become a first stop for a huge number of people when they need advice, including advice on who to buy from. Questions that used to go to a search engine, or to a friend, now go to a chat window." },
        { list: ["It answers with a recommendation, not a list. A reply usually names a few options and often suggests one. Being that one is worth far more than being the tenth link.", "People trust the tone. A conversational answer feels like advice from someone who knows, so the businesses named get a head start on trust.", "It shapes the shortlist before your website is ever visited. If you’re not named, you may never get the chance to make your case.", "It’s growing as a starting point for local and service searches, not only for big purchases."] },
        { p: `ChatGPT matters most when your customers research before they buy. If they mostly start on Google, compare it with the ${LINKS.aio}.` },
      ],
    },
    {
      id: "how-chatgpt-chooses-and-cites-sources",
      title: "How does ChatGPT choose and cite sources?",
      blocks: [
        { p: "ChatGPT answers from two places: what its model learned in training, and, for many questions, a live web search it runs before replying. When it searches, it can show links to the pages it used. When it doesn’t, the answer comes from what it already knows about your category." },
        { h3: "What makes a business more likely to be named" },
        { list: ["It’s described the same way in many places: website, listings, reviews, articles", "Its website states plainly what it does, where, for whom, and at what price", "Trusted third-party sites mention it: review platforms, directories, local press, industry lists", "It has a clear identity, so it isn’t confused with a similarly named business"] },
        { h3: "What makes ChatGPT pass you over" },
        { list: ["Little or inconsistent information about you on the web", "A website that hides key facts in images or scripts", "Crawlers blocked in robots.txt, so search can’t read your pages", "Competitors who are simply mentioned more often, in more places"] },
        { p: "OpenAI’s search crawler is called OAI-SearchBot. If you want your pages to be eligible to appear and be linked in ChatGPT’s search answers, make sure your robots.txt doesn’t block it." },
      ],
    },
    {
      id: "explicit-vs-implicit-citations-chatgpt",
      title: "Understanding explicit and implicit citations",
      blocks: [
        { p: "When ChatGPT talks about your business, it’s either pointing to your site or relying on something else. We track both separately." },
        { cards: [["Explicit citation", "ChatGPT links your own page as a source for its answer. People can click through, and your site is being treated as the authority."], ["Implicit citation", "ChatGPT names or describes you without linking your site. The information came from somewhere else: a review platform, a directory, an article, or what it learned in training."]] },
        { p: "Implicit mentions are still valuable; they mean your reputation is reaching the model. But if you never get explicit citations, your own site probably isn’t answering the questions well, and you’re relying on other people to describe you." },
        { p: "Your report splits answers into named-and-linked, named-only and linked-only, and lists the third-party pages that mention you." },
      ],
    },
    {
      id: "how-the-chatgpt-visibility-tracker-works",
      title: "How does the ChatGPT visibility tracker work?",
      blocks: workSteps("ChatGPT", "Each question goes to ChatGPT with web search, several times over, because the same question can get a different answer on the next try. We keep every answer and every link."),
    },
    {
      id: "how-to-check-brand-visibility-in-chatgpt",
      title: "How to check your brand’s visibility in ChatGPT",
      blocks: [
        { p: "You can test it yourself in ten minutes, and it’s worth doing once." },
        { list: ["Open a new chat, or a temporary chat, so your history and memory don’t steer the answer.", "Ask the way a customer would, without naming yourself: “Who’s the best [your service] in [your city]?”, “Which [your service] is good for [specific need]?”", "Ask the same question three or four times in fresh chats. Note when you’re named, your position, and any links.", "Then ask directly: “What do you know about [your business]?” Check it for mistakes."], ordered: true },
        { p: "Hand-checking has limits: answers vary between asks, they can depend on your location and account, and ten questions isn’t much evidence. The tracker runs more questions, more times, and keeps the full record." },
        { cta: "Check my ChatGPT visibility" },
      ],
    },
    {
      id: "track-brand-mentions-and-citations-in-chatgpt",
      title: "How to track brand mentions and citations in ChatGPT",
      blocks: [
        { p: "To know whether you’re gaining or losing ground, follow the same few numbers on the same questions over time:" },
        { table: { head: ["Metric", "What it tells you"], rows: [["Mention rate", "How often ChatGPT names you across your questions"], ["Top-pick rate", "How often you’re the first business it suggests"], ["Average position", "Where you appear when you’re named"], ["Explicit citation rate", "How often your website is linked as a source"], ["Share of voice", "Your mentions compared with each competitor’s"]] } },
        { p: "Check at least monthly. ChatGPT’s underlying models and search results both change, so a drop isn’t always your fault, but you want to know about it quickly. Keep the question set stable so the numbers are comparable." },
        { p: "With a free Visibloom account, every scan is saved, so you can see the line move." },
      ],
    },
    {
      id: "how-chatgpt-is-changing-search",
      title: "How ChatGPT is changing the future of search",
      blocks: [
        { p: "Typing keywords and scanning results is giving way to asking a question and getting a recommendation. ChatGPT is the clearest example of that shift." },
        { list: ["Conversations, not queries: people describe their situation (“I’ve got a leaking boiler and two kids, who can come today?”) and expect a tailored answer.", "Follow-ups narrow the field: after the first answer, people ask “which of those is cheapest?” or “which has the best reviews?”, and each follow-up is another chance to win or lose.", "Reputation travels: what review sites, articles and forums say about you feeds into the answer, not just your own pages.", "Fewer, warmer clicks: people who do click through from ChatGPT arrive with a decision half made."] },
        { p: "Businesses that adapt early, with clear facts, strong reviews and pages that answer real questions, get named. Those that don’t are simply absent from the conversation." },
      ],
    },
    {
      id: "chatgpt-seo-vs-geo",
      title: "ChatGPT SEO vs. generative engine optimization (GEO)",
      blocks: [
        { p: "People search for “ChatGPT SEO”, but the discipline has a broader name: generative engine optimization, or GEO. Here’s how it compares with the SEO you know." },
        { table: { head: COMPARE_HEAD, rows: [["Goal", "Rank a page in search results", "Be named, recommended and cited in AI answers"], ["What you optimize", "Pages for keywords", "Facts, reputation and pages for questions"], ["Where it happens", "Mostly on your website", "Your site plus everywhere you’re mentioned"], ["How you measure it", "Rankings, clicks, impressions", "Mentions, recommendations, citations, share of voice"], ["Stability", "Fairly steady", "Varies between asks; needs repeated sampling"]] } },
        { p: "Good SEO is still the foundation: ChatGPT’s web search needs to find and read your pages. GEO adds the parts SEO tools don’t measure: whether AI actually says your name." },
      ],
    },
    {
      id: "how-to-improve-chatgpt-rankings",
      title: "Best practices to improve ChatGPT rankings",
      blocks: [
        { list: ["Say exactly what you do, where. Your homepage and service pages should state your services, locations and who you serve in the first lines.", "Make every listing match. Same business name, address, phone, hours and services on your site, Google, and every directory.", "Write pages for real questions. Cost, timing, what’s included, how to choose: one clear page per service and per area.", "Use structured data. schema.org markup for your business, services, reviews and FAQs removes guesswork.", "Build genuine reputation. Recent reviews, replies to them, and mentions in local press or industry sites all feed the answers.", "Keep crawlers welcome. Allow OAI-SearchBot and search engines in robots.txt, and keep pages fast.", "Fix what ChatGPT gets wrong. If it states an old address or a service you don’t offer, correct the sources it’s likely using."], ordered: true },
        { p: "The free report ranks these for your business, based on what ChatGPT actually said about you and your competitors." },
      ],
    },
    {
      id: "how-to-get-cited-by-chatgpt",
      title: "How to get your website cited by ChatGPT",
      blocks: [
        { p: "A link from ChatGPT happens when its web search finds your page and judges it the best evidence for the question. You can improve the odds." },
        { steps: [["Pick the questions", "From your report, choose the questions where ChatGPT links other sites and not yours."], ["Check what it linked", "Open those pages. Note what they offer: a direct answer, a price, a comparison, a local detail."], ["Write the better page", "Answer that question on your own site, more clearly and specifically, with the answer at the top."], ["Make it machine-readable", "Plain text, clear headings, structured data, fast loading, and no crawler blocks."], ["Give it support", "Link to it from your homepage and related pages, and earn a mention or two from relevant sites."]] },
        { p: "Then run the check again. Citations come and go, so look at the rate over several runs, not a single answer." },
      ],
    },
    {
      id: "chatgpt-visibility-tracker-features",
      title: "Core features of the ChatGPT visibility tracker",
      blocks: features("ChatGPT", [
        ["Mentions vs top picks", "See when ChatGPT just lists you, and when it puts you first."],
        ["What ChatGPT says about you", "The full answers, so you can catch wrong facts, old details or a weak description."],
      ]),
    },
    {
      id: "track-competitor-visibility-in-chatgpt",
      title: "How to track competitor visibility in ChatGPT",
      blocks: [
        { p: "Every business ChatGPT names for your questions goes into your report, with how often it appeared and on which questions." },
        { list: ["Who leads: competitors ranked by share of voice across all your questions.", "Where they beat you: the exact questions where a rival is named and you aren’t.", "Why they’re there: the sources linked alongside them, which show where their reputation comes from."] },
        { p: `To compare competitors across ChatGPT, Perplexity, Gemini and Google at once, use the ${LINKS.competitors} tool.` },
      ],
    },
    {
      id: "how-visibloom-improves-chatgpt-visibility",
      title: "How Visibloom helps improve your ChatGPT visibility",
      blocks: visibloomHelps("ChatGPT", "ChatGPT rewards businesses that are described clearly and consistently in many places, so we work on your site and your wider reputation together."),
    },
  ],
  faqId: "chatgpt-visibility-faq",
  faq: [
    ["How do I check if ChatGPT recommends my business?", "Enter your website in the form above. We ask ChatGPT the questions your customers ask, several times each, and show every answer that named you, where you ranked, and who was named instead."],
    ["Is the ChatGPT visibility tracker free?", "Yes. No credit card and no signup. The report is emailed to you, and you can run up to 3 free checks a day."],
    ["How do I get my business mentioned by ChatGPT?", "Make your business easy to describe: clear service pages, identical details on every listing, structured data, genuine reviews, and mentions on sites ChatGPT trusts. Your report shows which of these you’re missing."],
    ["How do I rank higher in ChatGPT answers?", "Focus on the questions where competitors are named and you aren’t. Publish pages that answer them better, strengthen your reviews and listings, and re-check to see what moved."],
    ["Does ChatGPT use Google to find businesses?", "ChatGPT runs its own web search for many questions rather than showing Google’s results. Strong, crawlable pages help in both, but ranking on Google doesn’t guarantee a ChatGPT mention."],
    ["Why does ChatGPT say wrong things about my business?", "It’s working from whatever it found or learned, which may be out of date. Correct your website and listings first, since they’re the most likely sources, then check again."],
    ["What is OAI-SearchBot and should I allow it?", "It’s OpenAI’s crawler for ChatGPT’s search features. If you want your pages to be eligible to appear and be linked in ChatGPT search answers, allow it in robots.txt."],
    ["Why does ChatGPT give different answers each time?", "Answers are generated fresh each time and may use different search results, so the businesses named can change. We run each question several times and report rates, not one-off results."],
    ["What’s the difference between a mention and a citation in ChatGPT?", "A mention is your business being named in the answer. A citation is your web page being linked as a source. You can have either without the other."],
    ["Can I track my competitors in ChatGPT?", "Yes. The report lists every business ChatGPT named for your questions, how often, and where they beat you."],
    ["Why is my ChatGPT visibility score 0%?", "ChatGPT didn’t name you in any answer we checked. That’s common for smaller businesses and usually comes down to thin or unclear pages, inconsistent listings, or few third-party mentions."],
    ["Does Visibloom guarantee ChatGPT rankings?", "No one can. ChatGPT decides what to say, and answers change. We measure carefully, show how sure each number is, and help you improve the odds."],
    ["Does the free check cover other AI platforms?", `Yes: Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, in the same report. See also the ${LINKS.perplexity} and the ${LINKS.gemini}.`],
  ],
  final: { title: "Is ChatGPT recommending your competitors instead of you?", lead: "See what ChatGPT says about your business, where competitors are winning, and what to fix first. Start with your free ChatGPT visibility report." },
};
