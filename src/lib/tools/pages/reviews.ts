import { LINKS } from "../shared";
import type { ToolPage } from "../types";

// Review tools that run in the browser: the request kit and the rating calculator.

export const reviewRequest: ToolPage = {
  slug: "review-request-generator",
  kind: "utility",
  badge: "QR",
  name: "review requests",
  label: "Google Review Link & QR Code Generator",
  h1: ["Google Review Link", "& QR Code Generator"],
  source: "review-request",
  title: "Google Review Link & QR Code Generator (Free)",
  description:
    "Free Google review link and QR code generator. Get a direct review link, a printable QR code and ready-to-send SMS, email and WhatsApp review requests.",
  keywords: ["Google review link generator", "Google review QR code", "how to get Google reviews", "review request template", "review request SMS", "review request email template", "Google review link", "write a review link Google", "ask customers for reviews", "Place ID review link", "get more Google reviews"],
  lead: "Make it easy for happy customers to review you: a direct Google review link, a QR code to print, and short messages for text, email and WhatsApp, ready in seconds.",
  takeaways: [
    "A direct link that opens the review box gets more reviews than “find us on Google”.",
    "Ask soon after a good experience, in the channel the customer already uses with you.",
    "Google doesn’t allow incentives for reviews or only asking happy customers. Ask everyone the same way.",
    "Steady, recent reviews matter to customers, and AI assistants often mention review ratings and themes when recommending businesses.",
  ],
  heroChecks: ["A direct “write a review” link from your Place ID", "A QR code as PNG and SVG for print", "6 ready-to-send messages: SMS, email, WhatsApp and more"],
  formTitle: "Make your review kit",
  formLead: "Your business name and Place ID or review link. Runs in your browser.",
  sections: [
    {
      id: "what-is-a-google-review-link",
      title: "What is a Google review link?",
      blocks: [
        { p: "A Google review link takes a customer straight to the box where they leave a star rating and review for your business, with no searching. It’s the single biggest thing that makes asking for reviews work: one tap, and they’re writing." },
      ],
    },
    {
      id: "how-to-find-your-google-review-link",
      title: "How to find your Google review link",
      blocks: [
        { steps: [["From your Business Profile", "Search your business name on Google while signed in, or open Business Profile Manager, then choose “Ask for reviews” and copy the link."], ["Or from your Place ID", "Find your Place ID with Google’s Place ID Finder, paste it here, and we build the direct review link."], ["Test it", "Open the link on your phone before sharing it."]] },
      ],
    },
    {
      id: "how-the-review-kit-works",
      title: "What’s in the review kit?",
      blocks: [
        { cards: [["Direct review link", "The link that opens your review box."], ["QR code", "High-resolution PNG and SVG, for counters, receipts, cards and signs."], ["SMS and WhatsApp", "Short messages with the link, personalised with the customer’s name."], ["Email", "A subject line and a friendly, short email."], ["What to say in person", "A natural script for the moment a customer is happiest."], ["One reminder", "A polite follow-up for customers who didn’t respond."]] },
      ],
    },
    {
      id: "when-to-ask-for-reviews",
      title: "When to ask for a review",
      blocks: [
        { list: ["Right after a good result: the job’s finished, the appointment went well, the order arrived.", "Within 24 hours, while the experience is fresh.", "In the channel the customer already uses with you.", "Once, with one gentle reminder at most."] },
      ],
    },
    {
      id: "review-request-message-tips",
      title: "How to write a review request that works",
      blocks: [
        { list: ["Use their name and mention what you did for them.", "Keep it short; the link should be the only thing to do.", "Say why it matters: reviews help local people find a business they can trust.", "Don’t tell them what to write or how many stars to give."] },
      ],
    },
    {
      id: "google-review-rules",
      title: "Google’s rules on asking for reviews",
      blocks: [
        { p: "Google’s policies don’t allow businesses to offer money, discounts or gifts for reviews, to discourage negative reviews, or to ask only customers they expect to be happy (often called review gating). Reviews written by staff or owners aren’t allowed either." },
        { p: "In the US, the FTC’s 2024 rule on fake reviews also bans buying fake reviews and offering incentives tied to positive reviews. Other countries have similar consumer protection rules. Ask every customer the same honest way." },
        { note: "This is general information, not legal advice. Check the current Google policies and the rules where you trade." },
      ],
    },
    {
      id: "using-your-review-qr-code",
      title: "Where to put your review QR code",
      blocks: [
        { list: ["The counter or reception desk.", "Receipts, invoices and order confirmations.", "Thank-you cards in deliveries.", "Table tents in restaurants and cafés.", "A sticker on your van, toolbox or business card."] },
      ],
    },
    {
      id: "reviews-and-ai-search",
      title: "Why reviews matter for AI search",
      blocks: [
        { p: `When customers ask ChatGPT or Google’s AI for a local recommendation, answers often mention ratings and what reviewers say. More recent, detailed reviews give AI more to work with. See whether AI recommends you now with the ${LINKS.geo}.` },
      ],
    },
    {
      id: "reply-to-every-review",
      title: "Then reply to every review",
      blocks: [
        { p: `Replies show customers, and anyone reading your profile, that you listen. Draft calm, specific replies with the ${LINKS.reviewReply}, and see how many reviews you need for your target rating with the [review rating calculator](/review-rating-calculator).` },
        { cta: "Make my review kit" },
      ],
    },
    {
      id: "how-visibloom-helps-reviews",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Review-built website", "A free site built from your real reviews, structured so AI can quote it."], ["Reply drafts", "Replies drafted for new reviews, for you to approve."], ["AI visibility tracking", "See whether more reviews get you recommended more often."], ["Ranked fix list", "Reviews, listings, content and technical fixes by impact."]] },
      ],
    },
  ],
  faqId: "review-request-faq",
  faq: [
    ["Is the Google review link generator free?", "Yes. It runs in your browser, with no signup and nothing sent to us."],
    ["What is a Google Place ID?", "A unique ID Google gives every business location. You can find yours with Google’s Place ID Finder."],
    ["Can I use the review link from my Business Profile instead?", "Yes. Paste the link from “Ask for reviews” and we’ll make the QR code and messages with it."],
    ["Can I offer a discount for a review?", "No. Google’s policies don’t allow incentives for reviews, and in the US the FTC’s rule bans incentives tied to positive reviews."],
    ["Can I only ask happy customers?", "No. Selectively asking customers you expect to leave positive reviews breaks Google’s policies. Ask everyone the same way."],
    ["How often should I send a reminder?", "Once at most, a few days later, and only to people who haven’t responded."],
    ["Is the QR code good enough to print?", "Yes. Download the SVG for print at any size, or the 1024px PNG."],
    ["Does the QR code expire?", "No. It contains your review link directly; it works as long as the link does."],
  ],
  final: { title: "Turn happy customers into reviews", lead: "A direct review link, a QR code and messages ready to send, in seconds and free." },
};

export const ratingCalc: ToolPage = {
  slug: "review-rating-calculator",
  kind: "utility",
  badge: "★",
  name: "star rating",
  label: "Google Review Rating Calculator",
  h1: ["Google Review", "Rating Calculator"],
  source: "rating-calculator",
  title: "Review Rating Calculator: Reviews Needed for 4.5★",
  description:
    "Free review rating calculator. See how many 5-star reviews you need to reach 4.5, 4.8 or any target on Google, and what one bad review does to your rating.",
  keywords: ["review rating calculator", "how many 5 star reviews do I need", "Google rating calculator", "star rating calculator", "how to raise Google rating", "reviews needed to reach 4.5", "average rating calculator", "Google review average", "1 star review impact", "improve star rating"],
  lead: "Find out how many new 5-star reviews it takes to reach your target rating on Google or any review site, and how much one bad review moves the number.",
  takeaways: [
    "The more reviews you have, the more new reviews it takes to move your rating, in both directions.",
    "Google shows ratings to one decimal place, so without your star breakdown the answer is a range.",
    "Going from 4.8 to 4.9 often takes far more reviews than going from 4.3 to 4.4.",
    "A steady flow of honest reviews beats a one-off push, and it keeps your rating recent.",
  ],
  heroChecks: ["How many new reviews you need for any target", "Exact answer from your star breakdown, or a range from your rating", "What one 1★ or 5★ review does to your number"],
  formTitle: "Calculate reviews needed",
  formLead: "Your rating, review count and target. Runs in your browser.",
  sections: [
    {
      id: "how-many-reviews-do-i-need",
      title: "How many 5-star reviews do you need?",
      blocks: [
        { p: "It depends on two numbers: your current average and how many reviews you already have. The formula is simple: new reviews needed = (target × current count − current total stars) ÷ (5 − target). The calculator does it for you, and accounts for Google showing only one decimal place." },
      ],
    },
    {
      id: "rating-calculator-example",
      title: "A worked example",
      blocks: [
        { p: "A business with 57 reviews and a shown rating of 4.3 wants to show 4.6. To show 4.6, its average needs to reach 4.55. Its exact average could be anywhere from 4.25 to just under 4.35, so it needs between 26 and 38 new 5-star reviews. With its star breakdown, the calculator gives the exact number." },
        { note: "This example is illustrative: the numbers are made up to show the maths." },
      ],
    },
    {
      id: "why-the-answer-is-a-range",
      title: "Why is the answer a range?",
      blocks: [
        { p: "Google shows ratings rounded to one decimal place. A 4.3 could be a true average of 4.26 or 4.34, and with many reviews that small difference changes how many you need. Enter how many reviews you have at each star level to get one exact number." },
      ],
    },
    {
      id: "impact-of-a-bad-review",
      title: "What does one bad review do?",
      blocks: [
        { p: "With few reviews, one 1-star review can drop your shown rating noticeably; with hundreds, it barely moves. The calculator shows the effect of one 1★ and one 5★ review on your current rating." },
        { p: `What matters more than the number is your reply. Use the ${LINKS.reviewReply} to write a calm, helpful one.` },
      ],
    },
    {
      id: "how-to-raise-your-rating",
      title: "How to raise your rating the right way",
      blocks: [
        { list: ["Ask every customer, soon after a good experience, with a direct review link.", "Fix the issues bad reviews mention; it’s the only lasting way to change the average.", "Reply to every review.", "Never buy reviews, offer incentives or only ask happy customers: it breaks Google’s policies and, in many countries, the law."] },
        { p: "Get your direct link, QR code and messages with the [review request kit](/review-request-generator)." },
      ],
    },
    {
      id: "does-rating-matter-for-ai",
      title: "Does your rating matter for AI recommendations?",
      blocks: [
        { p: `AI assistants often mention ratings and review themes when recommending local businesses, and many customers filter by rating. No AI company publishes a rating threshold, so focus on steady, genuine reviews, then check whether AI names you with the ${LINKS.geo}.` },
        { cta: "Calculate my reviews needed" },
      ],
    },
    {
      id: "how-visibloom-helps-ratings",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["Review-built website", "A free site built from your real reviews."], ["Reply drafts", "Calm, specific replies drafted for you to approve."], ["AI visibility tracking", "See how reviews and fixes change whether AI recommends you."], ["Ranked fix list", "What to fix first, by impact."]] },
      ],
    },
  ],
  faqId: "rating-calculator-faq",
  faq: [
    ["How many 5-star reviews do I need to get to 4.5?", "It depends on your current rating and review count. Enter both and the calculator gives the number, or a range if you don’t know your star breakdown."],
    ["How is a Google rating calculated?", "Broadly, it’s the average of your star ratings, shown to one decimal place. Google may filter some reviews, so the shown number can differ slightly from your own count."],
    ["Can I reach a 5.0 rating?", "Only if every review is 5 stars, or nearly every one. With an existing lower review, reaching a shown 5.0 can take a very large number of 5-star reviews."],
    ["How much does one 1-star review hurt?", "It depends on how many reviews you have. The calculator shows the exact effect on your rating."],
    ["Can I get bad reviews removed?", "Only reviews that break Google’s policies, such as spam or off-topic content. You can flag them; honest negative reviews stay."],
    ["Does this work for Yelp, Facebook or Trustpilot?", "Yes, for any site that averages star ratings, though each may round or filter differently."],
    ["Is my data sent anywhere?", "No. The calculator runs in your browser."],
    ["Why does the answer change if I enter my star breakdown?", "Because it removes the rounding: we then know your exact average instead of a range."],
  ],
  final: { title: "Know exactly what it takes", lead: "How many reviews you need for any target rating, in seconds, free." },
};
