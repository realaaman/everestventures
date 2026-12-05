import { LINKS } from "../shared";
import type { ToolPage } from "../types";

// Local listing tools: Google Business Profile audit and NAP consistency checker.

export const gbpAudit: ToolPage = {
  slug: "google-business-profile-audit",
  kind: "utility",
  badge: "GBP",
  name: "Google Business Profile",
  label: "Google Business Profile Audit",
  h1: ["Google Business Profile", "Audit"],
  source: "gbp-audit",
  title: "Free Google Business Profile Audit & Score",
  description:
    "Free Google Business Profile audit. Score your listing on category, hours, photos, reviews, rating and recency, and check it matches your website. Fix list included.",
  keywords: ["Google Business Profile audit", "GBP audit", "Google My Business audit", "GMB audit tool", "Google Business Profile checker", "Google Business Profile score", "local SEO audit", "optimize Google Business Profile", "Google Maps listing audit", "free GBP audit"],
  lead: "Score your Google Business Profile on what customers and AI see: status, category, contact details, hours, photos, reviews and whether it matches your website, with a clear fix list.",
  takeaways: [
    "Your Google Business Profile is one of the most-read sources of facts and reviews about a local business, for people and for AI.",
    "The basics carry most of the weight: the right primary category, hours, phone, website and a steady flow of reviews.",
    "Your website and listing should show the same name, address and phone; mismatches make AI less sure what’s right.",
    "Some things can only be checked inside your profile: description, posts, Q&A and review replies.",
  ],
  heroChecks: ["A 0–100 score from your public Google listing", "Category, hours, photos, reviews, rating and recency", "Checks your website matches your listing"],
  formTitle: "Audit your Google listing",
  formLead: "Search your business as it appears on Google Maps. About 20 seconds.",
  sections: [
    {
      id: "what-is-a-google-business-profile-audit",
      title: "What is a Google Business Profile audit?",
      blocks: [
        { p: "A Google Business Profile audit checks your free Google listing, the panel people see in Google Search and Maps, for the gaps that cost you calls and visits: a vague category, missing hours, few photos, too few or old reviews, and details that don’t match your website." },
      ],
    },
    {
      id: "why-google-business-profile-matters-for-ai",
      title: "Why your Google listing matters for AI search",
      blocks: [
        { p: `Google’s own AI answers draw on Google’s local data, and other AI assistants often use review sites and directories when recommending local businesses. A complete, accurate listing with good recent reviews gives all of them consistent facts to repeat. Check whether AI names you with the ${LINKS.geo}.` },
      ],
    },
    {
      id: "what-the-gbp-audit-checks",
      title: "What the audit checks",
      blocks: [
        { table: { head: ["Check", "Why it matters"], rows: [["Open status", "A listing marked closed, even by mistake, loses customers instantly."], ["Primary category", "The single biggest signal of what you do. Specific beats general."], ["Website and phone", "How customers and AI reach you and learn more."], ["Opening hours", "Answers “open now?” questions."], ["Photos", "Listings with real photos give people more confidence."], ["Review count and rating", "Social proof customers and AI both use."], ["Review recency", "Recent reviews show you’re active and still good."], ["Website match (NAP)", "Same name, address and phone everywhere."]] } },
      ],
    },
    {
      id: "how-the-gbp-score-works",
      title: "How the score works",
      blocks: [
        { p: "Each check has a weight based on how much it affects customers and AI. A pass earns full points, a partial pass half, and a fail none. The score is out of 100. It reflects what Google shares publicly about your listing; it isn’t a Google ranking factor or an official Google score." },
      ],
    },
    {
      id: "how-to-optimize-google-business-profile",
      title: "How to improve your Google Business Profile",
      blocks: [
        { steps: [["Pick the right primary category", "The most specific one that fits, plus relevant secondary categories."], ["Complete every field", "Hours (and holiday hours), phone, website, services, service areas and attributes."], ["Write a clear description", `Say what you do, where and for whom. Draft one with the ${LINKS.gbp}.`], ["Add real photos", "Your work, team, premises and vehicles, added regularly."], ["Get steady reviews", `Ask every customer with a direct link from the ${LINKS.reviewKit}.`], ["Reply to reviews", `Every one, calmly and specifically. Try the ${LINKS.reviewReply}.`], ["Keep details consistent", "Same name, address and phone on your website and directories."]] },
      ],
    },
    {
      id: "what-we-cant-check",
      title: "What this audit can’t check",
      blocks: [
        { p: "We read your listing the way Google shares it publicly. Your business description, posts, questions and answers, products and services lists, and whether you reply to reviews aren’t available to outside tools, so check those in your Business Profile Manager." },
      ],
    },
    {
      id: "google-business-profile-mistakes",
      title: "Common Google Business Profile mistakes",
      blocks: [
        { list: ["Keyword-stuffing the business name, which breaks Google’s guidelines and risks suspension.", "A too-broad primary category, like “Store” instead of “Furniture store”.", "Outdated hours, especially on holidays.", "A website link to a broken page or a different business name.", "Ignoring negative reviews instead of replying."] },
        { cta: "Audit my profile" },
      ],
    },
    {
      id: "how-visibloom-helps-gbp",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["AI visibility tracking", "See whether ChatGPT, Gemini, Perplexity and Google’s AI recommend you, weekly."], ["Ranked fix list", "Listing, review, website and content fixes by impact."], ["Review reply drafts", "Replies drafted for you to approve."], ["Review-built website", "A free, AI-friendly site from your real reviews, matching your listing."]] },
      ],
    },
  ],
  faqId: "gbp-audit-faq",
  faq: [
    ["Is the Google Business Profile audit free?", "Yes, with no signup and a small hourly limit."],
    ["Do I need to give access to my Business Profile?", "No. We only read what Google shares publicly about your listing."],
    ["Is this an official Google score?", "No. It’s Visibloom’s score based on public listing data, weighted by what matters most to customers and AI."],
    ["Why can’t you check my description or posts?", "Google doesn’t share those with outside tools. Check them in your Business Profile Manager."],
    ["How many photos should my listing have?", "There’s no official number. Real, recent photos of your work, team and premises help; we flag listings with fewer than 10."],
    ["How many reviews do I need?", `There’s no magic number, but more recent, genuine reviews help. See what it takes to reach a target rating with the ${LINKS.rating}.`],
    ["Is Google Business Profile the same as Google My Business?", "Yes. Google renamed Google My Business to Google Business Profile in 2021."],
    ["Does my Google listing affect ChatGPT?", "Indirectly. AI assistants piece together facts from many sources; a complete, consistent listing and good reviews support what they say about you."],
  ],
  final: { title: "Make your Google listing work harder", lead: "A 0–100 score and fix list for your Google Business Profile, free, in about 20 seconds." },
};

export const napChecker: ToolPage = {
  slug: "nap-consistency-checker",
  kind: "utility",
  badge: "NAP",
  name: "NAP consistency",
  label: "NAP Consistency Checker",
  h1: ["NAP Consistency", "Checker"],
  source: "nap-checker",
  title: "NAP Consistency Checker: Website vs Google Listing",
  description:
    "Free NAP consistency checker. Compare the name, address and phone on your website with your Google Business Profile and find mismatches that confuse customers and AI.",
  keywords: ["NAP consistency checker", "NAP checker", "NAP consistency", "name address phone consistency", "local citation consistency", "check business listing consistency", "local SEO NAP", "NAP audit", "business information consistency"],
  lead: "Check that your website and Google Business Profile show the same name, address and phone number, so customers, Google and AI assistants all get the same, correct details.",
  takeaways: [
    "NAP means Name, Address, Phone: the core facts that identify a local business.",
    "When sources disagree, AI may repeat the wrong details or recommend you less confidently.",
    "Your website and Google Business Profile are the two most important places to get NAP right; directories follow.",
    "Use one exact format everywhere, including suite numbers and the main phone number.",
  ],
  heroChecks: ["Compares your website with your Google listing", "Name, address and phone, side by side", "Plus a full profile score and fix list"],
  formTitle: "Check your NAP",
  formLead: "Search your business as it appears on Google Maps. About 20 seconds.",
  sections: [
    {
      id: "what-is-nap-consistency",
      title: "What is NAP consistency?",
      blocks: [
        { p: "NAP stands for Name, Address and Phone number. NAP consistency means those details are identical wherever your business appears: your website, Google Business Profile, Apple Maps, Bing, Yelp, Facebook and industry directories." },
      ],
    },
    {
      id: "why-nap-matters-for-ai",
      title: "Why NAP consistency matters for AI and local search",
      blocks: [
        { p: "Search engines and AI assistants piece together what they know about your business from many sources. Matching details help them treat all those mentions as one business. Conflicting ones, like an old phone number or a previous address, can lead to wrong answers, or to AI recommending someone it’s more sure about." },
      ],
    },
    {
      id: "how-the-nap-checker-works",
      title: "How does the NAP checker work?",
      blocks: [
        { steps: [["Find your listing", "Search your business as it appears on Google Maps."], ["Read the listing", "We read the name, address and phone Google shows."], ["Read your website", "We read your homepage and a few key pages, including any business markup."], ["Compare", "Name, street address and phone, side by side, with a clear match or mismatch for each."]] },
      ],
    },
    {
      id: "common-nap-problems",
      title: "Common NAP problems",
      blocks: [
        { list: ["An old phone number or address left on the website footer or contact page.", "A tracking phone number on the website that differs from the listing.", "Suite or unit numbers written differently.", "A trading name on one and a legal name on the other.", "Different addresses on old directory listings after a move."] },
      ],
    },
    {
      id: "how-to-fix-nap-inconsistencies",
      title: "How to fix NAP inconsistencies",
      blocks: [
        { steps: [["Decide on one format", "Exact name, address (with suite) and main phone number."], ["Fix your website", `Footer, contact page and your business markup. Generate markup with the ${LINKS.schema}.`], ["Fix your Google listing", "Update it in Business Profile Manager."], ["Fix the big directories", "Apple Business Connect, Bing Places, Yelp, Facebook and the main directories for your industry."], ["Check again", "Run this checker after changes."]] },
      ],
    },
    {
      id: "nap-and-call-tracking",
      title: "NAP and call tracking numbers",
      blocks: [
        { p: "If you use a tracking number on your website, make sure your main number also appears there, as text and in your business markup, and that it’s the same number as on your Google listing." },
      ],
    },
    {
      id: "beyond-google-citations",
      title: "Beyond Google: citations on other sites",
      blocks: [
        { p: "This checker compares your website and Google, the two sources that matter most. For directories, search your business name on each and correct any old details. Directories that AI cites for your category deserve attention first." },
        { cta: "Check my NAP" },
      ],
    },
    {
      id: "how-visibloom-helps-nap",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Consistency checks", "Website and listing checks in every scan."], ["Source map", "The directories and review sites AI cites for your category."], ["AI visibility tracking", "See whether fixes change what AI says."], ["Ranked fix list", "Every fix, ordered by impact."]] },
      ],
    },
  ],
  faqId: "nap-checker-faq",
  faq: [
    ["Is the NAP consistency checker free?", "Yes, with no signup and a small hourly limit."],
    ["What does NAP stand for?", "Name, Address and Phone number. Some people add W for website (NAPW)."],
    ["Does NAP consistency still matter?", "Yes. Matching details help search engines and AI connect mentions of your business and give customers correct information."],
    ["My business has no street address on Google. Is that a problem?", "No. Service-area businesses can hide their address. Make sure the areas you serve are clear on your site and listing."],
    ["Does the checker look at directories like Yelp?", "Not yet. It compares your website with your Google listing, the two most important sources."],
    ["Do abbreviations like St vs Street matter?", "Minor differences are usually understood, but using one exact format everywhere avoids any doubt."],
    ["Can I use a tracking phone number?", "Yes, but show your main number too, and keep the main number on your Google listing and in your business markup."],
    ["What should I fix first?", "Your website and Google Business Profile, then Apple, Bing, Yelp, Facebook and your industry’s main directories."],
  ],
  final: { title: "One business, one set of details", lead: "Check your website and Google listing match, free, in about 20 seconds." },
};
