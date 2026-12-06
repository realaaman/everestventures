import type { ToolPage } from "../types";

// Browser-only utilities: no paid data, no AI calls.

export const seoRoi: ToolPage = {
  slug: "seo-roi-calculator",
  kind: "utility",
  badge: "$",
  name: "SEO ROI",
  label: "SEO ROI Calculator",
  h1: ["SEO ROI Calculator", "for Local Businesses"],
  source: "seo-roi",
  title: "SEO ROI Calculator: Traffic, Leads and Revenue from Google",
  description: "Free SEO ROI calculator. Estimate the monthly visitors, enquiries, customers and revenue a ranking page could bring, with every assumption editable.",
  keywords: ["SEO ROI calculator", "SEO calculator", "local SEO ROI", "estimate SEO traffic value", "SEO leads calculator", "value of ranking first on Google", "SEO revenue calculator"],
  lead: "Turn a keyword into money. Enter the searches, the position you can reach, and how many visitors become paying customers. See the monthly and yearly value before you spend a dollar on SEO.",
  takeaways: [
    "Revenue from SEO = searches × click-through rate × enquiry rate × close rate × average sale.",
    "Position matters more than volume: the difference between page one and page two is most of the traffic.",
    "Replace the starting click-through rates with your own Search Console data as soon as you have it.",
  ],
  heroChecks: ["Monthly and yearly estimate", "Every assumption is editable", "Runs in your browser; nothing is stored"],
  formTitle: "Estimate your SEO return",
  formLead: "Change any number to match your business. Runs in your browser.",
  sections: [
    {
      id: "how-the-estimate-works",
      title: "How the estimate works",
      blocks: [
        { p: "The calculator multiplies the steps between a search and a sale. Searches for a keyword each month, times the share of those searchers who click your result, gives visits. Visits times the share who get in touch gives enquiries. Enquiries times the share who buy gives customers, and customers times the average sale gives revenue." },
        { table: { head: ["Step", "What it means", "Where to get it"], rows: [["Monthly searches", "How often people search the keyword", "Keyword tool or Google Ads planner"], ["Click-through rate", "Share of searchers who click your result, by position", "Your Search Console after you rank"], ["Enquiry rate", "Share of visitors who call, book or fill a form", "Your website analytics"], ["Close rate", "Share of enquiries that become customers", "Your own sales records"], ["Average sale", "Money per customer", "Your invoices"]] } },
      ],
    },
    {
      id: "why-position-decides-the-result",
      title: "Why position decides the result",
      blocks: [
        { p: "Most clicks go to the first few results, and the share drops sharply after that. Moving from position five to position one can multiply the visits a page gets, even though the keyword and the page stay the same." },
        { note: "The starting click-through rates in this calculator are placeholders to show the shape of the curve, not measured figures for your market. Replace them with your own numbers before you make a budget decision." },
      ],
    },
    {
      id: "using-the-result",
      title: "Using the result to decide",
      blocks: [
        { p: "Compare the yearly revenue estimate with what you would spend on SEO over the same year. If the estimate is far above the cost, the keyword is worth chasing. If it is close, look for a more valuable keyword or a higher close rate before you spend." },
        { list: ["Run the numbers for your top three services separately, since each one has its own price and close rate.", "Try a few positions to see how much moving up is worth.", "Be conservative on the close rate. An estimate that only works at a 60% close rate is a warning sign."] },
      ],
    },
  ],
  faqId: "seo-roi-faq",
  faq: [
    ["Is this a guarantee of what SEO will earn me?", "No. It shows what the numbers imply if your assumptions hold. Rankings, clicks and close rates all vary, and no one can promise a position."],
    ["Where should I get my search volume?", "Use a keyword tool or Google Ads Keyword Planner for an estimate of monthly searches in your area. Those figures are approximate, so treat them as a range."],
    ["How long until SEO pays off?", "It depends on how competitive the keyword is and how fresh your site is. Local pages and listing fixes often move first, and broader keywords usually take longer."],
  ],
  final: { title: "Find out where your site ranks today", lead: "Run the free AI visibility scan to see which of your services AI already recommends, and where you're missing." },
};

export const sitemapGen: ToolPage = {
  slug: "xml-sitemap-generator",
  kind: "utility",
  badge: "map",
  name: "XML sitemap",
  label: "XML Sitemap Generator",
  h1: ["XML Sitemap Generator", "for Your Website"],
  source: "sitemap-generator",
  title: "XML Sitemap Generator: Build a sitemap.xml from Your URLs",
  description: "Free XML sitemap generator. Paste your page URLs and get a valid sitemap.xml to upload to your site and submit to Google Search Console.",
  keywords: ["XML sitemap generator", "sitemap.xml generator", "free sitemap generator", "create sitemap for Google", "sitemap generator for small business", "how to make a sitemap", "submit sitemap Google Search Console"],
  lead: "Paste the list of pages you want search engines to find. Get a clean sitemap.xml, check it for mistakes, and upload it to your site.",
  takeaways: [
    "A sitemap is a list of the pages you want search engines to find. It helps discovery but doesn't guarantee rankings.",
    "List only canonical, indexable URLs that return a normal page. Leave out redirects, login pages and duplicates.",
    "Put the file at yourdomain.com/sitemap.xml, then submit it in Google Search Console and Bing Webmaster Tools.",
  ],
  heroChecks: ["Valid sitemap XML, with escaping handled", "Flags duplicates and bad URLs before you upload", "Runs in your browser; your URLs are not stored"],
  formTitle: "Build your sitemap",
  formLead: "One full URL per line. Runs in your browser.",
  sections: [
    {
      id: "what-a-sitemap-does",
      title: "What a sitemap does",
      blocks: [
        { p: "An XML sitemap is a file that lists your site's URLs in a format search engines read. It tells them which pages exist and when they changed. It helps new and deep pages get found, especially on larger sites." },
        { p: "A sitemap is a hint, not a command. Google decides what to index based on quality and links. A sitemap full of thin or duplicate pages can hurt more than it helps." },
      ],
    },
    {
      id: "what-to-include",
      title: "What to include and what to leave out",
      blocks: [
        { list: ["Include: your main pages, service pages, location pages and articles you want found.", "Leave out: login and checkout pages, search results, tag archives with little content, and pages you've noindexed.", "Use one address per page, exactly as it loads, with https and the same domain you verify in Search Console."] },
      ],
    },
    {
      id: "upload-and-submit",
      title: "Upload and submit it",
      blocks: [
        { steps: [["Save the file", "Download sitemap.xml from this page."], ["Upload it", "Place it at the root of your site so it loads at yourdomain.com/sitemap.xml."], ["Reference it", "Add a line to robots.txt: Sitemap: https://yourdomain.com/sitemap.xml"], ["Submit it", "In Google Search Console, open Sitemaps and submit sitemap.xml."]] },
      ],
    },
  ],
  faqId: "sitemap-faq",
  faq: [
    ["Do I need a sitemap if my site is small?", "Not strictly. Search engines can find a small site through its links. A sitemap still helps Google find new pages faster and shows which pages you consider important."],
    ["Does a sitemap make my pages rank?", "No. It helps discovery. Rankings depend on content, links and how useful the page is."],
    ["How often should I update it?", "Whenever you add or remove pages. Many site builders and CMS platforms do this automatically; if yours doesn't, regenerate the file after each change."],
  ],
  final: { title: "Make sure AI can find your site too", lead: "Check your robots.txt and AI crawler settings next, so the pages in your sitemap are open to the AI tools that send customers." },
};

export const contentScore: ToolPage = {
  slug: "content-seo-score-checker",
  kind: "utility",
  badge: "100",
  name: "content SEO score",
  label: "Content SEO Score Checker",
  h1: ["Content SEO Score", "Checker"],
  source: "content-score",
  title: "Content SEO Score Checker: Check a Page Against Your Keyword",
  description: "Free content SEO score checker. Paste a page and a target keyword to check the title, opening, length, keyword use and readability in seconds.",
  keywords: ["content SEO score", "SEO content checker", "free SEO content analyzer", "keyword density checker", "on-page SEO checker", "readability score for SEO", "check page for keyword"],
  lead: "Paste your page text and the keyword you want it to rank for. Get a score out of 100 and a plain list of what to fix.",
  takeaways: [
    "The keyword belongs in the title, the opening paragraph and a heading, written naturally.",
    "Keyword density is a sanity check: if it looks stuffed, rewrite the sentences; don't just cut words.",
    "Readability matters because people and AI tools both need to follow the page to find the answer.",
  ],
  heroChecks: ["Seven on-page checks with a score out of 100", "Readability score, no AI calls", "Runs in your browser; the text is not stored"],
  formTitle: "Check your page",
  formLead: "Paste the page text and your target keyword. Runs in your browser.",
  sections: [
    {
      id: "what-the-score-checks",
      title: "What the score checks",
      blocks: [
        { table: { head: ["Check", "What it looks for"], rows: [["Title length", "Between 30 and 60 characters, so it isn't cut off in results"], ["Keyword in title", "The target phrase appears in the page title"], ["Keyword in opening", "The phrase appears in the first 100 words"], ["Keyword density", "Between 0.5% and 2.5% of words, not stuffed"], ["Length", "At least 300 words for a page meant to explain a topic"], ["Paragraphs", "Split into at least three paragraphs"], ["Readability", "Flesch reading ease of 50 or higher"]] } },
        { p: "Each check passes or fails. The score is the share that passes. A high score doesn't guarantee rankings; it means the basics are in place." },
      ],
    },
    {
      id: "fixing-what-fails",
      title: "Fixing what fails",
      blocks: [
        { list: ["Title: rewrite it to include the service and the city if you serve one, and keep it under 60 characters.", "Opening: say what the page covers in the first two sentences, using the keyword once, naturally.", "Readability: shorten long sentences and replace jargon with plain words a customer would use."] },
      ],
    },
    {
      id: "beyond-the-score",
      title: "Beyond the score",
      blocks: [
        { p: "A page can pass every check and still lose to a better answer. Compare your page with the top results for the keyword: what questions do they answer that yours doesn't? That gap is usually more useful than any score." },
      ],
    },
  ],
  faqId: "content-score-faq",
  faq: [
    ["Is a score of 100 enough to rank?", "No. The checks cover basics. Rankings also depend on links, the page's usefulness and competition."],
    ["How is readability calculated?", "With the Flesch reading ease formula, using an estimate of syllables per word. It is a rough guide, not an exact measure."],
    ["Does my text get stored?", "No. The check runs in your browser and nothing you paste is saved."],
  ],
  final: { title: "Check how AI describes your business", lead: "A good page helps AI recommend you. Run the free scan to see which services AI already names, and where it gets you wrong." },
};
