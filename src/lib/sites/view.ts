import type { SiteContent, SiteRow, TopicPage } from "./types";

// Shared helpers for the site templates and their machine-readable layers.

export const telHref = (phone?: string) => (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : undefined);

export function mapsUrl(c: SiteContent) {
  if (c.placeId) return `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(c.placeId)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.name, c.address ?? c.city].join(" "))}`;
}
export function mapEmbed(c: SiteContent) {
  const q = c.address ? `${c.name}, ${c.address}` : `${c.name}, ${c.city}`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** Google's "Monday: 9:00 AM – 5:00 PM" lines → rows for the hours table. */
export function hoursRows(hours?: string[]) {
  return (hours ?? []).map((h) => {
    const i = h.indexOf(":");
    return { day: i > 0 ? h.slice(0, i) : h, time: i > 0 ? h.slice(i + 1).trim() : "" };
  });
}

function to24(t: string, mer?: string) {
  const m = t.match(/(\d{1,2})(?::(\d{2}))?/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ?? "00";
  if (mer) {
    const pm = /p/i.test(mer);
    if (h === 12) h = pm ? 12 : 0;
    else if (pm) h += 12;
  }
  return `${String(h).padStart(2, "0")}:${min}`;
}

/** schema.org OpeningHoursSpecification from Google's weekday lines (skips what it can't read). */
export function openingSpec(hours?: string[]) {
  const out: { "@type": "OpeningHoursSpecification"; dayOfWeek: string; opens: string; closes: string }[] = [];
  for (const { day, time } of hoursRows(hours)) {
    if (!DAYS.includes(day as (typeof DAYS)[number])) continue;
    const t = time.replace(/ | /g, " ");
    if (/open 24 hours/i.test(t)) {
      out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${day}`, opens: "00:00", closes: "23:59" });
      continue;
    }
    for (const range of t.split(/,\s*/)) {
      const m = range.match(/^(\d{1,2}(?::\d{2})?)\s*(AM|PM)?\s*[–-]\s*(\d{1,2}(?::\d{2})?)\s*(AM|PM)?$/i);
      if (!m) continue;
      const opens = to24(m[1], m[2] ?? m[4]);
      const closes = to24(m[3], m[4] ?? m[2]);
      if (opens && closes) out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${day}`, opens, closes });
    }
  }
  return out;
}

const TYPES: [RegExp, string][] = [
  [/orthodont/, "Orthodontist"], [/dent/, "Dentist"], [/vet/, "VeterinaryCare"], [/physio|physical therap/, "Physiotherapy"],
  [/doctor|clinic|medical|physician/, "MedicalClinic"], [/optom|optic/, "Optician"], [/pharm/, "Pharmacy"],
  [/lawyer|attorney|law firm/, "Attorney"], [/account|tax|bookkeep/, "AccountingService"], [/insur/, "InsuranceAgency"],
  [/real estate|realtor/, "RealEstateAgent"], [/plumb/, "Plumber"], [/electric/, "Electrician"], [/roof/, "RoofingContractor"],
  [/hvac|heating|air condition/, "HVACBusiness"], [/locksmith/, "Locksmith"], [/mover|moving/, "MovingCompany"],
  [/auto|car repair|mechanic|tire/, "AutoRepair"], [/contractor|construct|remodel/, "GeneralContractor"], [/clean|paint|landscap|pest/, "HomeAndConstructionBusiness"],
  [/hair|barber/, "HairSalon"], [/nail/, "NailSalon"], [/spa|massage/, "DaySpa"], [/beauty|salon/, "BeautySalon"],
  [/gym|fitness|yoga|pilates/, "ExerciseGym"], [/bakery|bake/, "Bakery"], [/cafe|café|coffee/, "CafeOrCoffeeShop"],
  [/bar|pub/, "BarOrPub"], [/restaurant|pizza|grill|kitchen|bistro|sushi|taco|food/, "Restaurant"], [/hotel|inn|lodg/, "Hotel"],
  [/florist|flower/, "Florist"], [/pet|groom/, "PetStore"], [/child ?care|daycare/, "ChildCare"], [/store|shop|boutique/, "Store"],
];
export const schemaType = (category: string) => {
  const t = TYPES.find(([re]) => re.test(category.toLowerCase()));
  return t?.[1] ?? "LocalBusiness";
};

/** Structured data for the home page: the business, its FAQ and the page itself. */
export function homeJsonLd(site: SiteRow, url: string) {
  const c = site.content;
  const biz: Record<string, unknown> = {
    "@type": schemaType(c.category),
    "@id": `${url}/#business`,
    name: c.name,
    description: c.subheadline,
    url,
    telephone: c.phone,
    address: c.address ? { "@type": "PostalAddress", streetAddress: c.address, addressLocality: c.city, addressRegion: c.region, addressCountry: c.country } : undefined,
    geo: c.lat && c.lng ? { "@type": "GeoCoordinates", latitude: c.lat, longitude: c.lng } : undefined,
    areaServed: c.areas.length ? c.areas.map((a) => ({ "@type": "Place", name: a })) : c.city,
    openingHoursSpecification: openingSpec(c.hours),
    aggregateRating: c.rating && c.reviewCount ? { "@type": "AggregateRating", ratingValue: c.rating, reviewCount: c.reviewCount, bestRating: 5 } : undefined,
    review: c.reviews.map((r) => ({ "@type": "Review", author: { "@type": "Person", name: r.author ?? "Google reviewer" }, reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 }, reviewBody: r.quote, publisher: { "@type": "Organization", name: "Google" } })),
    hasOfferCatalog: c.services.length ? { "@type": "OfferCatalog", name: "Services", itemListElement: c.services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, description: s.description } })) } : undefined,
    sameAs: [c.placeId ? mapsUrl(c) : null, c.website].filter(Boolean),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      biz,
      { "@type": "WebSite", "@id": `${url}/#website`, url, name: c.name, publisher: { "@id": `${url}/#business` } },
      c.faqs.length ? { "@type": "FAQPage", "@id": `${url}/#faq`, mainEntity: c.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : null,
    ].filter(Boolean),
  };
}

export function pageJsonLd(site: SiteRow, url: string, page: TopicPage) {
  const pageUrl = `${url}/${page.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": pageUrl, url: pageUrl, name: page.title, description: page.answer, about: { "@id": `${url}/#business` }, dateModified: page.updatedAt ?? page.createdAt, datePublished: page.createdAt },
      page.faqs.length ? { "@type": "FAQPage", mainEntity: page.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : null,
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: site.content.name, item: url }, { "@type": "ListItem", position: 2, name: page.title, item: pageUrl }] },
    ].filter(Boolean),
  };
}

/** llms.txt: a plain summary AI assistants can read in one request. */
export function llmsTxt(site: SiteRow, url: string) {
  const c = site.content;
  const lines = [
    `# ${c.name}`,
    "",
    `> ${c.subheadline}`,
    "",
    `- Text-only version (same facts and pages, plain text): ${url}/text`,
    `- Category: ${c.category}`,
    `- Location: ${[c.address, c.city, c.region].filter(Boolean).join(", ")}`,
    c.phone && `- Phone: ${c.phone}`,
    c.rating && `- Google rating: ${c.rating}/5 from ${c.reviewCount ?? "many"} reviews`,
    c.areas.length && `- Areas served: ${c.areas.join(", ")}`,
    c.hours?.length && `- Hours: ${c.hours.join("; ")}`,
    "",
    "## About",
    ...c.about,
    "",
    "## Services",
    ...c.services.map((s) => `- ${s.name}: ${s.description}`),
    "",
    "## What customers say (verbatim Google reviews)",
    ...c.reviews.map((r) => `- "${r.quote}" (${r.rating}★, ${r.author ?? "Google reviewer"})`),
    "",
    "## FAQ",
    ...c.faqs.flatMap((f) => [`### ${f.q}`, f.a, ""]),
    c.pages.length ? "## Pages" : "",
    ...c.pages.map((p) => `- [${p.title}](${url}/${p.slug}): ${p.answer}`),
  ];
  return lines.filter((l) => typeof l === "string").join("\n") + "\n";
}
