import { nameMatcher, normalize, sameBusiness, type NameMatcher } from "./names";
import type { Business, ParsedAnswer, RawAnswer } from "./types";

// Lines/labels that look like list entries but are not businesses.
const NOT_A_BUSINESS =
  /^(tips?|note|notes|conclusion|summary|why|how|what|when|where|cost|price|pricing|insurance|hours|location|address|phone|website|reviews?|rating|pros?|cons?|services?|specialt(y|ies)|key (features|points)|highlights?|consider|bottom line|final thoughts|recommendations?|overview|sources?|other options|also consider)\b/i;
// Words that are labels only when they're the whole entry ("Booking:", "Emergency care"),
// since real names can start with them ("Emergency Dentist of Austin").
const LABEL_ONLY =
  /^(booking|book online|appointments?|availability|contact( info)?|directions|parking|accessibility|languages?( spoken)?|payment|financing|ownership|owner|staff|doctors?|dentists?|team|open|emergency( care)?|new patients?|best for|good for|ideal for|great for|next steps?|options?|example|top picks?|shortlist|criteria|what to look for|questions?|caveats?|important|website & phone|address & phone|phone & address)$/i;

/** "Do you mean…? Which kind…? Tell me and I'll…": a follow-up question, not an answer. */
export function looksLikeClarification(text: string) {
  const t = text.trim();
  if (!t) return false;
  const questions = (t.match(/\?/g) ?? []).length;
  const asks = /\b(do you mean|could you (tell|clarify|let me know)|can you (tell|clarify|confirm)|which (kind|type)|what (kind|type)|tell me|let me know|clarif(y|ying)|a (few|couple)( quick)? questions|before I (search|recommend|look))\b/i.test(t);
  return asks && questions >= 1;
}

/** A label from a list ("Address & phone", "Ownership/branding note") rather than a name. */
function looksLikeLabel(s: string) {
  if (/[?/]/.test(s)) return true;
  const words = s.split(/\s+/);
  // Names are Title Case ("Craft of Dentistry"); labels are sentence case ("Branding note").
  const minor = /^(of|and|the|at|on|in|for|by|&|a|an|de|la|du)$/i;
  const lowerMajor = words.filter((w, i) => i > 0 && !minor.test(w) && /^[a-z]/.test(w));
  return lowerMajor.length > 0;
}

/** Pull candidate business names out of an answer, in the order they appear. */
export function extractBusinesses(text: string): string[] {
  const found: string[] = [];
  const add = (raw: string) => {
    const name = raw
      .replace(/\[(.*?)\]\(.*?\)/g, "$1")   // markdown links → text
      .replace(/[*_`#]/g, "")
      .replace(/\s*\(.*?\)\s*$/, "")        // trailing "(4.8★)"
      .replace(/[:–—\-|,.]+$/, "")
      .trim();
    if (name.length < 3 || name.length > 70) return;
    if (!/[A-Z]/.test(name)) return;        // business names are capitalised
    if (NOT_A_BUSINESS.test(name) || LABEL_ONLY.test(name)) return;
    if (name.split(" ").length > 9) return; // sentences, not names
    if (found.some((f) => sameBusiness(f, name))) return;
    found.push(name);
  };

  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    // Bold names anywhere: "**Lone Star Smiles** – gentle with kids"
    const bolds = [...l.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);
    // Headings: "### 1. Lone Star Smiles"
    const heading = l.match(/^#{1,6}\s*(?:\d+[.)]\s*)?(.+)$/);
    // List entries: "1. Lone Star Smiles – ..." / "- Lone Star Smiles: ..."
    const listItem = l.match(/^(?:\d+[.)]|[-*•])\s+(.+)$/);

    if (bolds.length) {
      bolds.forEach(add);
    } else if (heading) {
      add(heading[1]);
    } else if (listItem) {
      const head = listItem[1].split(/\s[–—-]\s|:\s|\s\|\s/)[0];
      // Plain list text is only a name if it's set off as one ("Name – details") and reads like one.
      if (head !== listItem[1] && !looksLikeLabel(head.replace(/\[(.*?)\]\(.*?\)/g, "$1").trim())) add(head);
    }
  }
  return found;
}

/** Heuristic parser: always available, no API calls. */
export function parseAnswer(answer: RawAnswer, business: Business, matcher?: NameMatcher): ParsedAnswer {
  if (answer.noAnswer || !answer.text.trim()) {
    return { targetNamed: false, targetPosition: null, businesses: [] };
  }
  const isTarget = matcher ?? nameMatcher(business.name, { city: business.city, website: business.website });
  const businesses = extractBusinesses(answer.text);
  const idx = businesses.findIndex((b) => isTarget(b));
  // Outside a list of names, only the full name or the website counts: "north Austin"
  // in a sentence is not "North Austin Dentistry".
  const strict = nameMatcher(business.name, { city: business.city, website: business.website, strict: true });
  const targetNamed = idx >= 0 || strict(answer.text);
  return {
    targetNamed,
    targetPosition: idx >= 0 ? idx + 1 : null,
    businesses: businesses.map((b) => (isTarget(b) ? business.name : b)),
  };
}

/** Competitors = businesses named that aren't the target. */
export function competitorsIn(parsed: ParsedAnswer, business: Business) {
  const target = normalize(business.name);
  return parsed.businesses.filter((b) => normalize(b) !== target);
}
