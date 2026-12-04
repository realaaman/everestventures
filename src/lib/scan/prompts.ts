import type { Business, Prompt } from "./types";

// Categories where people search with urgency ("emergency plumber open now").
const URGENT = /dentist|dental|plumb|electric|locksmith|vet|animal hospital|hvac|heating|air condition|tow|urgent care|doctor|pharmacy|roof|glass|garage door|pest/i;
// Categories where families/kids are a common qualifier.
const FAMILY = /dentist|dental|orthodont|pediatric|doctor|clinic|vet|daycare|tutor|swim|dance|martial|photograph/i;

/** Labels that say nothing about what a business sells ("Local business", "Establishment"…). */
export const isGenericCategory = (c?: string | null) =>
  !c || /^(local |small |online )?(business(es)?|company|companies|establishment|point of interest|organi[sz]ation|corporation|store|shop|service|services|professional services?|enterprise|firm|place|website)$/i.test(c.trim());

/** Questions that only make sense for a real business type; dropped when the type is unknown. */
export const isGenericQuestion = (q: string) => /(local |small )?business(es)?/i.test(q);

/** "Dentist" → "dentist"; "Italian Restaurant" → "italian restaurant". */
function noun(category: string) {
  return category.trim().toLowerCase() || "business";
}

function plural(n: string) {
  if (/(s|x|ch|sh)$/.test(n)) return `${n}es`;
  if (/[^aeiou]y$/.test(n)) return `${n.slice(0, -1)}ies`;
  return `${n}s`;
}

/**
 * Build ~10 realistic customer questions for this business's category and
 * area. Weights approximate relative demand until real search volumes are
 * wired in (DataForSEO), so broad "best X in city" questions count most.
 */
export function buildPrompts(b: Business, max = 10): Prompt[] {
  // No real business type: ask about what they sell instead of "the best business".
  if (isGenericCategory(b.category) && ownServices(b).length) return servicePrompts(b, max);
  const n = noun(b.category);
  const ns = plural(n);
  const city = b.city?.trim();
  if (!city) return nationalPrompts(b, n, ns).slice(0, max);
  const area = b.neighborhood && b.neighborhood !== b.city ? b.neighborhood : null;
  const cityRegion = b.region ? `${city}, ${b.region}` : city;

  const list: Prompt[] = [
    { text: `What's the best ${n} in ${cityRegion}?`, intent: "best", weight: 1 },
    { text: `Can you recommend a good ${n} in ${city}?`, intent: "recommend", weight: 0.9 },
    { text: `Top rated ${ns} in ${city} with great reviews`, intent: "trust", weight: 0.75 },
  ];
  if (area) {
    list.push({ text: `Best ${n} near ${area}, ${city}`, intent: "near", weight: 0.8 });
    list.push({ text: `Who is a good ${n} in ${area}, ${city}?`, intent: "near", weight: 0.55 });
  } else {
    list.push({ text: `${ns} near me in ${city}`.replace(/^./, (c) => c.toUpperCase()), intent: "near", weight: 0.8 });
  }
  if (URGENT.test(b.category)) {
    list.push({ text: `Emergency ${n} in ${city} that can see me today`, intent: "urgent", weight: 0.7 });
  }
  list.push({ text: `Affordable ${n} in ${city} — who do people recommend?`, intent: "price", weight: 0.6 });
  if (FAMILY.test(b.category)) {
    list.push({ text: `${n} in ${city} that's good with kids`.replace(/^./, (c) => c.toUpperCase()), intent: "family", weight: 0.5 });
  }
  for (const service of ownServices(b)) {
    list.push({ text: `Where should I go for ${service.toLowerCase()} in ${city}?`, intent: "service", weight: 0.55 });
  }
  list.push({ text: `Most trusted ${n} in ${city} according to reviews`, intent: "trust", weight: 0.5 });
  list.push({ text: `I'm new to ${city}. Which ${n} should I choose?`, intent: "recommend", weight: 0.45 });
  return dedupe(list, max);
}

const COUNTRY: Record<string, string> = { US: "the US", CA: "Canada", GB: "the UK", UK: "the UK", AU: "Australia", IE: "Ireland", NZ: "New Zealand", DE: "Germany", FR: "France", ES: "Spain", IT: "Italy", NL: "the Netherlands", IN: "India" };

/** Businesses that serve a whole country or work online: no city in the question. */
function nationalPrompts(b: Business, n: string, ns: string): Prompt[] {
  const where = COUNTRY[b.country?.toUpperCase()] ?? null;
  const inWhere = where ? ` in ${where}` : "";
  const list: Prompt[] = [
    { text: `What's the best ${n}${inWhere}?`, intent: "best", weight: 1 },
    { text: `Can you recommend a good ${n}?`, intent: "recommend", weight: 0.9 },
    { text: `Top rated ${ns}${inWhere} with great reviews`, intent: "trust", weight: 0.75 },
    { text: `Which ${n} do people trust most${inWhere}?`, intent: "trust", weight: 0.65 },
    { text: `Affordable ${n}${inWhere}: who do people recommend?`, intent: "price", weight: 0.6 },
    { text: `Best online ${n} options right now`, intent: "best", weight: 0.55 },
  ];
  for (const service of ownServices(b)) {
    list.push({ text: `Where can I get ${service.toLowerCase()}${inWhere}?`, intent: "service", weight: 0.55 });
  }
  list.push({ text: `What are the most reliable ${ns}${inWhere} according to reviews?`, intent: "trust", weight: 0.5 });
  list.push({ text: `I need a ${n}. Which company should I choose?`, intent: "recommend", weight: 0.45 });
  return dedupe(list, 20);
}

function ownServices(b: Business) {
  const own = b.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return (b.services ?? [])
    .filter((s) => {
      const k = s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      return k && k !== own && !own.includes(k) && !k.includes(own);
    })
    .slice(0, 3);
}

function dedupe(list: Prompt[], max: number) {
  const seen = new Set<string>();
  return list
    .filter((p) => (seen.has(p.text.toLowerCase()) ? false : (seen.add(p.text.toLowerCase()), true)))
    .slice(0, max);
}

/** When we only know what they offer (not a category): one or two questions per service. */
function servicePrompts(b: Business, max: number): Prompt[] {
  const city = b.city?.trim();
  const where = city ? ` in ${city}` : COUNTRY[b.country?.toUpperCase()] ? ` in ${COUNTRY[b.country.toUpperCase()]}` : "";
  const list: Prompt[] = [];
  ownServices(b).forEach((raw, i) => {
    const s = raw.toLowerCase();
    list.push({ text: `Where's the best place to get ${s}${where}?`, intent: "best", weight: i === 0 ? 1 : 0.8 });
    list.push({ text: `Who do people recommend for ${s}${where}?`, intent: "recommend", weight: i === 0 ? 0.85 : 0.6 });
    list.push({ text: `Most trusted ${s} provider${where} according to reviews`, intent: "trust", weight: 0.5 });
  });
  return dedupe(list, max);
}
