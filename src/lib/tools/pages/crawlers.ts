import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const crawlers: ToolPage = {
  slug: "ai-crawler-checker",
  kind: "utility",
  badge: "bot",
  name: "AI crawlers",
  label: "AI Crawler Checker",
  h1: ["AI Crawler", "Checker"],
  source: "ai-crawler-checker",
  title: "AI Crawler Checker: Can GPTBot & ClaudeBot Read Your Site?",
  description:
    "Free AI crawler checker. Test 15 AI bots, including OAI-SearchBot, GPTBot, PerplexityBot and ClaudeBot, against your robots.txt and your firewall. Fixes included.",
  keywords: ["AI crawler checker", "check if GPTBot can crawl my site", "robots.txt AI bots", "is my site blocking ChatGPT", "PerplexityBot blocked", "ClaudeBot robots.txt", "OAI-SearchBot", "Google-Extended", "AI bot access test", "Cloudflare block AI bots", "LLM crawler test", "AI crawler robots.txt checker"],
  lead: "Find out in seconds whether ChatGPT, Perplexity, Claude, Google and 11 other AI bots can actually read your website, or whether robots.txt or your firewall is quietly shutting them out.",
  takeaways: [
      "AI platforms use named crawlers; if robots.txt or your firewall blocks them, AI can’t cite your pages.",
      "Search bots (like OAI-SearchBot) and training bots (like GPTBot) are separate: you can allow one and block the other.",
      "Many sites allow AI bots in robots.txt but block them at the CDN, often through Cloudflare’s AI bot settings.",
      "Google AI Overviews use the normal Googlebot; blocking Google-Extended doesn’t remove you from them."
  ],
  heroChecks: ["15 AI bots checked against your robots.txt", "A live request as each bot, to catch firewall and CDN blocks", "Copy-paste rules to fix anything that’s blocked"],
  formTitle: "Check your AI crawler access",
  formLead: "Enter your website. Results in about 10 seconds.",
  sections: [
    {
      id: "what-is-an-ai-crawler-checker",
      title: "What is an AI crawler checker?",
      blocks: [
        { p: "An AI crawler checker tests whether the bots that AI companies use to read the web can get into your website. Each AI platform sends its own crawler, identified by a name in its user agent: OpenAI’s OAI-SearchBot and GPTBot, PerplexityBot, Anthropic’s ClaudeBot, and others." },
        { p: "If those bots can’t read your pages, AI assistants can’t quote them, cite them or recommend you from them. Visibloom’s checker looks at both places a bot can be stopped: the rules in your robots.txt file, and the actual response your server gives when the bot knocks." },
        { note: "Most site owners never chose to block AI. It happens through a security plugin, a CDN setting or a robots.txt copied from somewhere else. That’s why it’s worth checking." },
      ],
    },
    {
      id: "why-ai-crawler-access-matters",
      title: "Why AI crawler access matters for your visibility",
      blocks: [
        { p: "AI search answers are built from pages the platform could read. When ChatGPT searches the web or Perplexity cites a source, they rely on their crawlers having fetched your site, either ahead of time or the moment a user asks." },
        { list: ["Blocked search bots mean you can’t be cited. If OAI-SearchBot or PerplexityBot are refused, your pages can’t be a source in those answers.", "Blocked user bots break live lookups. When someone pastes your link into ChatGPT or Claude, the assistant’s user bot needs to load the page.", "Competitors fill the gap. AI will still answer the question; it just uses sources it can read, often your competitors’ pages or a directory."] },
        { p: `Crawler access is only the first step. Once bots can read your site, check whether AI actually names you with the ${LINKS.geo}.` },
      ],
    },
    {
      id: "list-of-ai-crawlers-and-user-agents",
      title: "The AI crawlers we check, and what each one does",
      blocks: [
        { p: "AI companies run different bots for different jobs. Some fetch pages for search answers, some load a page when a user asks, and some collect pages to train future models. The checker labels each one so you can decide what to allow." },
        {
          table: {
            head: ["Bot", "Company", "Used for"],
            rows: [
              ["OAI-SearchBot", "OpenAI", "ChatGPT search results and citations"],
              ["ChatGPT-User", "OpenAI", "Loading pages when a ChatGPT user asks"],
              ["GPTBot", "OpenAI", "Training OpenAI models"],
              ["PerplexityBot", "Perplexity", "Perplexity search index and citations"],
              ["Perplexity-User", "Perplexity", "Loading pages for a user’s question"],
              ["Claude-SearchBot", "Anthropic", "Claude search results"],
              ["Claude-User", "Anthropic", "Loading pages when a Claude user asks"],
              ["ClaudeBot", "Anthropic", "Training Anthropic models"],
              ["Googlebot", "Google", "Google Search, AI Overviews and AI Mode"],
              ["Google-Extended", "Google", "A robots.txt token for Gemini training and grounding (no separate bot visits)"],
              ["Bingbot", "Microsoft", "Bing Search and Copilot answers"],
              ["Applebot-Extended", "Apple", "A robots.txt token for Apple Intelligence training"],
              ["meta-externalagent", "Meta", "Training Meta AI models"],
              ["Bytespider", "ByteDance", "Training ByteDance models"],
              ["CCBot", "Common Crawl", "An open web archive many AI models train on"],
            ],
          },
        },
        { note: "Google AI Overviews and AI Mode use the normal Googlebot. Blocking Google-Extended doesn’t remove you from Google Search or AI Overviews." },
      ],
    },
    {
      id: "how-the-ai-crawler-checker-works",
      title: "How does the AI crawler checker work?",
      blocks: [
        {
          steps: [
            ["Find your real homepage", "We follow your redirects the way a crawler would, from http to https and from the bare domain to www."],
            ["Read your robots.txt", "We download it and evaluate the rules for each of the 15 bots, including wildcard rules and Allow overrides."],
            ["Knock as each bot", "We request your homepage with each bot’s published user agent, and once as a normal browser for comparison."],
            ["Compare the answers", "If the browser gets in and a bot gets an error such as 403 or 429, something on your server or CDN is blocking that bot."],
            ["Give you the fix", "Anything blocked comes with copy-paste robots.txt rules and the setting to check in your firewall or CDN."],
          ],
        },
        { p: "Our requests come from Visibloom’s servers, not the AI companies’ own IP ranges. Some firewalls verify bots by IP address, so a real bot could be treated differently. A block in our test is a strong signal; an allow is very likely, not certain." },
      ],
    },
    {
      id: "robots-txt-vs-firewall-blocking",
      title: "robots.txt rules vs. firewall and CDN blocks",
      blocks: [
        { p: "There are two different ways a site keeps bots out, and they need different fixes." },
        {
          table: {
            head: ["", "robots.txt", "Firewall / CDN"],
            rows: [
              ["What it is", "A public text file of rules bots are asked to follow", "Software that refuses the request outright"],
              ["Who sets it", "Your site or CMS, sometimes an SEO plugin", "Your host, Cloudflare or a security plugin"],
              ["What the bot sees", "A rule saying “don’t crawl”", "An error such as 403 Forbidden or 429 Too Many Requests"],
              ["How to fix it", "Edit the file", "Change the bot setting in the firewall or CDN"],
            ],
          },
        },
        { p: "Many sites are open in robots.txt but blocked at the CDN. A robots.txt checker alone would miss that, which is why we test both." },
      ],
    },
    {
      id: "how-to-check-if-gptbot-can-crawl-your-site",
      title: "How to check if GPTBot or OAI-SearchBot can crawl your site",
      blocks: [
        { p: "Enter your domain in the checker above and look at the OpenAI rows. To check by hand:" },
        { list: ["Open yourdomain.com/robots.txt in a browser.", "Look for a User-agent line naming GPTBot, OAI-SearchBot or ChatGPT-User, or a User-agent: * group.", "A Disallow: / under that group blocks the bot from the whole site.", "Then check your CDN or firewall dashboard for an “AI bots” or “bot fight” setting."], ordered: true },
        { p: "Remember they are separate: you can block GPTBot from training while still letting OAI-SearchBot fetch pages for ChatGPT search." },
      ],
    },
    {
      id: "should-you-block-ai-training-bots",
      title: "Should you block AI training crawlers?",
      blocks: [
        { p: "This is a business decision, and reasonable people choose differently. Here is how we think about it for a local or service business:" },
        { cards: [["Search and user bots: allow", "These decide whether you can be cited and recommended today. Blocking them mostly hurts you."], ["Training bots: your choice", "They feed future models. Allowing them can help models know your business; blocking them keeps your content out of training sets."], ["Publishers often block training", "If your content is the product, such as news or courses, blocking training bots may make sense."], ["Local businesses usually allow", "Your goal is to be known and recommended, so broad access tends to help more than it costs."]] },
        { note: "The checker marks blocked training bots as a warning, not an error, because it can be a deliberate choice." },
      ],
    },
    {
      id: "fix-cloudflare-blocking-ai-bots",
      title: "How to fix Cloudflare or a firewall blocking AI bots",
      blocks: [
        { p: "If the checker shows “Refused by server”, the block is happening before robots.txt matters." },
        { steps: [["Cloudflare", "In the dashboard, open Security → Bots. Check “Block AI bots” and AI Labyrinth, and any WAF custom rule that matches bot user agents."], ["WordPress security plugins", "Wordfence, Sucuri and similar tools can rate-limit or block unknown bots. Look for bot or crawler blocking settings."], ["Hosting firewalls", "Some hosts block bots by default. Ask support to allow the AI search bots you want."], ["Check again", "Run the checker after each change to confirm the bot now gets a normal response."]] },
      ],
    },
    {
      id: "recommended-robots-txt-for-ai-search",
      title: "A recommended robots.txt for AI search",
      blocks: [
        { p: "For most businesses that want to be recommended by AI, a simple starting point is to explicitly allow the search and user bots:" },
        { list: ["User-agent: OAI-SearchBot / Allow: /", "User-agent: ChatGPT-User / Allow: /", "User-agent: PerplexityBot / Allow: /", "User-agent: Claude-SearchBot / Allow: /", "User-agent: Googlebot / Allow: /", "User-agent: Bingbot / Allow: /"] },
        { p: `Then decide on training bots separately. Our ${LINKS.robots} builds the complete file for you, with each bot switched on or off.` },
      ],
    },
    {
      id: "ai-crawlers-and-javascript",
      title: "AI crawlers and JavaScript-heavy websites",
      blocks: [
        { p: "Getting in is half the battle. Many AI crawlers don’t run JavaScript, so if your text only appears after scripts load, the bot sees an almost empty page even when it’s allowed in." },
        { p: `Our ${LINKS.readiness} checks for this, along with titles, structured data and other things AI relies on. Server-side rendering or static pages solve it for most sites.` },
      ],
    },
    {
      id: "llms-txt-and-ai-crawlers",
      title: "llms.txt and AI crawlers",
      blocks: [
        { p: "llms.txt is a newer, optional file that gives AI tools a plain-text map of your site: who you are and which pages matter. It doesn’t replace robots.txt and doesn’t grant or deny access." },
        { p: `It’s cheap to add and can help tools that read it. Create one in a minute with our ${LINKS.llms}.` },
      ],
    },
    {
      id: "how-often-to-check-ai-crawler-access",
      title: "How often should you check AI crawler access?",
      blocks: [
        { list: ["After any website migration, redesign or hosting change.", "After installing or updating a security, caching or SEO plugin.", "After changing CDN or firewall settings.", "Every few months anyway: CDNs add new AI bot controls and new bots appear."] },
        { p: "It takes ten seconds, so it’s worth bookmarking this page." },
      ],
    },
    {
      id: "how-visibloom-helps-ai-crawlers",
      title: "How Visibloom helps after crawler access is fixed",
      blocks: [
        { p: "Open doors don’t guarantee recommendations. Visibloom measures whether AI actually names and cites you, then helps you earn it." },
        { cards: [["Track your AI visibility", "Weekly checks across ChatGPT, Gemini, Perplexity, Claude and Google’s AI."], ["Know what to fix", "A ranked fix list covering crawler access, content, reviews and listings."], ["Pages written for you", "Drafts aimed at the questions where you’re missing. Nothing goes live without your approval."], ["Competitor watch", "See who AI recommends instead of you, and the sources behind them."]] },
        { p: `Want the details on a single bot? The ${LINKS.bots} has a page for each one, with what it does and the exact robots.txt lines.` },
        { cta: "Check my crawler access" },
      ],
    },
  ],
  faqId: "ai-crawler-checker-faq",
  faq: [
    ["Is the AI crawler checker free?", "Yes. No signup and no card. Run it as often as you need, within a fair hourly limit."],
    ["How do I know if my website is blocking ChatGPT?", "Enter your domain above. Look at OAI-SearchBot and ChatGPT-User: if either shows “Blocked” or “Refused by server”, ChatGPT can’t use your pages in its search answers."],
    ["What’s the difference between GPTBot and OAI-SearchBot?", "GPTBot collects pages to train OpenAI’s models. OAI-SearchBot fetches pages for ChatGPT’s search answers. You can block one and allow the other."],
    ["Does blocking Google-Extended remove me from AI Overviews?", "No. AI Overviews and AI Mode use the regular Googlebot. Google-Extended only controls use of your content for Gemini training and some grounding."],
    ["Why does my robots.txt allow a bot but the checker says it’s refused?", "Your server, CDN or a security plugin is blocking that user agent before robots.txt is even read. Cloudflare’s AI bot settings are the most common cause."],
    ["Is the firewall test 100% accurate?", "It’s a strong signal, not proof. Our requests use each bot’s user agent but come from our servers, and some firewalls also check the bot’s IP address."],
    ["Should I block AI training bots?", "It’s your choice. Blocking training bots doesn’t remove you from AI search answers. Local and service businesses usually allow them; publishers often don’t."],
    ["How long until changes to robots.txt take effect?", "Most bots re-read robots.txt within a day. Firewall and CDN changes take effect immediately."],
    ["Do AI crawlers respect robots.txt?", "The major AI companies say their named crawlers follow robots.txt. Bots that ignore it have to be stopped at the firewall."],
    ["What should I do after AI bots can read my site?", `Check whether AI actually recommends you with the ${LINKS.geo}, then get a ${LINKS.audit} for the full fix list.`],
  ],
  final: { title: "Make sure AI can read your website", lead: "Test 15 AI bots against your robots.txt and your server in about ten seconds, and get the fix for anything that’s blocked." },
};
