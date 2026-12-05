import { LINKS } from "../shared";
import type { ToolPage } from "../types";

export const brand: ToolPage = {
  slug: "is-my-business-on-chatgpt",
  engine: "chatgpt",
  name: "ChatGPT",
  label: "Is My Business on ChatGPT?",
  h1: ["Is My Business on", "ChatGPT?"],
  source: "brand-checker",
  title: "Is My Business on ChatGPT? Free Instant Check",
  description:
    "Free check: does ChatGPT know your business, and does it recommend you? We ask ChatGPT two real questions from your location and show the answers and sources.",
  keywords: ["is my business on ChatGPT", "does ChatGPT know my business", "check my business on ChatGPT", "how to get my business on ChatGPT", "ChatGPT business listing", "get recommended by ChatGPT", "ChatGPT brand check", "how does ChatGPT find businesses", "add my business to ChatGPT", "ChatGPT local business"],
  lead: "Find out in 30 seconds whether ChatGPT knows your business, describes it correctly and recommends it when customers ask for the best in your area.",
  takeaways: [
    "There’s no form to “add” a business to ChatGPT: it learns about you from the web, through search and its training data.",
    "Being known and being recommended are different: ChatGPT may describe you when asked by name but still leave you out of “best” lists.",
    "Consistent details on your website, Google profile and directories, plus reviews and clear service pages, are what get you in.",
    "One check is a snapshot. AI answers vary, so track the same questions over time for a reliable picture.",
  ],
  heroChecks: ["Whether ChatGPT can find and describe your business by name", "Whether it recommends you when customers ask for the best", "The competitors and sources it uses instead"],
  formTitle: "Check your business on ChatGPT",
  formLead: "Two real questions to ChatGPT, with web search, from your location.",
  sections: [
    {
      id: "is-my-business-on-chatgpt",
      title: "How to tell if your business is on ChatGPT",
      blocks: [
        { p: "“Being on ChatGPT” means two things. First, when someone asks about your business by name, ChatGPT can find it and describe it correctly. Second, when someone asks for the best business like yours, without knowing your name, ChatGPT includes you." },
        { p: "This tool checks both. It asks ChatGPT, with web search switched on and set to your location, one question about your business by name and one recommendation question for your category. You see both answers in full, with the sources ChatGPT used." },
      ],
    },
    {
      id: "how-chatgpt-finds-businesses",
      title: "How does ChatGPT find businesses?",
      blocks: [
        { p: "ChatGPT draws on two sources of knowledge:" },
        { cards: [["Live web search", "For questions about local businesses or recent information, ChatGPT searches the web and reads the pages it finds: your website, review sites, directories, news and forums."], ["Training data", "What the model learned from the public web before its training cut-off. Well-established businesses with lots of mentions are more likely to be known this way."]] },
        { p: "There is no separate business directory you can sign up to. ChatGPT knows what the web says about you." },
      ],
    },
    {
      id: "how-to-get-your-business-on-chatgpt",
      title: "How to get your business on ChatGPT",
      blocks: [
        { steps: [["Make your facts consistent", "Same name, address, phone and services on your website, Google Business Profile, Bing Places, Apple Business Connect, Yelp and industry directories."], ["Let AI crawlers in", `Make sure OAI-SearchBot and ChatGPT-User aren’t blocked. Test it with the ${LINKS.crawlers}.`], ["Publish clear pages", "One page per service and location, written the way customers ask, with prices, process and proof."], ["Earn reviews and mentions", "Reviews on Google and the platforms ChatGPT cites, plus mentions in local media and “best of” lists."], ["Check again", "Re-run this check, then track over time with the GEO rank tracker."]] },
      ],
    },
    {
      id: "chatgpt-knows-me-but-doesnt-recommend-me",
      title: "ChatGPT knows my business but doesn’t recommend it. Why?",
      blocks: [
        { p: "This is the most common result. When asked by name, ChatGPT can search for you specifically. When asked for the best options, it has to choose a few, and it picks businesses with the strongest, clearest evidence across many sources." },
        { list: ["Competitors have more reviews, or more recent ones.", "They appear on the review sites and lists ChatGPT cites for your category.", "Their websites answer the question more directly, for example a page about the exact service.", "Your category or location is described inconsistently, so you don’t match the question."] },
        { p: `The ${LINKS.competitors} shows exactly who wins and where their evidence comes from.` },
      ],
    },
    {
      id: "chatgpt-doesnt-know-my-business",
      title: "ChatGPT doesn’t know my business at all. What now?",
      blocks: [
        { p: "If ChatGPT can’t find you even by name, the web isn’t giving it a clear signal. Start with the basics:" },
        { list: ["Check your website is online, uses https and isn’t blocking AI crawlers.", "Claim and complete your Google Business Profile and Bing Places listing.", "Get listed on the main directories for your industry and country.", "Add LocalBusiness schema markup so your details are machine-readable.", "Make sure your homepage says plainly what you do and where."] },
        { p: `The ${LINKS.readiness} checks your site for most of these in under a minute.` },
      ],
    },
    {
      id: "chatgpt-wrong-information-about-my-business",
      title: "What if ChatGPT has wrong information about my business?",
      blocks: [
        { p: "ChatGPT repeats what its sources say. If it has your old address, wrong hours or a closed location, find the source: the citations under the answer often show it. Correct your details there and everywhere else they appear, and update your website first." },
        { p: "You can also use the feedback buttons in ChatGPT to report an inaccurate answer, but fixing the sources is what changes future answers." },
      ],
    },
    {
      id: "how-the-chatgpt-business-check-works",
      title: "How does this check work?",
      blocks: [
        { steps: [["Your details", "Your business name, what you do, and your city or that you sell online."], ["Two questions", "One asks ChatGPT what it knows about your business by name. The other asks for the best businesses in your category and area, without your name."], ["Real ChatGPT, web search on", "We use OpenAI’s API with web search and your location, close to what a customer sees in the app."], ["Read the answers", "We check whether you’re described, whether you’re named in the recommendations and in what position, which competitors appear and which sites are cited."]] },
        { note: "Answers can differ between chats and between the API and the app, which can be personalised. A single check is a snapshot, not a ranking." },
      ],
    },
    {
      id: "chatgpt-vs-google-for-local-businesses",
      title: "ChatGPT vs. Google for local businesses",
      blocks: [
        { table: { head: ["", "Google Search", "ChatGPT"], rows: [["What customers see", "A map pack and a list of links", "A short written answer naming a few businesses"], ["How many options", "Ten or more", "Usually three to five"], ["What decides it", "Relevance, distance, prominence", "What trusted sources say, how clearly you match the question"], ["How to check", "Search for yourself", "Ask ChatGPT, several times"]] } },
        { p: `Google’s own AI answers matter too: check them with the ${LINKS.aio}.` },
      ],
    },
    {
      id: "does-chatgpt-use-google-business-profile",
      title: "Does ChatGPT use my Google Business Profile?",
      blocks: [
        { p: "OpenAI hasn’t said that ChatGPT reads Google Business Profiles directly, and it doesn’t rely on Google’s business data the way Google Maps does. But the information on your profile tends to be copied across the web, and a strong profile usually goes with strong reviews and listings elsewhere, which ChatGPT does read. It’s worth keeping complete either way, because Gemini and Google’s AI Overviews lean on Google’s own data." },
      ],
    },
    {
      id: "chatgpt-sources-for-business-recommendations",
      title: "Which sources does ChatGPT use to recommend businesses?",
      blocks: [
        { p: "It depends on the category and the area, which is why the check shows the citations. Common sources include:" },
        { list: ["Review platforms such as Yelp, Tripadvisor and industry-specific sites.", "Local news and “best of” roundups.", "Directories and associations for your trade.", "Forums and community threads.", "Businesses’ own websites, especially clear service pages."] },
        { p: "If the same sites keep appearing for your category, those are the places to be listed and mentioned." },
      ],
    },
    {
      id: "check-other-ai-assistants",
      title: "Should I check Gemini, Perplexity and Claude too?",
      blocks: [
        { p: `Yes. Each assistant chooses differently, and customers use all of them. Check Perplexity with the ${LINKS.perplexity}, Gemini with the ${LINKS.gemini}, or all of them at once with the ${LINKS.audit}.` },
      ],
    },
    {
      id: "track-your-business-on-chatgpt-over-time",
      title: "Track your business on ChatGPT over time",
      blocks: [
        { p: `AI answers change as new reviews, pages and articles appear. The ${LINKS.geo} asks your chosen questions many times and in several wordings, so you get a visibility score, a rank and the full evidence, not one answer.` },
        { cta: "Check my business on ChatGPT" },
      ],
    },
    {
      id: "how-visibloom-helps-chatgpt",
      title: "How Visibloom helps you get recommended by ChatGPT",
      blocks: [
        { cards: [["Weekly tracking", "Your visibility on ChatGPT and five other AI platforms, with competitors."], ["Ranked fix list", "Site, content, reviews and listings, ordered by impact."], ["Pages written for you", "Drafts that answer the questions where you’re missing. You approve before anything goes live."], ["A review-built website", "A fast, structured site made from your real reviews, built for AI to quote."]] },
        { p: `See the ${LINKS.plans} when you’re ready for tracking and fixes.` },
      ],
    },
  ],
  faqId: "is-my-business-on-chatgpt-faq",
  faq: [
    ["Is this ChatGPT business check free?", "Yes. No signup and no card. Because each check asks ChatGPT real questions, there’s a small hourly limit."],
    ["Can I add my business to ChatGPT?", "Not directly. There’s no listing form. ChatGPT learns about businesses from the web, so consistent listings, reviews and a clear website are how you get in."],
    ["Why doesn’t ChatGPT recommend my business?", "Usually because competitors have stronger or clearer evidence: more reviews, mentions on the sites ChatGPT cites, or pages that answer the question more directly."],
    ["Does ChatGPT use Google reviews?", "Not directly through Google’s systems, but reviews and ratings are widely repeated across the web. Reviews on the platforms ChatGPT cites for your category matter most."],
    ["Will I get the same answer as in the ChatGPT app?", "Close, but not always identical. We use OpenAI’s API with web search and your location. The app can personalise answers, and every chat can differ."],
    ["How long does it take ChatGPT to learn about my business?", "Search-based answers can change within days or weeks of new pages and listings being published. Changes to the model’s built-in knowledge take much longer."],
    ["How can I fix wrong information ChatGPT gives about my business?", "Find the source from the citations, correct it there and everywhere your details appear, starting with your website."],
    ["Does ChatGPT show different businesses in different cities?", "Yes. With web search, answers depend on the location in the question and the user’s approximate location. That’s why we ask from your city."],
    ["Is one check enough?", `It’s a useful snapshot. For a reliable picture, track the same questions over time with the ${LINKS.geo}.`],
    ["What’s the difference between being mentioned and being recommended?", "Mentioned means your name appears anywhere in the answer. Recommended means ChatGPT suggests you as a good choice, often in a list. Recommendations bring the customers."],
  ],
  final: { title: "Find out if ChatGPT knows your business", lead: "Two real ChatGPT questions, your location, 30 seconds. See whether it knows you, recommends you, or sends customers elsewhere." },
};
