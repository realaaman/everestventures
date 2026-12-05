import { NextResponse, type NextRequest } from "next/server";
import { cleanDomain } from "@/lib/scan/research";
import { scanWebsite } from "@/lib/scan/website";
import { isSafeHost } from "@/lib/geo/safe-url";
import { aiConfigured, arr, obj, str, structured } from "@/lib/sites/ai";
import { body, text, throttle } from "@/lib/tools/server/gate";

// FAQ generator: the questions customers ask AI about a business like this,
// answered only from facts the visitor gave or we read on their site.
// Unknown facts become [placeholders] for the owner to fill in, never guesses.

type Out = { faqs: { question: string; answer: string; why: string }[] };

const SYSTEM = `You write FAQ sections for small business websites, so the business can answer the questions customers ask AI assistants and search engines.
Rules:
- Write 12 questions customers really ask before choosing a business like this: cost, timing, process, trust, comparisons, location, what's included, what to do first.
- Phrase questions the way customers type or speak them, including the city when it's local.
- Answers: 2 to 4 plain sentences, first sentence answers the question directly. Write as the business ("we").
- Use ONLY facts given in the brief. Never invent prices, years, credentials, guarantees, awards, staff names or reviews. Where a fact is needed but unknown, insert a short placeholder in square brackets for the owner, e.g. [your typical price range] or [your hours].
- No superlatives you can't back up ("best", "#1"). No keyword stuffing.
- "why": one short sentence on why customers ask this.`;

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 5);
  if (limited) return limited;
  if (!aiConfigured()) return NextResponse.json({ error: "This tool isn’t available right now. Please try again later." }, { status: 503 });
  const b = await body(req);
  const name = text(b.name, 120);
  const category = text(b.category, 100);
  const city = text(b.city, 80);
  const audience = text(b.audience, 200);
  const facts = text(b.facts, 1500);
  const domain = cleanDomain(text(b.website, 200));
  if (name.length < 2 || category.length < 2) return NextResponse.json({ error: "Please enter your business name and what you do." }, { status: 400 });

  let site = "";
  if (domain && (await isSafeHost(domain))) {
    const scan = await scanWebsite(domain, 4, { deadlineMs: 10_000 }).catch(() => null);
    site = (scan?.pages ?? []).map((p) => `${p.title}\n${p.text.slice(0, 1800)}`).join("\n\n").slice(0, 6000);
  }

  const brief = [
    `Business: ${name}`,
    `What they do: ${category}`,
    city ? `Location: ${city}` : "Sells online, not tied to one city",
    audience && `Customers: ${audience}`,
    facts && `Facts from the owner:\n${facts}`,
    site && `Text from their website (facts may be taken from here):\n${site}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const out = await structured<Out>(SYSTEM, brief, obj({ faqs: arr(obj({ question: str("The customer's question"), answer: str("The answer, as the business"), why: str("Why customers ask it") }), "12 FAQs") }), "low");
    return NextResponse.json({ name, faqs: out.faqs.slice(0, 15), readSite: Boolean(site) });
  } catch {
    return NextResponse.json({ error: "We couldn’t write your FAQs just now. Please try again in a minute." }, { status: 502 });
  }
}
