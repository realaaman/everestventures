// Business-name matching. Getting this right is what makes the score
// trustworthy: a false "named" inflates the score, a miss deflates it.

const LEGAL = new Set(["llc", "inc", "co", "corp", "ltd", "pllc", "pc", "pa", "lp", "llp", "company", "the"]);

// Words that describe a category rather than identify a business. A name made
// only of these (plus the city) is too generic to match on its own.
const GENERIC = new Set([
  "dental", "dentist", "dentistry", "studio", "clinic", "center", "centre", "group", "family",
  "care", "services", "service", "shop", "store", "salon", "spa", "restaurant", "cafe", "bar",
  "grill", "kitchen", "law", "firm", "office", "offices", "associates", "partners", "plumbing",
  "plumber", "plumbers", "electric", "electrical", "roofing", "auto", "repair", "medical",
  "health", "wellness", "fitness", "gym", "pet", "vet", "veterinary", "hospital", "smile",
  "smiles", "best", "local", "pro", "pros", "solutions", "and", "of", "at", "on", "in",
  // Places and directions describe where, not who ("North Austin Dentistry").
  "north", "south", "east", "west", "northwest", "northeast", "southwest", "southeast", "central",
  "downtown", "uptown", "midtown", "city", "county", "valley", "hills", "park", "lake", "river",
  "creek", "village", "square", "plaza", "main", "street", "avenue", "metro", "area", "greater",
  "new", "modern", "premier", "advanced", "complete", "total", "gentle", "quality", "general",
  "cosmetic", "pediatric", "kids", "childrens", "emergency", "affordable", "top", "first",
]);

export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w && !LEGAL.has(w))
    .join(" ");
}

function containsPhrase(haystack: string, phrase: string) {
  if (!phrase) return false;
  return ` ${haystack} `.includes(` ${phrase} `);
}

export type NameMatcher = (text: string) => boolean;

/**
 * Build a matcher for one business. Matches on:
 *  1. the full normalized name ("austin dental studio"),
 *  2. its distinctive core when that is specific enough ("lone star" from
 *     "Lone Star Dental"), never the city or category words alone,
 *  3. the website's domain ("austindentalstudio.com").
 */
export function nameMatcher(name: string, opts: { city?: string; website?: string; strict?: boolean } = {}): NameMatcher {
  const full = normalize(name);
  const cityWords = new Set(normalize(opts.city ?? "").split(" ").filter(Boolean));
  const core = full
    .split(" ")
    .filter((w) => !GENERIC.has(w) && !cityWords.has(w))
    .join(" ");
  // The core alone must be specific: two words, or one long distinctive word.
  // In free text (strict) only the full name or website counts.
  const useCore = !opts.strict && core !== full && core.replace(/ /g, "").length >= 5;

  let domain = "";
  if (opts.website) {
    try {
      domain = new URL(opts.website.startsWith("http") ? opts.website : `https://${opts.website}`).hostname
        .replace(/^www\./, "")
        .toLowerCase();
    } catch {
      domain = "";
    }
  }

  return (text: string) => {
    const t = normalize(text);
    if (containsPhrase(t, full)) return true;
    if (useCore && containsPhrase(t, core)) return true;
    if (domain && text.toLowerCase().includes(domain)) return true;
    return false;
  };
}

/** Two business names refer to the same business (for de-duplicating competitors). */
export function sameBusiness(a: string, b: string) {
  const na = normalize(a);
  const nb = normalize(b);
  return na === nb || (na.length > 6 && nb.length > 6 && (na.includes(nb) || nb.includes(na)));
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}
