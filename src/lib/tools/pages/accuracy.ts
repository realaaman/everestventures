import { LINKS } from "../shared";
import type { ToolPage } from "../types";

// What ChatGPT says about a business: accuracy (hallucinations) and sentiment.

export const aiAccuracy: ToolPage = {
  slug: "ai-hallucination-checker",
  engine: "chatgpt",
  name: "ChatGPT",
  label: "AI Hallucination Checker",
  h1: ["What Does ChatGPT Get", "Wrong About You?"],
  source: "ai-accuracy",
  title: "AI Hallucination Checker: Is ChatGPT Right About You?",
  description:
    "Free AI hallucination checker for businesses. See what ChatGPT says about you and check every claim, from hours and services to prices, against your own website.",
  keywords: ["AI hallucination checker", "ChatGPT wrong information about my business", "ChatGPT says wrong things about my business", "fix ChatGPT information", "AI brand accuracy", "correct ChatGPT about my company", "AI misinformation business", "what does ChatGPT say about my business", "LLM hallucination brand", "AI fact check business"],
  lead: "Ask ChatGPT what it knows about your business, then check every claim it makes (services, location, hours, prices, history) against your own website and facts.",
  takeaways: [
    "AI assistants sometimes state wrong details about businesses with confidence: old hours, services you don’t offer, the wrong area.",
    "You can’t edit ChatGPT directly. You fix wrong answers by making the right facts clear and consistent where AI looks.",
    "Start with your website, Google Business Profile and the directories AI cites, then check again.",
    "“Can’t verify” isn’t “wrong”: it means your own site doesn’t say, which is a gap worth filling.",
  ],
  heroChecks: ["What ChatGPT says about your business, with sources", "Every claim checked against your website and facts", "A short list of what to fix where"],
  formTitle: "Check what ChatGPT says about you",
  formLead: "A real ChatGPT question with web search, then a claim-by-claim check. About 40 seconds.",
  sections: [
    {
      id: "what-is-an-ai-hallucination",
      title: "What is an AI hallucination?",
      blocks: [
        { p: "An AI hallucination is when an AI assistant states something false as if it were true. For a business, that might be opening hours from three years ago, a service you stopped offering, a wrong price, or details mixed up with a similarly named business." },
      ],
    },
    {
      id: "why-chatgpt-gets-businesses-wrong",
      title: "Why ChatGPT gets business details wrong",
      blocks: [
        { list: ["Old information in its training data.", "Conflicting details across your website, Google listing and directories.", "Pages AI can’t read, so it relies on other sites.", "A similarly named business it confuses you with.", "Gaps: when facts aren’t published anywhere, AI may fill them with plausible guesses."] },
      ],
    },
    {
      id: "how-the-hallucination-checker-works",
      title: "How does the hallucination checker work?",
      blocks: [
        { steps: [["Ask ChatGPT", "We ask ChatGPT, with web search, what it knows about your business: services, location, hours, prices and reviews."], ["Read your website", "We read up to five pages of your site, plus any facts you add."], ["Check every claim", "Claude, Anthropic’s AI model, lists each factual claim and marks it as matching, conflicting or unverifiable, with evidence."], ["Tell you what to fix", "A short list of specific actions, based only on what we found."]] },
        { note: "We only mark a claim as conflicting when your site or facts clearly say something different. Everything else is “can’t verify”, never guessed." },
      ],
    },
    {
      id: "how-to-fix-wrong-ai-information",
      title: "How to fix wrong information in ChatGPT",
      blocks: [
        { steps: [["Fix your website", "Put the correct facts in plain text on clear pages: services, areas, hours, prices or price ranges, history."], ["Add structured data", `Mark up your business details with the ${LINKS.schema}.`], ["Fix your Google listing", `Check it with the ${LINKS.gbpAudit}.`], ["Make details consistent", `Compare your site and listing with the ${LINKS.nap}, then fix directories.`], ["Let AI bots in", `Make sure AI search crawlers can read your site with the ${LINKS.crawlers}.`], ["Check again", "AI answers update as sources change; re-check in a few weeks."]] },
      ],
    },
    {
      id: "can-you-contact-openai",
      title: "Can I ask OpenAI to correct ChatGPT?",
      blocks: [
        { p: "You can report a bad answer with the feedback buttons in ChatGPT, but there’s no form to edit what it says about a business. The lasting fix is making correct information easy to find and consistent across the web." },
      ],
    },
    {
      id: "hallucinations-and-ai-search",
      title: "Why accuracy matters for AI recommendations",
      blocks: [
        { p: `If AI gets your basics wrong, it can send customers away (“they don’t do emergencies”) or recommend you for things you don’t do. Accurate facts also make AI more confident recommending you. Track it with the ${LINKS.geo}.` },
        { cta: "Check what ChatGPT says" },
      ],
    },
    {
      id: "how-visibloom-helps-accuracy",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Weekly AI checks", "What ChatGPT, Gemini, Perplexity, Claude and Google’s AI say about you."], ["Ranked fix list", "Website, listing, content and review fixes by impact."], ["Review-built website", "A clear, structured site with your correct facts."], ["Pages written for you", "Service and FAQ pages that state the facts AI gets wrong."]] },
      ],
    },
  ],
  faqId: "ai-hallucination-checker-faq",
  faq: [
    ["Is the AI hallucination checker free?", "Yes, with no signup and a small hourly limit, because each check runs real AI questions."],
    ["Which AI does it check?", "ChatGPT, using OpenAI’s model with web search. The fact check is done by Claude, Anthropic’s model."],
    ["How do you know if ChatGPT is wrong?", "We compare each claim with your website and the facts you give. We only mark a conflict when they clearly say something different."],
    ["What does “can’t verify” mean?", "Your website and facts don’t mention it either way. It may be right, but it’s worth publishing the correct fact."],
    ["Can I make ChatGPT change its answer?", "Not directly. Make the correct facts clear on your site and consistent everywhere, and answers tend to follow."],
    ["Will the answer be the same every time?", "No. AI answers vary between runs. Treat each check as a snapshot."],
    ["Do you store what ChatGPT says?", "We use it to show you the result and don’t publish it."],
    ["Does it check Gemini or Perplexity too?", `Not this tool. See your visibility on each platform with the ${LINKS.geo}.`],
  ],
  final: { title: "Make sure AI gets you right", lead: "See what ChatGPT says about your business and what it gets wrong. Free, in about 40 seconds." },
};

export const aiSentiment: ToolPage = {
  slug: "ai-brand-sentiment-checker",
  engine: "chatgpt",
  name: "ChatGPT",
  label: "AI Brand Sentiment Checker",
  h1: ["How Does ChatGPT", "Describe Your Business?"],
  source: "ai-sentiment",
  title: "AI Brand Sentiment Checker: How ChatGPT Sees You",
  description:
    "Free AI brand sentiment checker. See whether ChatGPT describes your business positively, the exact words it uses, and the facts it gets right or wrong.",
  keywords: ["AI brand sentiment", "AI sentiment analysis brand", "how does ChatGPT describe my business", "ChatGPT brand perception", "brand reputation in AI", "LLM brand sentiment", "AI brand monitoring", "what does AI say about my brand", "ChatGPT reputation", "AI search reputation management"],
  lead: "See how ChatGPT talks about your business: positive, mixed or negative, the words it uses to describe you, and whether its facts are right.",
  takeaways: [
    "AI answers don’t just name businesses: they describe them, as “affordable”, “pricey”, “great with kids” or “slow to respond”.",
    "Those descriptions usually echo what reviews and other websites say about you.",
    "Changing them means fixing the underlying issue and earning newer reviews and mentions that say otherwise.",
    "One answer is a snapshot; track tone over time across platforms for a reliable picture.",
  ],
  heroChecks: ["Overall tone: positive, mixed, neutral or negative", "The exact words ChatGPT uses about you", "Plus a fact check against your website"],
  formTitle: "See how ChatGPT describes you",
  formLead: "A real ChatGPT question with web search, then an analysis. About 40 seconds.",
  sections: [
    {
      id: "what-is-ai-brand-sentiment",
      title: "What is AI brand sentiment?",
      blocks: [
        { p: "AI brand sentiment is how an AI assistant feels about your business, as it comes across in its answers: whether it describes you positively, neutrally or negatively, and with which words. It’s your reputation as AI retells it to potential customers." },
      ],
    },
    {
      id: "why-ai-sentiment-matters",
      title: "Why it matters",
      blocks: [
        { p: "A customer who asks ChatGPT about you often reads a short summary instead of your reviews. If that summary leads with “some customers mention long waits”, it shapes their decision before they ever see your website." },
      ],
    },
    {
      id: "how-the-sentiment-checker-works",
      title: "How does the sentiment checker work?",
      blocks: [
        { steps: [["Ask ChatGPT", "We ask ChatGPT, with web search, what it knows about your business and what customers say."], ["Read the tone", "Claude, Anthropic’s AI model, rates the overall tone and pulls out the words used to describe you."], ["Check the facts", "Each factual claim is checked against your website and facts."], ["Suggest actions", "Specific steps based on what we found."]] },
      ],
    },
    {
      id: "where-ai-gets-its-opinion",
      title: "Where AI gets its opinion of you",
      blocks: [
        { list: ["Reviews on Google, Yelp, Facebook and industry sites.", "Articles, local news and “best of” lists.", "Forums like Reddit.", "Your own website and how you describe yourself."] },
        { p: "The answer’s cited sources, shown in your results, point to which ones matter most." },
      ],
    },
    {
      id: "how-to-improve-ai-sentiment",
      title: "How to improve how AI describes you",
      blocks: [
        { steps: [["Fix the real issue", "If AI repeats a complaint, it’s probably in your reviews. Fix it first."], ["Reply to reviews", `Calm, specific replies show you listen. Try the ${LINKS.reviewReply}.`], ["Earn new reviews", `Ask every customer with the ${LINKS.reviewKit}.`], ["Say what you’re known for", `State your strengths clearly on your site, with evidence. Draft an About page with the ${LINKS.about}.`], ["Get mentioned", "Local press, partners and directories AI cites."]] },
        { cta: "See how ChatGPT describes me" },
      ],
    },
    {
      id: "how-visibloom-helps-sentiment",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Weekly AI checks", "How every major AI platform describes you, over time."], ["Competitor view", "How AI describes the businesses it recommends instead."], ["Review reply drafts", "Replies drafted for you to approve."], ["Ranked fix list", "What to fix first, by impact."]] },
      ],
    },
  ],
  faqId: "ai-sentiment-checker-faq",
  faq: [
    ["Is the AI brand sentiment checker free?", "Yes, with no signup and a small hourly limit."],
    ["Which AI does it check?", "ChatGPT, with web search. The analysis is done by Claude, Anthropic’s model."],
    ["How is sentiment measured?", "Claude reads ChatGPT’s answer and rates the overall tone, quoting the words used to describe you."],
    ["Why is my sentiment “not known”?", "ChatGPT didn’t give a clear description of your business, usually because it can’t find enough consistent information about you."],
    ["Can I change how ChatGPT describes me?", "Indirectly: fix the issues customers mention, earn new reviews and mentions, and describe your strengths clearly on your site."],
    ["Does one bad review change what AI says?", "Usually not on its own. AI tends to summarise patterns across many sources."],
    ["Is the result the same every time?", "No. AI answers vary between runs; track over time for a reliable picture."],
    ["What’s the difference from the hallucination checker?", "Same check, different focus: this page leads with tone and descriptions; the [AI hallucination checker](/ai-hallucination-checker) leads with the fact check."],
  ],
  final: { title: "Know what AI tells your customers", lead: "See the tone and words ChatGPT uses about your business. Free, in about 40 seconds." },
};
