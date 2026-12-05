import { LINKS } from "../shared";
import type { ToolPage } from "../types";

// Free AI writers, part A: review replies, Google Business Profile
// descriptions, About copy.

export const reviewReply: ToolPage = {
  slug: "review-reply-generator",
  kind: "utility",
  badge: "★",
  name: "review replies",
  label: "Review Reply Generator",
  h1: ["Review Reply", "Generator"],
  source: "review-reply-generator",
  title: "Review Reply Generator: Free AI Replies to Reviews",
  description:
    "Free AI review reply generator. Paste a Google, Yelp or Facebook review and get 3 thoughtful replies, for positive and negative reviews, in your tone. No signup.",
  keywords: ["review reply generator", "respond to Google reviews", "reply to negative review", "AI review response generator", "how to respond to a bad review", "Google review response examples", "thank you for your review reply", "Yelp review response", "review response templates", "reply to reviews AI"],
  lead: "Paste any review and get three replies that sound like you: specific, calm with criticism, warm with praise, and never making promises you can’t keep.",
  takeaways: [
    "Reply to every review, good and bad: replies show customers, and the AI tools that read reviews, that the business is active and cares.",
    "Mention specifics from the review so the reply doesn’t read like a template.",
    "With negative reviews, acknowledge, don’t argue, keep private details private and move the conversation offline.",
    "Never offer incentives for reviews or ask someone to change their rating.",
  ],
  heroChecks: ["3 replies per review, in your chosen tone", "Handles 1-star complaints as well as 5-star praise", "Never invents facts, refunds or admissions"],
  formTitle: "Write a reply to a review",
  formLead: "Paste the review. Replies in about 15 seconds.",
  sections: [
    {
      id: "what-is-a-review-reply-generator",
      title: "What is a review reply generator?",
      blocks: [
        { p: "A review reply generator drafts responses to customer reviews for you. Paste the review, pick a tone, and you get three versions to choose from and edit. It works for Google, Yelp, Facebook, Tripadvisor and any other platform." },
        { p: "Visibloom’s generator responds to what the customer actually said, keeps negative replies calm and professional, and only mentions facts you give it." },
      ],
    },
    {
      id: "why-replying-to-reviews-matters",
      title: "Why replying to reviews matters in 2026",
      blocks: [
        { list: ["Customers read replies. A thoughtful response to a complaint can win more trust than the complaint loses.", "Google says responding to reviews shows you value customers, and recommends it.", "AI assistants summarise what reviews say about a business. Fresh, answered reviews are part of the picture they read.", "Replies are a chance to add context: what you fixed, what you offer, who to contact."] },
      ],
    },
    {
      id: "how-to-respond-to-negative-reviews",
      title: "How to respond to a negative review",
      blocks: [
        { steps: [["Pause", "Don’t reply angry. A reply is permanent and public."], ["Thank and acknowledge", "Thank them for the feedback and acknowledge their experience without arguing about details."], ["Address the specific issue", "Show you read it. If you’ve fixed something, say what."], ["Take it offline", "Give a direct contact so the conversation continues privately."], ["Keep it short", "Three to five sentences. Long defences look worse."]] },
        { note: "Never share private details (appointments, medical, legal or account information) in a public reply, even if the reviewer did." },
      ],
    },
    {
      id: "how-to-respond-to-positive-reviews",
      title: "How to respond to a positive review",
      blocks: [
        { list: ["Use their first name if they gave one.", "Pick up a specific detail they mentioned: the person who helped, the dish, the speed.", "Keep it genuine; skip the copy-paste “Thanks for your business!”.", "Invite them back, or mention a related service only if it’s natural."] },
      ],
    },
    {
      id: "review-reply-examples",
      title: "Review reply examples",
      blocks: [
        { cards: [["5 stars, specific praise", "“Thanks so much, Priya! We’re glad Marco could fit you in the same afternoon and that the crown feels right. See you at your check-up in the spring.”"], ["3 stars, mixed", "“Thank you for the honest feedback, Tom. We’re glad the repair held up, and you’re right that the wait was too long. We’ve added a second technician on Saturdays to fix that.”"], ["1 star, complaint", "“We’re sorry your visit didn’t go as it should have, Dana. We’d like to understand what happened and put it right. Please call our office manager directly on [phone].”"], ["Short review, no text", "“Thank you for the five stars! We really appreciate you taking the time.”"]] },
      ],
    },
    {
      id: "how-the-review-reply-generator-works",
      title: "How does the review reply generator work?",
      blocks: [
        { steps: [["Paste the review", "Add the star rating and the reviewer’s first name if you know it."], ["Choose a tone", "Warm and friendly, professional, or short and simple."], ["Add context (optional)", "Something true you want to mention, like a change you’ve made."], ["Get three replies", "Written by Claude, Anthropic’s AI model, following the rules on this page."], ["Edit and post", "Make it yours, then post it on the platform."]] },
      ],
    },
    {
      id: "review-reply-dos-and-donts",
      title: "Review reply do’s and don’ts",
      blocks: [
        { table: { head: ["Do", "Don’t"], rows: [["Reply within a day or two", "Leave reviews unanswered for months"], ["Mention specifics", "Paste the same reply on every review"], ["Stay calm with criticism", "Argue, blame or accuse the reviewer"], ["Move problems offline", "Share private details publicly"], ["Thank every reviewer", "Offer discounts in exchange for reviews or edits"]] } },
      ],
    },
    {
      id: "fake-or-unfair-reviews",
      title: "What about fake or unfair reviews?",
      blocks: [
        { p: "If a review breaks the platform’s policies (spam, conflict of interest, offensive content, not a real customer), report it through the platform. Reply briefly and calmly in the meantime, for example: “We have no record of this visit. Please contact us at [email] so we can look into it.” Readers judge the reply as much as the review." },
      ],
    },
    {
      id: "reviews-and-ai-visibility",
      title: "Reviews, replies and AI visibility",
      blocks: [
        { p: `When AI assistants recommend local businesses, they lean heavily on reviews: how many, how recent and what they say. A steady flow of reviews and replies is one of the strongest signals you control. Ask for more with the [review request kit](/review-request-generator) and see if AI recommends you with the ${LINKS.brand}.` },
      ],
    },
    {
      id: "how-many-reviews-do-you-need",
      title: "How many reviews do you need?",
      blocks: [
        { p: "There’s no magic number, but compared with competitors matters. Work out how many 5-star reviews you’d need to reach a target rating with the [review rating calculator](/review-rating-calculator)." },
      ],
    },
    {
      id: "is-it-ok-to-use-ai-for-review-replies",
      title: "Is it OK to use AI for review replies?",
      blocks: [
        { p: "Yes, as a drafting help. Always read and edit before posting: you know the customer and the situation, and a reply that’s accurate and personal matters more than one that’s polished. Never post a reply that promises something you won’t do." },
        { cta: "Write a review reply" },
      ],
    },
    {
      id: "how-visibloom-helps-reviews",
      title: "How Visibloom helps with reviews",
      blocks: [
        { cards: [["Reply drafts every week", "Visibloom drafts replies to your new reviews, ready to copy and post."], ["AI visibility tracking", "See whether reviews are helping you get recommended on ChatGPT, Gemini, Perplexity and Google’s AI."], ["A review-built website", "Your best reviews turned into a fast, structured site AI can quote."], ["Ranked fix list", "Reviews, listings, content and site issues, in order of impact."]] },
      ],
    },
  ],
  faqId: "review-reply-generator-faq",
  faq: [
    ["Is the review reply generator free?", "Yes, with no signup. There’s a small hourly limit because each reply uses an AI model."],
    ["Does it work for Google, Yelp and Facebook reviews?", "Yes. Paste a review from any platform."],
    ["How do I respond to a 1-star review?", "Thank them, acknowledge the experience without arguing, mention any fix, and give a direct contact to continue privately. Keep it short."],
    ["Should I reply to every review?", "Yes, ideally, including short 5-star ones. It shows you’re attentive."],
    ["Will the replies admit fault or offer refunds?", "No. The generator never admits legal fault or offers compensation unless you tell it to."],
    ["Can I reply to reviews in other languages?", "Paste the review in its language; the reply is usually written in the same language. Check it before posting."],
    ["How fast should I reply to a review?", "Within one or two days is a good habit, faster for complaints."],
    ["Do review replies help SEO?", "They show activity and care, which customers and platforms value. The reviews themselves matter most for visibility."],
  ],
  final: { title: "Reply to every review, well", lead: "Three thoughtful replies to any review in seconds, ready to edit and post." },
};

export const gbpDescription: ToolPage = {
  slug: "google-business-profile-description-generator",
  kind: "utility",
  badge: "G",
  name: "Google Business Profile",
  label: "Google Business Profile Description Generator",
  h1: ["Google Business Profile", "Description Generator"],
  source: "gbp-description-generator",
  title: "Google Business Profile Description Generator (Free)",
  description:
    "Free Google Business Profile description generator. Get 3 descriptions under 750 characters that follow Google’s rules: no links, no phone numbers, no promos.",
  keywords: ["Google Business Profile description generator", "GBP description", "Google My Business description", "business description generator", "Google business description examples", "GMB description ideas", "750 character business description", "Google Business Profile optimization", "local business description", "from the business description"],
  lead: "Write the “from the business” description on your Google Business Profile in seconds: three versions under 750 characters that say what you do, where, and for whom.",
  takeaways: [
    "Your Google Business Profile description can be up to 750 characters; the first 250 or so matter most.",
    "Google doesn’t allow links, phone numbers, promotions or misleading content in the description.",
    "Say what you do, where and for whom in the first sentence, then services and what makes you different.",
    "Keep the description consistent with your website and other listings: AI tools compare them.",
  ],
  heroChecks: ["3 descriptions, each under Google’s 750-character limit", "Follows Google’s rules: no links, phone numbers or offers", "Uses only your facts, never invented claims"],
  formTitle: "Write your Google Business Profile description",
  formLead: "A few details about your business. Results in about 15 seconds.",
  sections: [
    {
      id: "what-is-a-google-business-profile-description",
      title: "What is the Google Business Profile description?",
      blocks: [
        { p: "It’s the “From the business” text on your Google Business Profile (formerly Google My Business), shown on Google Search and Maps. You write it yourself, in up to 750 characters, to describe what you do, who you serve and what makes you different." },
      ],
    },
    {
      id: "why-your-gbp-description-matters",
      title: "Why your description matters",
      blocks: [
        { list: ["It’s one of the few places on your profile where you choose every word.", "It helps customers decide between you and the business next to you on the map.", "It’s another consistent statement of who you are, which helps Google and AI assistants describe you correctly."] },
        { note: "Google has said the description isn’t a direct ranking factor for local results. Write it for customers, not keywords." },
      ],
    },
    {
      id: "google-business-description-rules",
      title: "Google’s rules for business descriptions",
      blocks: [
        { table: { head: ["Not allowed", "Why"], rows: [["URLs or links", "Google removes them"], ["Phone numbers", "Your phone has its own field"], ["Promotions, discounts, prices as offers", "Use Posts or Offers instead"], ["ALL CAPS, gimmicky characters", "Treated as spam"], ["Misleading or irrelevant content", "Can get the description removed"], ["Content about other businesses", "The description is about you"]] } },
        { p: "The generator follows these rules for you." },
      ],
    },
    {
      id: "how-to-write-a-google-business-description",
      title: "How to write a great description",
      blocks: [
        { steps: [["Lead with the essentials", "What you do and where: “Family dentist in South Austin offering same-day emergency care.”"], ["List your main services", "In customers’ words, not jargon."], ["Say who you serve", "Families, landlords, small businesses, nervous patients."], ["Add what’s different", "Hours, experience, languages, specialisms, only if true."], ["End with a plain next step", "“Book online or call us to arrange a visit.”"]] },
      ],
    },
    {
      id: "google-business-description-examples",
      title: "Google Business Profile description examples",
      blocks: [
        { cards: [["Dentist", "“Northside Dental is a family and emergency dentist in North Austin. We offer check-ups, cleanings, fillings, whitening and Invisalign, with same-day appointments for dental emergencies…”"], ["Plumber", "“Acme Plumbing is a licensed plumbing company serving Austin and Round Rock. We repair leaks, burst pipes, water heaters and drains for homeowners and landlords, with 24/7 emergency call-outs…”"], ["Restaurant", "“Casa Verde is a family-run Mexican restaurant in East Austin serving Oaxacan dishes made from scratch, with vegetarian options, a patio and space for groups…”"]] },
      ],
    },
    {
      id: "how-the-gbp-description-generator-works",
      title: "How does the generator work?",
      blocks: [
        { steps: [["Your details", "Name, what you do, city, who you serve, main services and facts."], ["Three angles", "Claude writes three versions with different emphasis, each under 750 characters."], ["Character count", "Each version shows its length so you know it fits."], ["Copy and paste", "Into your profile under Edit profile → Business information → Description."]] },
      ],
    },
    {
      id: "where-to-edit-google-business-description",
      title: "Where to edit your description",
      blocks: [
        { p: "Search for your business on Google while signed in to the account that manages it, choose Edit profile, then Business information, and find Description. Changes can take a few days to appear while Google reviews them." },
      ],
    },
    {
      id: "keywords-in-gbp-description",
      title: "Should you add keywords to your description?",
      blocks: [
        { p: "Naturally, yes: say what you do in the words customers use. Repeating keywords or city names doesn’t help and reads badly. Also keep your business name exactly as it is in real life; adding keywords to the name breaks Google’s guidelines." },
      ],
    },
    {
      id: "gbp-description-and-ai-search",
      title: "Your profile and AI search",
      blocks: [
        { p: `Gemini and Google’s AI Overviews draw on Google’s own data, including your profile, reviews and website. Other assistants read the same facts where they’re repeated across the web. A clear, consistent description supports all of them. See how Gemini treats you with the ${LINKS.gemini}.` },
      ],
    },
    {
      id: "complete-your-google-business-profile",
      title: "Beyond the description: complete your profile",
      blocks: [
        { list: ["Primary and secondary categories that match what you do.", "Accurate hours, including holiday hours.", "Services and products with short descriptions.", "Real photos of your work, team and premises.", "Regular replies to reviews. Draft them with the [review reply generator](/review-reply-generator)."] },
        { cta: "Write my description" },
      ],
    },
    {
      id: "how-visibloom-helps-gbp",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["AI visibility tracking", "Your visibility across Google’s AI and four other AI platforms, weekly."], ["Consistency checks", "We flag when your website and Google profile disagree."], ["Review reply drafts", "Ready-to-post replies to new reviews."], ["Pages written for you", "Service and location pages aimed at the questions you’re missing."]] },
      ],
    },
  ],
  faqId: "gbp-description-generator-faq",
  faq: [
    ["How long can a Google Business Profile description be?", "Up to 750 characters. Each version we write shows its count."],
    ["Can I put my website or phone number in the description?", "No. Google doesn’t allow links or phone numbers there; they have their own fields."],
    ["Does the description help my Google ranking?", "Google has said it isn’t a direct local ranking factor. It helps customers choose you and keeps your facts consistent."],
    ["Can I mention discounts or offers?", "No. Use Google Posts or Offers for promotions."],
    ["How long does a description change take to show?", "Usually a few days while Google reviews it."],
    ["Is this generator free?", "Yes, no signup, with a small hourly limit."],
    ["Should I include my city?", "Yes, once, naturally, in the first sentence."],
    ["Will it make up facts about my business?", "No. It only uses what you enter; missing details become [placeholders]."],
  ],
  final: { title: "Describe your business the way customers search", lead: "Three Google Business Profile descriptions that follow Google’s rules, in seconds." },
};

export const aboutUs: ToolPage = {
  slug: "about-us-generator",
  kind: "utility",
  badge: "Aa",
  name: "About us",
  label: "About Us Page Generator",
  h1: ["About Us Page", "Generator"],
  source: "about-us-generator",
  title: "About Us Page Generator: Copy AI Can Understand",
  description:
    "Free About Us generator. Get a one-sentence business definition AI can repeat, a short bio and a full About page in Markdown, written only from your real facts.",
  keywords: ["about us generator", "about us page generator", "company description generator", "business bio generator", "about us page examples", "about page for small business", "entity description", "brand description for AI", "write an about us page", "about us template"],
  lead: "Write an About page that customers trust and AI assistants can understand: a one-sentence definition of your business, a short bio and a full page, all from your real facts.",
  takeaways: [
    "AI assistants describe businesses in a sentence or two; give them a clear one to repeat.",
    "A good About page says who you are, what you do, where, for whom and why customers choose you, in plain words.",
    "Use the same name, category and location wording everywhere you’re listed.",
    "Real people, dates and specifics build trust; vague claims don’t.",
  ],
  heroChecks: ["A one-sentence definition for AI to repeat", "A 40–60 word bio for directories and social profiles", "A full About page, from your facts only"],
  formTitle: "Write your About copy",
  formLead: "Tell us the basics. About 20 seconds.",
  sections: [
    {
      id: "what-is-an-about-us-generator",
      title: "What is an About Us page generator?",
      blocks: [
        { p: "It turns a few facts about your business into ready-to-use About copy. Visibloom’s version is written for two readers: customers deciding whether to trust you, and AI assistants trying to work out exactly what your business is." },
      ],
    },
    {
      id: "why-about-pages-matter-for-ai",
      title: "Why your About page matters for AI search",
      blocks: [
        { p: "When ChatGPT or Gemini mentions a business, it usually describes it in one line: “a family-run plumbing company in Austin”. That line comes from how the web describes you. A clear, consistent definition on your own site, repeated on your listings, makes it more likely AI gets you right." },
        { p: "Search engines and AI systems think in entities: a named thing with a type, a location and relationships. Your About page is where you define that entity in your own words." },
      ],
    },
    {
      id: "entity-description-explained",
      title: "The one-sentence entity description",
      blocks: [
        { p: "This is the most important line you’ll write: name, what it is, where, and for whom. For example: “Northside Dental is a family and emergency dental practice in North Austin, Texas, serving children and adults since 2009.”" },
        { list: ["Use it as the first sentence of your About page.", "Use it, or close to it, on your Google profile, social bios and directories.", "Put the same facts in your schema markup with the [schema markup generator](/schema-markup-generator)."] },
      ],
    },
    {
      id: "what-to-include-on-an-about-page",
      title: "What to include on an About page",
      blocks: [
        { list: ["Who you are: founders, team, how long you’ve been in business.", "What you do: services in customers’ words.", "Who you help: the customers and situations you’re best for.", "How you work: your process, standards, guarantees you actually offer.", "Where you work: city, neighbourhoods, service area.", "Why customers choose you: specifics, ideally backed by reviews."] },
      ],
    },
    {
      id: "about-us-page-examples",
      title: "About page examples by type of business",
      blocks: [
        { cards: [["Trades", "Lead with licences, areas covered and response times; show the people who’ll turn up."], ["Healthcare", "Lead with qualifications, specialisms and who you treat; keep the tone reassuring."], ["Restaurants", "Lead with the food and the story; add the practical details people look for."], ["Professional services", "Lead with who you help and the problems you solve; add credentials and experience."]] },
      ],
    },
    {
      id: "how-the-about-us-generator-works",
      title: "How does the generator work?",
      blocks: [
        { steps: [["Your facts", "Name, what you do, city, year founded, key people, services, customers and anything distinctive."], ["Three outputs", "Claude writes the entity sentence, a short bio and a 300–500 word About page in Markdown."], ["Placeholders, not inventions", "Anything you didn’t give us is a [placeholder] to fill in."], ["Copy or download", "Paste into your site or CMS."]] },
      ],
    },
    {
      id: "about-page-mistakes",
      title: "About page mistakes to avoid",
      blocks: [
        { list: ["Opening with a vague mission statement instead of what you do.", "Claims like “the best in town” with no proof.", "A different business name or category from your Google profile.", "No people, no dates, no place: nothing a reader can trust.", "Hiding the page or making it hard to find."] },
      ],
    },
    {
      id: "about-page-and-eeat",
      title: "About pages and trust signals (E-E-A-T)",
      blocks: [
        { p: "Google’s quality guidelines talk about experience, expertise, authoritativeness and trust. For a small business, that mostly means showing who’s behind it, what qualifies you and what customers say. Your About page is the natural home for that." },
      ],
    },
    {
      id: "check-how-ai-describes-you",
      title: "Check how AI describes your business today",
      blocks: [
        { p: `Before and after updating your About page, see what ChatGPT says about you with the ${LINKS.brand}. If it gets details wrong, consistent copy across your site and listings is the fix.` },
        { cta: "Write my About copy" },
      ],
    },
    {
      id: "how-visibloom-helps-about",
      title: "How Visibloom helps",
      blocks: [
        { cards: [["AI visibility tracking", "How ChatGPT, Gemini, Perplexity, Claude and Google’s AI describe and recommend you, weekly."], ["Consistency checks", "Flags where your details differ across your site and profile."], ["Pages written for you", "Service, location and FAQ pages aimed at the questions you’re missing."], ["A review-built website", "A structured site from your real reviews, with a clear About section."]] },
      ],
    },
  ],
  faqId: "about-us-generator-faq",
  faq: [
    ["Is the About Us generator free?", "Yes, with no signup and a small hourly limit."],
    ["How long should an About page be?", "300 to 500 words is enough for most small businesses, as long as it covers who, what, where, for whom and why."],
    ["What is an entity description?", "One factual sentence that defines your business: name, what it is, where and for whom. It’s what you want AI to repeat."],
    ["Will it invent a history for my business?", "No. It uses only the facts you give; missing details become [placeholders]."],
    ["Does an About page help SEO?", "It supports trust and helps search engines and AI understand your business. It rarely ranks on its own."],
    ["Can I use the short bio on social media?", "Yes. It’s written for directory listings and social bios."],
    ["Should my About page mention my city?", "Yes, plainly, and match how your Google profile names your location."],
    ["What format is the About page in?", "Markdown, which pastes cleanly into most site builders and converts easily to HTML."],
  ],
  final: { title: "Tell customers and AI exactly who you are", lead: "A clear definition, a short bio and a full About page, from your facts, in seconds." },
};
