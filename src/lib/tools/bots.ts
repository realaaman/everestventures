// The AI bot directory: one page per crawler at /ai-bots/[slug].
// Descriptions follow what each operator says publicly; where an operator
// documents little, the page says so instead of guessing. `info` links come
// from the operator's own documentation or the address in the bot's user agent.

export type Purpose = "search" | "user" | "training" | "token";

export type Bot = {
  slug: string;
  token: string;
  operator: string;
  purpose: Purpose;
  ua?: string;
  info?: string;
  /** What it does, in two or three sentences. */
  what: string;
  /** What happens if you block it. */
  block: string;
  /** Our recommendation for most businesses. */
  advice: "allow" | "your-call" | "keep";
  notes?: string[];
};

export const PURPOSE: Record<Purpose, { label: string; sub: string }> = {
  search: { label: "AI search crawler", sub: "Indexes pages so an AI or search product can find and cite them." },
  user: { label: "User-triggered fetcher", sub: "Visits a page when a person asks an AI assistant about it." },
  training: { label: "AI training crawler", sub: "Collects pages that may be used to train AI models." },
  token: { label: "robots.txt control token", sub: "Not a separate crawler: a name in robots.txt that controls how already-crawled content is used." },
};

export const BOTS: Bot[] = [
  {
    slug: "oai-searchbot",
    token: "OAI-SearchBot",
    operator: "OpenAI",
    purpose: "search",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
    info: "https://openai.com/searchbot",
    what: "OpenAI’s search crawler. It finds and indexes pages so they can appear, with links, in ChatGPT’s search answers. OpenAI describes it separately from GPTBot, its training crawler.",
    block: "OpenAI says sites that block OAI-SearchBot won’t be shown in ChatGPT search answers, though they may still appear as plain navigational links. For a business that wants to be recommended in ChatGPT, this is the most important OpenAI bot to allow.",
    advice: "allow",
  },
  {
    slug: "chatgpt-user",
    token: "ChatGPT-User",
    operator: "OpenAI",
    purpose: "user",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
    info: "https://openai.com/bot",
    what: "Visits a page when a ChatGPT user, or a custom GPT acting for them, asks ChatGPT to look at it. It isn’t used for automatic crawling of the web.",
    block: "ChatGPT may be unable to read your pages when a user asks about them directly, such as “what are this dentist’s opening hours?”. OpenAI has said robots.txt rules may not apply to user-initiated requests in the same way as to crawlers, so treat robots.txt as a signal here rather than a guarantee.",
    advice: "allow",
  },
  {
    slug: "gptbot",
    token: "GPTBot",
    operator: "OpenAI",
    purpose: "training",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot",
    info: "https://openai.com/gptbot",
    what: "OpenAI’s training crawler. It collects public web pages that may be used to train OpenAI’s generative AI models.",
    block: "Your future content is excluded from OpenAI’s model training. OpenAI treats this separately from search, so blocking GPTBot alone shouldn’t remove you from ChatGPT search answers, as long as OAI-SearchBot is allowed.",
    advice: "your-call",
  },
  {
    slug: "perplexitybot",
    token: "PerplexityBot",
    operator: "Perplexity",
    purpose: "search",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
    info: "https://perplexity.ai/perplexitybot",
    what: "Perplexity’s crawler for surfacing and linking websites in Perplexity’s search results. Perplexity says it isn’t used to crawl content for training AI foundation models.",
    block: "Perplexity is less likely to find, cite and link to your pages in its answers.",
    advice: "allow",
  },
  {
    slug: "perplexity-user",
    token: "Perplexity-User",
    operator: "Perplexity",
    purpose: "user",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
    info: "https://perplexity.ai/perplexity-user",
    what: "Fetches a page when a Perplexity user’s question needs it, for example to answer about a specific page or business.",
    block: "Perplexity says that because these fetches are requested by a user, this fetcher generally ignores robots.txt rules. Blocking it in robots.txt may therefore have little effect; a firewall block would stop it, but also stops Perplexity reading your pages for users.",
    advice: "allow",
  },
  {
    slug: "claude-searchbot",
    token: "Claude-SearchBot",
    operator: "Anthropic",
    purpose: "search",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +searchbot@anthropic.com)",
    info: "https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler",
    what: "Anthropic’s search crawler. Anthropic says it navigates the web to improve the relevance and accuracy of search responses in Claude.",
    block: "Anthropic says disabling it prevents your content being indexed for search, which may reduce your site’s visibility and accuracy in Claude’s search results.",
    advice: "allow",
  },
  {
    slug: "claude-user",
    token: "Claude-User",
    operator: "Anthropic",
    purpose: "user",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
    info: "https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler",
    what: "Visits websites when people ask Claude questions that need them. Anthropic says it lets site owners control access through these user-initiated requests.",
    block: "Anthropic says disabling it prevents Claude retrieving your content in response to a user’s question, which may reduce your visibility for user-directed web search.",
    advice: "allow",
  },
  {
    slug: "claudebot",
    token: "ClaudeBot",
    operator: "Anthropic",
    purpose: "training",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
    info: "https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler",
    what: "Anthropic’s training crawler. Anthropic says it collects web content that could potentially contribute to training its AI models.",
    block: "Anthropic says restricting ClaudeBot signals that your site’s future materials should be excluded from its model training datasets. It’s separate from Claude-SearchBot and Claude-User.",
    advice: "your-call",
    notes: ["Anthropic supports the non-standard Crawl-delay directive, e.g. “User-agent: ClaudeBot” then “Crawl-delay: 1”, to slow crawling instead of blocking it."],
  },
  {
    slug: "googlebot",
    token: "Googlebot",
    operator: "Google",
    purpose: "search",
    ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    info: "http://www.google.com/bot.html",
    what: "Google Search’s main crawler. Google’s AI Overviews and AI Mode draw on the same Search index, so Googlebot is how you get into both normal results and Google’s AI answers.",
    block: "Your pages drop out of Google Search, and with it Google’s AI Overviews and AI Mode. Never block Googlebot to stop AI training; use Google-Extended for that.",
    advice: "keep",
  },
  {
    slug: "google-extended",
    token: "Google-Extended",
    operator: "Google",
    purpose: "token",
    what: "Not a separate crawler: a robots.txt token Google reads to decide whether content it crawls can be used to train future Gemini models and for grounding in some Gemini products. Crawling itself is done by Google’s normal crawlers.",
    block: "Google says Google-Extended doesn’t affect a site’s inclusion or ranking in Google Search. Blocking it limits use of your content for Gemini training and some grounding, but it doesn’t keep you out of AI Overviews, which are part of Search.",
    advice: "your-call",
  },
  {
    slug: "bingbot",
    token: "Bingbot",
    operator: "Microsoft",
    purpose: "search",
    ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36",
    info: "http://www.bing.com/bingbot.htm",
    what: "Bing’s search crawler. Bing’s index powers Bing results and the web answers in Microsoft Copilot, and other search products use Bing data too.",
    block: "Your pages drop out of Bing, and Copilot and other products that rely on Bing’s index lose them too.",
    advice: "keep",
  },
  {
    slug: "applebot",
    token: "Applebot",
    operator: "Apple",
    purpose: "search",
    what: "Apple’s web crawler, used for search features across Apple products such as Siri and Spotlight suggestions.",
    block: "Your pages are less likely to appear in Apple’s search features. To opt out of Apple’s AI training only, block Applebot-Extended instead.",
    advice: "keep",
  },
  {
    slug: "applebot-extended",
    token: "Applebot-Extended",
    operator: "Apple",
    purpose: "token",
    what: "Not a separate crawler: a robots.txt token Apple reads to decide whether content Applebot collects can be used to train Apple’s foundation models.",
    block: "Your content is excluded from Apple’s model training, while Applebot can still include it in Apple’s search features.",
    advice: "your-call",
  },
  {
    slug: "duckassistbot",
    token: "DuckAssistBot",
    operator: "DuckDuckGo",
    purpose: "user",
    what: "DuckDuckGo’s crawler for DuckAssist, its AI-generated answers. It fetches pages in real time to help answer searches.",
    block: "DuckAssist is less likely to use or cite your pages in its answers.",
    advice: "allow",
  },
  {
    slug: "meta-externalagent",
    token: "meta-externalagent",
    operator: "Meta",
    purpose: "training",
    ua: "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
    info: "https://developers.facebook.com/docs/sharing/webmasters/crawler",
    what: "Meta’s crawler for use cases such as training AI models and improving its products by indexing content directly.",
    block: "Your content is excluded from this crawler’s collection. Meta’s separate link-preview crawler, used when someone shares your link, isn’t affected.",
    advice: "your-call",
  },
  {
    slug: "bytespider",
    token: "Bytespider",
    operator: "ByteDance",
    purpose: "training",
    ua: "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)",
    what: "ByteDance’s crawler. ByteDance publishes little documentation about it; it is widely reported to collect data for ByteDance’s AI models.",
    block: "Your content should be excluded from its collection, if it honours your robots.txt. If it keeps visiting, a firewall rule is the reliable way to stop it.",
    advice: "your-call",
  },
  {
    slug: "amazonbot",
    token: "Amazonbot",
    operator: "Amazon",
    purpose: "training",
    what: "Amazon’s web crawler. Amazon says it’s used to improve its products and services, such as helping Alexa answer questions, and that the data may be used to train Amazon’s AI models.",
    block: "Amazon services like Alexa are less able to use your content in answers, and it’s excluded from this crawler’s collection.",
    advice: "your-call",
  },
  {
    slug: "ccbot",
    token: "CCBot",
    operator: "Common Crawl",
    purpose: "training",
    ua: "CCBot/2.0 (https://commoncrawl.org/faq/)",
    info: "https://commoncrawl.org/faq/",
    what: "The crawler of Common Crawl, a non-profit that publishes a free, open archive of the web. The archive is used by researchers and has been widely used in AI training datasets.",
    block: "Your future pages are left out of Common Crawl’s open archive, and so out of datasets built from it later.",
    advice: "your-call",
  },
];

export const botBySlug = (slug: string) => BOTS.find((b) => b.slug === slug);

export const ADVICE = {
  allow: { label: "Allow", tone: "good", text: "Allow it if you want to be found and recommended in this AI product." },
  keep: { label: "Always allow", tone: "good", text: "Keep it allowed: blocking it removes you from search itself." },
  "your-call": { label: "Your call", tone: "neutral", text: "Blocking it doesn’t remove you from AI search answers. Allow or block it depending on how you feel about AI training." },
} as const;

export function robotsSnippet(token: string, allow: boolean) {
  return `User-agent: ${token}\n${allow ? "Allow: /" : "Disallow: /"}\n`;
}
