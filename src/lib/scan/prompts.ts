import type { Business, Prompt } from "./types";

// Categories where people search with urgency ("emergency plumber open now").
const URGENT = /dentist|dental|plumb|electric|locksmith|vet|animal hospital|hvac|heating|air condition|tow|urgent care|doctor|pharmacy|roof|glass|garage door|pest/i;
// Categories where families/kids are a common qualifier.
const FAMILY = /dentist|dental|orthodont|pediatric|doctor|clinic|vet|daycare|tutor|swim|dance|martial|photograph/i;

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
  const n = noun(b.category);
  const ns = plural(n);
  const city = b.city;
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
  const own = b.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const services = (b.services ?? []).filter((s) => {
    const k = s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return k && k !== own && !own.includes(k) && !k.includes(own);
  });
  for (const service of services.slice(0, 3)) {
    list.push({ text: `Where should I go for ${service.toLowerCase()} in ${city}?`, intent: "service", weight: 0.55 });
  }
  list.push({ text: `Most trusted ${n} in ${city} according to reviews`, intent: "trust", weight: 0.5 });
  list.push({ text: `I'm new to ${city}. Which ${n} should I choose?`, intent: "recommend", weight: 0.45 });

  const seen = new Set<string>();
  return list
    .filter((p) => (seen.has(p.text.toLowerCase()) ? false : (seen.add(p.text.toLowerCase()), true)))
    .slice(0, max);
}
