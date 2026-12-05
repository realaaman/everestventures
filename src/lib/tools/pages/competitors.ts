import { LINKS, features, visibloomHelps, workSteps } from "../shared";
import type { ToolPage } from "../types";

export const competitors: ToolPage = {
  slug: "ai-competitor-analysis",
  name: "AI search",
  label: "AI Competitor Analysis",
  h1: ["AI Competitor", "Analysis"],
  source: "competitor-analysis",
  title: "AI Competitor Analysis: Who Does AI Recommend?",
  description:
    "Free AI competitor analysis. See which competitors ChatGPT, Gemini, Perplexity and Google’s AI recommend instead of you, their share of voice and their sources.",
  keywords: ["AI competitor analysis", "AI share of voice", "competitor AI visibility", "who does ChatGPT recommend", "competitor analysis tool free", "AI search competitor tracking", "GEO competitor analysis", "track competitors in ChatGPT", "LLM share of voice", "AI brand comparison"],
  lead: "When customers ask AI who to choose, which competitors get named and why? See your share of voice across ChatGPT, Gemini, Perplexity and Google’s AI, and where you’re losing.",
  takeaways: [
      "AI answers are short lists, so losing a spot to a competitor means losing the customer before they compare.",
      "You don’t need to list your competitors: the analysis finds the businesses AI actually names, which are often unexpected.",
      "Share of voice shows your slice of all AI mentions in your market, compared fairly with each rival.",
      "The sources cited alongside a competitor show exactly where their AI reputation comes from, and where to win it back."
  ],
  heroChecks: ["Which competitors AI recommends instead of you", "Your share of voice compared with each of them", "The questions and sources where they beat you"],
  formTitle: "Run a free AI competitor analysis",
  formLead: "See who AI recommends in your market, and where you stand against them.",
  sections: [
    {
      id: "what-is-ai-competitor-analysis",
      title: "What is AI competitor analysis?",
      blocks: [
        { p: "AI competitor analysis means finding out which businesses AI assistants recommend in your market, how often, and why. Instead of comparing keyword rankings, you compare who gets named when customers ask ChatGPT, Gemini, Perplexity or Google’s AI for help choosing." },
        { p: "Visibloom’s free tool asks those platforms the questions your customers ask, records every business named, and turns it into a competitor league table: your share of voice, theirs, the questions where each one wins, and the websites that send AI their way." },
        { note: "You don’t need to list your competitors first. We find the ones AI actually names, which are often not the ones you’d expect." },
      ],
    },
    {
      id: "why-ai-competitor-analysis-matters-2026",
      title: "Why does AI competitor analysis matter in 2026?",
      blocks: [
        { p: "AI answers are short lists. When a customer asks for the best option and gets three names, every business not on that list has lost before the customer ever compared prices." },
        { list: ["Your real competitors may have changed. AI often names businesses you don’t think of as rivals: a newer company with great reviews, a directory, a national brand.", "Wins are invisible without measuring. Your analytics don’t show the customers who were sent to a competitor by an AI answer.", "The gap compounds. Businesses that get named earn more reviews and mentions, which gets them named more.", "It shows you what to copy. A competitor’s AI visibility comes from specific pages and sources you can study."] },
      ],
    },
    {
      id: "how-ai-chooses-which-businesses-to-recommend",
      title: "How do AI assistants choose which businesses to recommend?",
      blocks: [
        { p: "Each platform works a little differently, but they look for the same things: a clear match for the question, consistent facts, and independent evidence that the business is good." },
        { cards: [["ChatGPT", `Combines what it learned in training with live web search. Rewards businesses described consistently across many sources. See the ${LINKS.chatgpt}.`], ["Perplexity", `Searches the web for nearly every question and cites its sources. Rewards pages and listings that answer directly. See the ${LINKS.perplexity}.`], ["Gemini", `Can ground answers in Google Search and Google’s place data. Rewards a complete Google presence. See the ${LINKS.gemini}.`], ["Google AI Overviews", `Summarise Google’s own results above the links. Reward indexed pages that answer the search early. See the ${LINKS.aio}.`]] },
        { p: "Because the platforms differ, a competitor can dominate one and barely appear on another. Comparing them side by side shows where each rival’s strength really comes from." },
      ],
    },
    {
      id: "ai-share-of-voice-mentions-and-citations",
      title: "Understanding share of voice, mentions and citations",
      blocks: [
        { p: "Three measures tell you how you stack up:" },
        { table: { head: ["Measure", "What it means", "Why it matters"], rows: [["Mentions", "How many answers name a business", "Raw presence in AI answers"], ["Share of voice", "One business’s mentions as a share of all mentions in the market", "Your slice of the attention, compared fairly"], ["Explicit citations", "Answers that link a business’s own website as a source", "Shows whose site AI treats as the authority"], ["Implicit citations", "Answers that name a business but credit other pages", "Shows whose reputation lives on third-party sites"]] } },
        { p: "A competitor with high mentions but few explicit citations is winning on reputation, through reviews, directories and articles. One with many explicit citations is winning on content. The fix for each is different." },
      ],
    },
    {
      id: "how-the-ai-competitor-analysis-tool-works",
      title: "How does the AI competitor analysis tool work?",
      blocks: workSteps("every AI platform", "Each question goes to ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, several times. We record every business named in every answer, and every source linked."),
    },
    {
      id: "how-to-find-who-ai-recommends-instead-of-you",
      title: "How to find out who AI recommends instead of you",
      blocks: [
        { p: "You can get a feel for it by hand:" },
        { list: ["List the five questions that matter most to your sales, without your name in them.", "Ask each one on ChatGPT, Gemini and Perplexity, and search it on Google. Use fresh chats and a private window.", "Write down every business named, in order, and every source linked.", "Repeat the next day. You’ll see the names shift, which is why one look isn’t enough."], ordered: true },
        { p: "That’s twenty-plus answers for a rough picture. The free analysis runs far more, across six platforms, and counts it all for you." },
        { cta: "See who AI recommends" },
      ],
    },
    {
      id: "track-competitor-mentions-and-citations-across-ai",
      title: "How to track competitor mentions and citations across AI",
      blocks: [
        { p: "Once you know who you’re up against, follow the same measures over time:" },
        { list: ["Share of voice by platform: you might lead on Google and trail on ChatGPT.", "Question-level wins and losses: which questions each competitor owns.", "Sources by competitor: the sites that keep naming them.", "New entrants: businesses that start appearing in answers for the first time."] },
        { p: "Monthly is a good rhythm. Use the same questions each time so changes reflect the market, not your measurement." },
      ],
    },
    {
      id: "how-ai-is-changing-competitive-research",
      title: "How AI is changing competitive research",
      blocks: [
        { p: "Competitor research used to mean checking who ranks above you on Google and who outbids you on ads. AI search adds a layer most businesses can’t see." },
        { list: ["Competition happens inside the answer: you can be outcompeted without a single ranking changing.", "Reputation is a ranking factor you can read: AI repeats what reviews, articles and forums say, so you can see exactly what’s working for a rival.", "Smaller businesses can win: a focused local company with great reviews and clear pages can be named over a national brand.", "Shifts are faster: AI answers can change in weeks, so a rival’s push shows up quickly, and so does yours."] },
      ],
    },
    {
      id: "traditional-vs-ai-competitor-analysis",
      title: "Traditional competitor analysis vs. AI competitor analysis",
      blocks: [
        { table: { head: ["", "Traditional competitor analysis", "AI competitor analysis"], rows: [["Main question", "Who outranks me on Google?", "Who does AI recommend instead of me?"], ["Data", "Keyword rankings, backlinks, ad spend", "AI answers, mentions, citations, sources"], ["Unit", "Keywords", "Customer questions"], ["Visibility of losses", "Fairly visible in rank trackers", "Invisible unless you ask the AI"], ["What you learn", "Where they rank", "Why AI trusts them"]] } },
        { p: "You need both. Classic SEO data still shows who Google ranks; AI competitor analysis shows who customers are actually being told to choose." },
      ],
    },
    {
      id: "how-to-outrank-competitors-in-ai-answers",
      title: "Best practices to outrank competitors in AI answers",
      blocks: [
        { list: ["Start with the questions you lose. Your report lists them; pick the ones closest to a sale.", "Study the winner’s evidence. Open the sources AI cited for them and note what makes them convincing.", "Out-answer them on your own site. A clearer, more specific page for each of those questions.", "Close the listing gap. Get onto the review sites and directories that name them but not you.", "Out-earn them on reviews. Ask every happy customer, reply to every review, and never fake one.", "Keep facts consistent. AI hesitates over businesses with conflicting details.", "Re-check monthly. Watch your share of voice against theirs, platform by platform."], ordered: true },
      ],
    },
    {
      id: "how-to-win-competitor-citation-sources",
      title: "How to win the sources your competitors are cited from",
      blocks: [
        { p: "The fastest gains often come from the websites already sending AI towards your competitors." },
        { steps: [["List their sources", "Your report shows every site cited alongside each competitor."], ["Sort by type", "Directories and review platforms, local media, industry lists, community threads."], ["Claim the easy ones", "Create or complete your listings on directories and review platforms where you’re missing."], ["Pitch the editorial ones", "Offer local outlets and list-makers something real: a local story, data, expertise."], ["Join the conversation honestly", "Where forums discuss your category, be helpful and transparent, never astroturf."]] },
      ],
    },
    {
      id: "ai-competitor-analysis-features",
      title: "Core features of the AI competitor analysis tool",
      blocks: features("AI search", [
        ["Automatic competitor discovery", "We find the businesses AI actually names; no list needed."],
        ["Six platforms side by side", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude in one view."],
      ]),
    },
    {
      id: "track-competitors-across-chatgpt-perplexity-gemini-google",
      title: "Tracking competitors across ChatGPT, Perplexity, Gemini and Google",
      blocks: [
        { p: "Each platform has its own favourites. Looking at them together shows patterns a single platform hides." },
        { list: [`A rival strong on Perplexity and weak elsewhere is probably winning on one or two cited pages. Check the ${LINKS.perplexity}.`, `A rival strong on Gemini and AI Overviews is probably winning on Google presence: profile, reviews, indexed pages. See the ${LINKS.gemini} and ${LINKS.aio}.`, `A rival strong on ChatGPT is usually winning on broad reputation across many sites. See the ${LINKS.chatgpt}.`, "A rival strong everywhere has done the fundamentals. That’s your blueprint."] },
      ],
    },
    {
      id: "how-visibloom-helps-beat-competitors-in-ai",
      title: "How Visibloom helps you beat competitors in AI search",
      blocks: visibloomHelps("AI search", "We track your share of voice against the competitors AI actually names, and work on the pages, reviews and listings that close the gap."),
    },
  ],
  faqId: "ai-competitor-analysis-faq",
  faq: [
    ["How do I find out which competitors ChatGPT recommends?", "Enter your website in the form above. We ask ChatGPT, and five other AI platforms, the questions your customers ask, and list every business named, how often, and on which questions."],
    ["Is the AI competitor analysis free?", "Yes. No credit card and no signup. The report is emailed to you, and you can run up to 3 free checks a day."],
    ["Do I need to tell you who my competitors are?", "No. We find the businesses AI actually recommends in your market, which often include ones you hadn’t considered."],
    ["What is AI share of voice?", "It’s the share of all business mentions in AI answers, for your market’s questions, that go to one business. If AI names businesses 100 times and you 15 of them, your share of voice is 15%."],
    ["Why does AI recommend my competitor and not me?", "Usually because AI finds clearer, more consistent or better-supported information about them: specific service pages, more reviews, or mentions on the sites it trusts. Your report shows the sources behind each competitor."],
    ["Which AI platforms does the competitor analysis cover?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude."],
    ["How is this different from SEO competitor analysis?", "SEO tools compare rankings and backlinks. AI competitor analysis compares who AI names and cites in its answers, which rank trackers don’t show."],
    ["How often should I check my AI competitors?", "Monthly is a good rhythm, and after any big change on your side or theirs. Use the same questions each time."],
    ["Can a small local business beat a big brand in AI answers?", "Yes, often. For local questions, AI favours businesses with clear local pages, strong reviews and consistent listings, which a focused small business can do well."],
    ["Can I see the sources AI uses for my competitors?", "Yes. The report lists the websites cited alongside each competitor, so you can see where their reputation comes from."],
    ["Does Visibloom guarantee I’ll outrank competitors in AI?", "No one can. AI decides what to recommend and answers change. We measure carefully and help you improve the odds."],
    ["What should I do first after the analysis?", `Pick the questions closest to a sale where a competitor is named and you aren’t, and work through the fixes the report ranks. You can also get a full ${LINKS.audit}.`],
  ],
  final: { title: "Find out who AI recommends instead of you", lead: "See every competitor AI names in your market, your share of voice against them, and how to close the gap. Start with your free AI competitor analysis." },
};
