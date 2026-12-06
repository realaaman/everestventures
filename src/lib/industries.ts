// Industry landing pages (visibloom.ai/for/<slug>). Every page has its own
// advice for that trade. No statistics here: only what the owner can check.
export const INDUSTRY_UPDATED = "2026-12-06";

export type Industry = {
  slug: string;
  name: string; // plural, lowercase in copy: "plumbers"
  singular: string;
  intro: string;
  asks: string[]; // what customers type into AI, with the city left as [city]
  helps: string[]; // what actually helps this trade show up
  faq: [string, string][];
};

const timing = "No one can guarantee a date. Listing and website fixes can show within weeks; reviews and mentions build over months.";

export const INDUSTRIES: Industry[] = [
  {
    slug: "plumbers",
    name: "plumbers",
    singular: "plumber",
    intro: "When a pipe bursts at night, the customer asks an AI for a plumber who can come now. Visibloom shows whether ChatGPT, Gemini, Perplexity and Google’s AI name your business for that question, and builds the pages that answer it.",
    asks: ["emergency plumber near me", "who fixes a burst pipe in [city] tonight", "plumber for water heater replacement in [city]"],
    helps: [
      "A page for each job customers search for (water heater, drain cleaning, leak repair, repiping), each naming the city you actually serve.",
      "Your emergency hours written out on the page and on your Google profile, so an AI can say whether you’re open now.",
      "Photos of finished jobs with the city and job type in the caption, and reviews that name the job.",
    ],
    faq: [
      ["How long until ChatGPT recommends my plumbing business?", timing],
      ["Do I need a page for every town I work in?", "Only for towns you truly serve. A page for a town you don’t work in doesn’t help customers, and Google treats thin pages like that as low quality."],
      ["Which AI tools does Visibloom check for plumbers?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a customer in your city would ask."],
    ],
  },
  {
    slug: "dentists",
    name: "dentists",
    singular: "dentist",
    intro: "Patients ask AI for a dentist who is taking new patients, takes their insurance, or can see them this week. Visibloom checks those answers across six AI tools and builds the pages that make your practice easy to recommend.",
    asks: ["dentist accepting new patients near me", "dentist who takes [insurance] in [city]", "emergency dentist open weekends in [city]"],
    helps: [
      "A plain statement of whether you’re accepting new patients, and the insurance plans you take, on the homepage and on your Google profile.",
      "One page per treatment (cleanings, Invisalign, root canals, crowns), with the city and what a visit involves.",
      "Dentist and hygienist bios with credentials, so the people in the chair are clear to both customers and AI.",
    ],
    faq: [
      ["Can AI tell patients which insurance I accept?", "Only if your site says so in text. Put your list of accepted plans in plain words on your site, not only inside an image or a PDF."],
      ["Do I need one page per city if I have several offices?", "Yes, one page per office, with its own address, hours and team. Don’t copy one page and swap the city name."],
      ["Which AI tools does Visibloom check for dentists?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a patient in your city would ask."],
    ],
  },
  {
    slug: "roofers",
    name: "roofers",
    singular: "roofer",
    intro: "After a storm, homeowners ask AI who can inspect a roof and handle an insurance claim. Visibloom shows whether AI names your roofing company for those questions and builds the pages that answer them.",
    asks: ["roof repair near me", "roof replacement cost in [city]", "storm damage roofer in [city]"],
    helps: [
      "A storm damage and insurance claim page that explains the inspection and the steps, written for a worried homeowner.",
      "Your license and insurance details stated on the site, in text.",
      "Project photos with the city and roof type in each caption, and reviews that mention the job and the crew.",
    ],
    faq: [
      ["Should I list prices on my site?", "Only if you’re comfortable with a range. Customers ask AI for costs, and a site that says ‘we don’t publish prices’ with no detail gives AI little to quote."],
      ["How long until my roofing company shows up?", timing],
      ["Which AI tools does Visibloom check for roofers?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a homeowner in your city would ask."],
    ],
  },
  {
    slug: "lawyers",
    name: "lawyers",
    singular: "lawyer",
    intro: "People ask AI for a lawyer for a specific problem in their city. Visibloom shows whether AI names your firm for those questions and builds the practice-area pages that answer them, within your state’s advertising rules.",
    asks: ["personal injury lawyer in [city]", "free consultation divorce lawyer in [city]", "who handles small business contracts in [city]"],
    helps: [
      "One page per practice area, written in plain language about what the client can expect, with the city you practice in.",
      "Attorney bios with bar admissions and the courts you appear in, stated in text.",
      "Reviews from past clients on your Google profile, and consistent listings in your state bar directory.",
    ],
    faq: [
      ["Are there rules on what a law firm can say online?", "Yes. Advertising and client-communication rules vary by state. Check your state bar’s rules before publishing claims about results or fees. Visibloom does not write legal claims for you."],
      ["Can I promise results?", "Don’t. Results claims are restricted in most states, and AI tools repeat what your site says."],
      ["Which AI tools does Visibloom check for lawyers?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a client in your city would ask."],
    ],
  },
  {
    slug: "hvac",
    name: "HVAC companies",
    singular: "HVAC company",
    intro: "AC breaks in July and the furnace fails in January, and customers ask AI who can come today. Visibloom shows whether AI recommends your HVAC company for those seasonal questions and builds the pages that answer them.",
    asks: ["AC repair near me", "furnace replacement in [city]", "same day AC repair in [city]"],
    helps: [
      "Seasonal service pages: AC repair and installs for summer, furnace repair and heat pumps for winter, each with the city.",
      "Your service area listed by city on the site and on your Google profile.",
      "Financing or maintenance plan details, but only the ones you actually offer, written in plain text.",
    ],
    faq: [
      ["Does the season change what AI recommends?", "The questions do. Customers ask about AC in summer and heat in winter, so seasonal pages get the questions when they’re being asked."],
      ["How long until my HVAC company shows up?", timing],
      ["Which AI tools does Visibloom check for HVAC?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a homeowner in your city would ask."],
    ],
  },
  {
    slug: "electricians",
    name: "electricians",
    singular: "electrician",
    intro: "Customers ask AI for a licensed electrician for a panel upgrade, an EV charger or a fault that needs fixing today. Visibloom shows whether AI names your electrical business and builds the job pages that answer those questions.",
    asks: ["licensed electrician near me for panel upgrade", "EV charger installation in [city]", "electrician same day in [city]"],
    helps: [
      "A page for each job customers search for (panel upgrade, EV charger install, outlet and lighting repair), with the city.",
      "Your license number shown on the site, in text, so it can be checked.",
      "Photos of finished panels and installs, captioned with the job and the city.",
    ],
    faq: [
      ["Should I show my license number?", "Yes, in text on the site and on your Google profile. It gives customers and AI something specific to confirm."],
      ["How long until my electrical business shows up?", timing],
      ["Which AI tools does Visibloom check for electricians?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a customer in your city would ask."],
    ],
  },
  {
    slug: "veterinarians",
    name: "veterinary clinics",
    singular: "veterinarian",
    intro: "Pet owners ask AI for a vet who is taking new patients, or an emergency clinic that’s open now. Visibloom shows whether AI names your clinic for those questions and builds the pages that answer them.",
    asks: ["vet accepting new patients near me", "emergency vet open now in [city]", "vet for senior dogs in [city]"],
    helps: [
      "Your hours written out, including after-hours and emergency arrangements, on the site and on your Google profile.",
      "A list of services by pet type (dogs, cats, exotics), with the city.",
      "Staff bios with credentials, and reviews from pet owners that name the visit.",
    ],
    faq: [
      ["Should I say if I’m accepting new patients?", "Yes, in plain text on the homepage. It’s one of the first things a pet owner asks AI."],
      ["Do I need separate pages for emergency care?", "If you offer it, yes. An emergency page with hours and what to do helps both customers and AI."],
      ["Which AI tools does Visibloom check for vets?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a pet owner in your city would ask."],
    ],
  },
  {
    slug: "chiropractors",
    name: "chiropractors",
    singular: "chiropractor",
    intro: "People ask AI for a chiropractor for a specific pain, and whether a plan covers the visit. Visibloom shows whether AI names your practice for those questions and builds the condition pages that answer them, without medical promises.",
    asks: ["chiropractor for back pain near me", "chiropractor that takes [insurance] in [city]", "chiropractor for sciatica in [city]"],
    helps: [
      "Pages for the conditions you treat (neck pain, back pain, sciatica), explained in plain language, with the city.",
      "The insurance plans you accept, written out in text.",
      "Your credentials and a description of what a first visit involves.",
    ],
    faq: [
      ["Can my site promise to cure pain?", "No. Health claims need care, and AI repeats what your site says. Describe what you treat and what a visit involves, not outcomes."],
      ["How long until my practice shows up?", timing],
      ["Which AI tools does Visibloom check for chiropractors?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a patient in your city would ask."],
    ],
  },
  {
    slug: "landscapers",
    name: "landscapers",
    singular: "landscaper",
    intro: "Homeowners ask AI for a landscaper for a patio, lawn care or a yard redesign in their area. Visibloom shows whether AI names your landscaping business for those questions and builds the project pages that answer them.",
    asks: ["landscaper near me for lawn maintenance", "patio installation in [city]", "backyard landscaping design in [city]"],
    helps: [
      "A gallery of finished projects grouped by type (patios, lawns, outdoor kitchens), each with the city.",
      "Seasonal service pages for lawn care, spring cleanup and winter prep.",
      "An explanation of how an estimate works, so customers know what to expect before they call.",
    ],
    faq: [
      ["Do I need photos to show up in AI?", "Photos help customers, and captions with the project type and city give AI text to match. Without captions, the photos say little to a search engine."],
      ["How long until my landscaping business shows up?", timing],
      ["Which AI tools does Visibloom check for landscapers?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a homeowner in your city would ask."],
    ],
  },
  {
    slug: "real-estate-agents",
    name: "real estate agents",
    singular: "real estate agent",
    intro: "Buyers and sellers ask AI who sells homes in a particular neighborhood. Visibloom shows whether AI names you for those questions and builds the neighborhood pages that answer them.",
    asks: ["best real estate agent in [neighborhood]", "who sells homes in [neighborhood] [city]", "agent for first-time buyers in [city]"],
    helps: [
      "Neighborhood pages for the areas you actually work in, with recent sales you can prove, dated and stated in text.",
      "Your bio with the years you’ve worked in each area and the types of clients you help.",
      "Client reviews that name the neighborhood or the type of sale.",
    ],
    faq: [
      ["Can I list sales numbers I don’t own?", "No. Only publish sales you can prove, and say where the figures come from. Made-up numbers get repeated by AI and hurt your credibility."],
      ["How long until my name shows up?", timing],
      ["Which AI tools does Visibloom check for real estate agents?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, with live web search, asked the way a buyer or seller in your area would ask."],
    ],
  },
];

export const industryBySlug = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
