import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const robots: ToolPage = {
  slug: "robots-txt-generator",
  kind: "utility",
  badge: "r.txt",
  name: "robots.txt",
  label: "robots.txt Generator for AI Bots",
  h1: ["robots.txt Generator", "for AI Bots"],
  source: "robots-generator",
  title: "robots.txt Generator for AI Bots: Allow or Block GPTBot",
  description:
    "Free robots.txt generator for AI bots. Allow or block 18 AI crawlers, from OAI-SearchBot and GPTBot to ClaudeBot and Google-Extended, and download a clean file.",
  keywords: ["robots.txt generator", "robots.txt AI bots", "block GPTBot", "allow OAI-SearchBot", "block AI crawlers robots.txt", "robots.txt for ChatGPT", "block ClaudeBot", "Google-Extended robots.txt", "AI robots.txt template", "disallow AI training", "robots.txt for AI search", "PerplexityBot robots.txt"],
  lead: "Decide which AI bots can read your website: let AI search in, keep training crawlers out, or anything in between. Download a clean robots.txt in a minute.",
  takeaways: [
      "AI bots come in three kinds: search bots, user bots and training bots, and each can be allowed or blocked separately.",
      "Blocking search bots like OAI-SearchBot or PerplexityBot can keep you out of AI answers; blocking training bots doesn’t.",
      "Never block Googlebot or Bingbot to stop AI training: that removes you from search entirely.",
      "robots.txt is a request; check that your firewall or CDN isn’t blocking the bots you allow."
  ],
  heroChecks: ["18 AI bots, each labelled search, user visit or training", "Presets: recommended, allow all, search only, block AI", "Safe by default: never blocks Google or Bing search by accident"],
  formTitle: "Build your robots.txt",
  formLead: "Pick a preset. Fine-tune each bot on the next step. Runs in your browser.",
  sections: [
    {
      id: "what-is-robots-txt",
      title: "What is robots.txt?",
      blocks: [
        { p: "robots.txt is a plain-text file at yourdomain.com/robots.txt that tells crawlers which parts of your site they may visit. Each group starts with User-agent: and the bot’s name, followed by Allow and Disallow rules." },
        { p: "Every major AI company publishes the names of its crawlers and says they follow robots.txt. That makes this one small file the main switch for how AI platforms can use your site." },
      ],
    },
    {
      id: "ai-bots-search-vs-training",
      title: "Search bots, user bots and training bots",
      blocks: [
        { p: "Not all AI bots do the same job, and that’s what makes a careful robots.txt worth it." },
        { cards: [["Search bots", "OAI-SearchBot, PerplexityBot, Claude-SearchBot, Googlebot, Bingbot. They fetch pages so AI search can cite and recommend them. Blocking these can keep you out of answers."], ["User bots", "ChatGPT-User, Claude-User, Perplexity-User. They load a page when a person asks the assistant about it, like a browser on the user’s behalf."], ["Training bots and tokens", "GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot and others. They collect content to train future models. Blocking them doesn’t remove you from today’s AI search."]] },
      ],
    },
    {
      id: "how-the-robots-txt-generator-works",
      title: "How does the robots.txt generator work?",
      blocks: [
        { steps: [["Choose a preset", "Recommended lets AI search and assistants in and keeps training bots out. Or allow all, search only, or block AI."], ["Fine-tune each bot", "Switch any of 18 bots on or off, each labelled by what it’s used for."], ["Keep private paths private", "Add paths like /wp-admin/ or /cart/ that no crawler should visit."], ["Add your sitemap", "So every crawler can find all your pages."], ["Download", "A tidy, commented file you can upload as-is."]] },
        { p: "Google, Bing and Apple’s regular search crawlers stay allowed in every preset, because blocking them would remove your site from search, not just from AI." },
      ],
    },
    {
      id: "recommended-robots-txt-for-local-businesses",
      title: "The recommended setup for most businesses",
      blocks: [
        { p: "If you want customers to find you through AI, the safest default is to let every search and user bot in. Training bots are a judgement call." },
        { list: ["Allow: OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, Googlebot, Bingbot, Applebot, DuckAssistBot.", "Your choice: GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, meta-externalagent, Bytespider, Amazonbot, CCBot.", "Always: a Sitemap line, and Disallow rules for admin, cart and account pages."] },
        { note: "Many local businesses allow training bots too, reasoning that being well known to future models helps. Publishers whose content is the product often block them." },
      ],
    },
    {
      id: "how-to-block-gptbot",
      title: "How to block GPTBot (and still appear in ChatGPT search)",
      blocks: [
        { p: "Add a group for GPTBot with Disallow: / and a separate group for OAI-SearchBot with Allow: /. OpenAI treats them independently: GPTBot is for training, OAI-SearchBot is for ChatGPT search results." },
        { p: "The generator does this for you with the Recommended preset." },
      ],
    },
    {
      id: "google-extended-and-ai-overviews",
      title: "Google-Extended, Gemini and AI Overviews",
      blocks: [
        { p: "Google-Extended is a robots.txt token, not a separate crawler. Disallowing it tells Google not to use your content for Gemini model training and some grounding. It does not remove you from Google Search, AI Overviews or AI Mode, which rely on Googlebot." },
        { p: `To be in AI Overviews, Googlebot must be allowed. Check your standing with the ${LINKS.aio}.` },
      ],
    },
    {
      id: "block-claudebot-perplexitybot",
      title: "Blocking ClaudeBot, PerplexityBot and other AI crawlers",
      blocks: [
        { p: "Anthropic runs ClaudeBot for training, Claude-SearchBot for search and Claude-User for user requests. Perplexity runs PerplexityBot for its search index and Perplexity-User for live fetches. Block or allow each one separately in the generator." },
      ],
    },
    {
      id: "robots-txt-syntax-explained",
      title: "robots.txt syntax, explained simply",
      blocks: [
        { table: { head: ["Line", "Meaning"], rows: [["User-agent: GPTBot", "The rules below apply to GPTBot"], ["User-agent: *", "Rules for any bot without its own group"], ["Disallow: /", "Don’t crawl anything"], ["Disallow: /cart/", "Don’t crawl anything under /cart/"], ["Allow: /", "Crawl everything (overrides broader disallows)"], ["Sitemap: https://…", "Where to find the list of pages"]] } },
        { p: "A bot follows only the most specific group that names it. That’s why the generator repeats your private paths inside the AI bot group." },
      ],
    },
    {
      id: "robots-txt-is-not-a-firewall",
      title: "robots.txt is a request, not a lock",
      blocks: [
        { p: `Well-behaved bots follow robots.txt; badly behaved ones don’t. And the reverse problem is common: your robots.txt allows a bot but your CDN or a security plugin blocks it anyway. Test both with the ${LINKS.crawlers}.` },
      ],
    },
    {
      id: "how-to-upload-robots-txt",
      title: "How to upload your robots.txt",
      blocks: [
        { cards: [["WordPress", "WordPress serves a virtual robots.txt. Upload a real file to the site root, or edit it in your SEO plugin’s file editor."], ["Shopify", "Edit robots.txt.liquid in your theme to add AI bot groups."], ["Wix and Squarespace", "Wix has a robots.txt editor in SEO settings; Squarespace manages the file itself with limited control."], ["Custom sites", "Put robots.txt in your public root folder and redeploy."]] },
        { p: "Then open yourdomain.com/robots.txt to confirm it shows your new rules." },
      ],
    },
    {
      id: "robots-txt-mistakes-ai",
      title: "Common robots.txt mistakes with AI bots",
      blocks: [
        { list: ["Copying a “block all AI” list that includes OAI-SearchBot and PerplexityBot, then wondering why AI never cites you.", "Blocking Googlebot to stop Gemini training, which removes you from Google Search.", "Typos in bot names: rules for “GPT-Bot” do nothing.", "A User-agent: * Disallow: / left over from a staging site.", "Forgetting the Sitemap line."] },
      ],
    },
    {
      id: "more-ai-files",
      title: "Other files that help AI",
      blocks: [
        { p: `Once the right bots can get in, help them understand what they find: an llms.txt from the ${LINKS.llms} and structured data from the ${LINKS.schema}. Then run the ${LINKS.readiness} for the full picture.` },
      ],
    },
    {
      id: "how-visibloom-helps-robots",
      title: "How Visibloom helps you get recommended by AI",
      blocks: [
        { p: "Letting AI in is step one. Visibloom tracks whether ChatGPT, Gemini, Perplexity, Claude and Google’s AI recommend you, and helps fix what doesn’t." },
        { cards: [["Weekly AI tracking", "Your visibility and competitors on every major AI platform."], ["Fix list", "Crawler access, content, structured data, reviews and listings."], ["Pages written for you", "Drafts for the questions you’re missing."], ["Review-built website", "A structured, AI-friendly site from your reviews."]] },
        { p: `Want the details on a single bot? The ${LINKS.bots} has a page for each one, with what it does and the exact robots.txt lines.` },
        { cta: "Build my robots.txt" },
      ],
    },
  ],
  faqId: "robots-txt-generator-faq",
  faq: [
    ["Is this robots.txt generator free?", "Yes. It runs in your browser, needs no signup and stores nothing."],
    ["Should I block AI bots?", "Most businesses that want customers from AI should allow AI search and user bots. Blocking training bots is a separate, optional choice."],
    ["Will blocking GPTBot remove me from ChatGPT?", "Not from ChatGPT search. That uses OAI-SearchBot. GPTBot only collects content for training."],
    ["Does blocking Google-Extended affect AI Overviews?", "No. AI Overviews use Googlebot. Google-Extended controls Gemini training and some grounding."],
    ["Can I block all AI but keep Google search?", "Yes. The “Block all AI” preset keeps Googlebot, Bingbot and Applebot allowed so you stay in normal search."],
    ["Do AI bots actually obey robots.txt?", "The major companies say their named bots do. Unknown or abusive scrapers need firewall rules."],
    ["Where does robots.txt go?", "At the root: yourdomain.com/robots.txt."],
    ["How quickly do bots notice changes?", "Most re-read robots.txt within about a day."],
    ["What are “user” bots?", "Bots like ChatGPT-User that load a page when someone asks an assistant about it, similar to a person clicking a link."],
    ["How do I check it worked?", `Run the ${LINKS.crawlers} after uploading. It tests robots.txt and your server’s real response.`],
  ],
  final: { title: "Take control of which AI reads your site", lead: "Let AI search in, keep training out, or choose bot by bot. Download a clean robots.txt in a minute." },
};
