import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const llms: ToolPage = {
  slug: "llms-txt-generator",
  kind: "utility",
  badge: "txt",
  name: "llms.txt",
  label: "llms.txt Generator",
  h1: ["llms.txt", "Generator"],
  source: "llms-txt-generator",
  title: "llms.txt Generator: Create Your llms.txt File Free",
  description:
    "Free llms.txt generator. We read your website and build a ready-to-upload llms.txt in the standard format: summary, key facts and your key pages. Edit and download.",
  keywords: ["llms.txt generator", "llms.txt", "create llms.txt", "llms.txt file", "llms.txt example", "llms.txt format", "what is llms.txt", "llms.txt for WordPress", "AI sitemap", "llms-txt generator free", "llms.txt template", "GEO llms.txt"],
  lead: "Turn your website into a clean llms.txt file in under a minute. We read your pages, write the summary and group the links; you edit and upload.",
  takeaways: [
      "llms.txt is an optional Markdown file at your site’s root that summarises your business and links your most important pages for AI tools.",
      "It doesn’t control crawler access and isn’t a confirmed ranking factor for ChatGPT or Google, so treat it as a cheap extra.",
      "A good llms.txt has a one-sentence summary, accurate key facts and twenty to forty well-described links.",
      "It must open at yourdomain.com/llms.txt as plain text, not in a subfolder or behind a redirect to your homepage."
  ],
  heroChecks: ["Built from your real pages, not a blank template", "Follows the llms.txt format: title, summary, sections of links", "Edit live, then copy or download the file"],
  formTitle: "Generate your llms.txt",
  formLead: "Enter your website. We’ll read up to 30 pages.",
  sections: [
    {
      id: "what-is-llms-txt",
      title: "What is llms.txt?",
      blocks: [
        { p: "llms.txt is a plain-text file, written in Markdown, that sits at the root of your website (yourdomain.com/llms.txt). It gives AI tools a short, clean overview of your site: who you are, what you do, and links to the pages that matter most." },
        { p: "It was proposed in 2024 as a companion to robots.txt and sitemap.xml. robots.txt says what bots may crawl; a sitemap lists every URL; llms.txt is a curated reading list written for language models." },
        { note: "llms.txt is an emerging, optional convention. No AI company has said it uses llms.txt to rank or recommend businesses, so treat it as a cheap, low-risk extra, not a ranking factor." },
      ],
    },
    {
      id: "llms-txt-format-and-example",
      title: "The llms.txt format, with an example",
      blocks: [
        { p: "The proposal keeps the format simple, in this order:" },
        { list: ["An H1 with the site or business name (the only required part).", "A blockquote with a one-sentence summary.", "Optional paragraphs with key details.", "H2 sections, each a list of links written as - [Title](url): short description.", "An optional “Optional” section for pages AI can skip when it’s short on space."], ordered: true },
        { p: "A small business example: “# Northside Dental”, then “> Family and emergency dentist in Austin, TX, open Saturdays.”, a line with the address and phone, then sections such as Services, About and Help, each listing a few pages." },
      ],
    },
    {
      id: "how-the-llms-txt-generator-works",
      title: "How does the llms.txt generator work?",
      blocks: [
        {
          steps: [
            ["Read your site", "We fetch your homepage and up to 29 more pages, following your sitemap and links and respecting your robots.txt."],
            ["Summarise each page", "We take each page’s title or main heading and its meta description, or its first real sentence when there isn’t one."],
            ["Group the pages", "Pages are sorted into Services, About, Locations, Help, Contact and Articles from their addresses."],
            ["Pull key facts", "Business name, category, address, phone and services from your structured data and page text."],
            ["Hand it to you", "You edit the name, summary and facts, tick the pages to include, and download a finished llms.txt."],
          ],
        },
        { p: "We also check whether you already have an llms.txt and show it next to the new one, so you can compare." },
      ],
    },
    {
      id: "does-llms-txt-help-ai-visibility",
      title: "Does llms.txt help AI visibility?",
      blocks: [
        { p: "Honestly: it might, a little, and it can’t hurt. Some AI coding tools and agents read llms.txt when they’re pointed at a site, and it gives any model a clean, accurate summary of your business without the clutter of menus and scripts." },
        { p: "What it won’t do is make ChatGPT or Perplexity recommend you on its own. Those platforms choose businesses from what the wider web says: reviews, directories, articles and your own detailed pages." },
        { p: `So add llms.txt in five minutes, then spend real effort on the things that move recommendations. The ${LINKS.geo} shows where you stand today.` },
      ],
    },
    {
      id: "llms-txt-vs-robots-txt-vs-sitemap",
      title: "llms.txt vs. robots.txt vs. sitemap.xml",
      blocks: [
        {
          table: {
            head: ["", "robots.txt", "sitemap.xml", "llms.txt"],
            rows: [
              ["Purpose", "Crawl rules", "List every URL", "Curated summary for AI"],
              ["Format", "Plain-text directives", "XML", "Markdown"],
              ["Audience", "All crawlers", "Search engines", "Language models and AI tools"],
              ["Required?", "Strongly recommended", "Recommended", "Optional"],
              ["Controls access?", "Yes", "No", "No"],
            ],
          },
        },
        { p: `They work together. Check your crawl rules with the ${LINKS.crawlers}, and build an AI-friendly robots.txt with the ${LINKS.robots}.` },
      ],
    },
    {
      id: "what-to-include-in-llms-txt",
      title: "What to include in your llms.txt",
      blocks: [
        { list: ["A summary that says who you are, what you do and where, in one sentence.", "Facts AI often gets wrong: address, service area, hours, phone, year founded.", "One link per core service, with a description in your customers’ words.", "Your about, pricing, FAQ and contact pages.", "Your best guides or articles, under Optional."] },
        { p: "Leave out login pages, carts, tag archives, thin pages and anything you wouldn’t want quoted." },
      ],
    },
    {
      id: "how-to-add-llms-txt-to-your-website",
      title: "How to add llms.txt to your website",
      blocks: [
        { steps: [["Download the file", "Keep the exact name llms.txt, lowercase."], ["Upload it to the root", "It must open at yourdomain.com/llms.txt, not in a subfolder."], ["Check it loads", "Open the address in a browser. You should see plain text, not your homepage."], ["Keep it current", "Update it when you add services or change key details."]] },
      ],
    },
    {
      id: "llms-txt-for-wordpress-shopify-wix",
      title: "llms.txt for WordPress, Shopify, Wix and Squarespace",
      blocks: [
        { cards: [["WordPress", "Upload the file to the site root with your host’s file manager or SFTP. Some SEO plugins can also serve llms.txt for you."], ["Shopify", "Shopify doesn’t let you upload files to the root directly. Apps or a URL redirect to a hosted file are the usual workarounds."], ["Wix and Squarespace", "Root files are limited on these builders. Check your platform’s help pages for current options."], ["Custom or static sites", "Put llms.txt in the public or root folder of your project and redeploy."]] },
      ],
    },
    {
      id: "llms-full-txt",
      title: "What about llms-full.txt?",
      blocks: [
        { p: "Some sites also publish llms-full.txt, with the full text of key pages in one file. It’s mainly used by documentation sites for developer tools. For a local or service business, a well-written llms.txt is enough." },
      ],
    },
    {
      id: "llms-txt-best-practices",
      title: "llms.txt best practices",
      blocks: [
        { list: ["Write the summary for a stranger: no slogans, just facts.", "Use the same name, address and phone as your Google profile.", "Describe pages by the question they answer, e.g. “Emergency plumbing: what we fix after hours and how fast we arrive”.", "Keep it short. Twenty to forty links is plenty for most businesses.", "Link only to pages that load without logging in and work without JavaScript."] },
      ],
    },
    {
      id: "common-llms-txt-mistakes",
      title: "Common llms.txt mistakes",
      blocks: [
        { list: ["Putting it in a subfolder or naming it LLMS.txt.", "Serving your homepage HTML at /llms.txt because of a catch-all redirect.", "Listing every URL from the sitemap instead of the important ones.", "Facts that contradict your website or Google profile.", "Treating it as a ranking hack and neglecting real content and reviews."] },
      ],
    },
    {
      id: "beyond-llms-txt-ai-readiness",
      title: "Beyond llms.txt: getting your site AI-ready",
      blocks: [
        { p: `llms.txt is one of about twenty things that make a site easy for AI to understand. Our ${LINKS.readiness} checks the rest: crawler access, content without JavaScript, titles, structured data, FAQ content and more. The ${LINKS.schema} creates the structured data for you.` },
      ],
    },
    {
      id: "how-visibloom-helps-llms-txt",
      title: "How Visibloom helps you get recommended by AI",
      blocks: [
        { p: "The file is the easy part. Visibloom tracks whether ChatGPT, Gemini, Perplexity, Claude and Google’s AI actually recommend you, and helps fix what’s holding you back." },
        { cards: [["Weekly AI visibility tracking", "Your score, mentions and competitors on every major AI platform."], ["Ranked fix list", "Crawler access, content, structured data, reviews and listings, in order of impact."], ["Pages written for you", "Drafts for the questions you’re missing, approved by you before publishing."], ["Review-built website", "A fast, structured site from your real reviews, with llms.txt and schema included."]] },
        { cta: "Generate my llms.txt" },
      ],
    },
  ],
  faqId: "llms-txt-generator-faq",
  faq: [
    ["Is this llms.txt generator free?", "Yes. No signup, no card. Generate, edit and download as often as you need, within a fair hourly limit."],
    ["What is an llms.txt file?", "A Markdown file at yourdomain.com/llms.txt that gives AI tools a short summary of your site and links to its most important pages."],
    ["Do ChatGPT and Google use llms.txt?", "Neither OpenAI nor Google has said they use llms.txt for search answers or rankings. Some AI tools and agents read it. It’s a low-cost extra, not a guarantee."],
    ["Where do I put llms.txt?", "At the root of your domain, so it opens at yourdomain.com/llms.txt."],
    ["Is llms.txt the same as robots.txt?", "No. robots.txt controls which bots may crawl. llms.txt is a reading guide and controls nothing."],
    ["How long should my llms.txt be?", "Short. A summary, a few facts and twenty to forty important links is plenty for most businesses."],
    ["Can I edit the generated file?", "Yes. Change the name, summary and facts, and tick or untick pages. The file updates as you type."],
    ["What if I already have an llms.txt?", "We show your current file next to the new one so you can compare and keep the better version."],
    ["Will llms.txt get my business recommended by AI?", `Not on its own. Recommendations come from reviews, listings and detailed pages. Check where you stand with the ${LINKS.geo}.`],
    ["Do you store my website content?", "We read your public pages to build the file and don’t publish anything. Nothing goes on your site unless you upload it."],
  ],
  final: { title: "Create your llms.txt in a minute", lead: "We read your site and write the file. You edit, download and upload. Then check whether AI actually recommends you." },
};
