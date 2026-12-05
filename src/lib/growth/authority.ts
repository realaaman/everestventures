import "server-only";
import { openaiEngine } from "@/lib/scan/engines/openai";
import { arr, obj, str, structured } from "@/lib/sites/ai";
import { factSheet } from "@/lib/sites/facts";
import { scanWebsite } from "@/lib/scan/website";
import { isSafeHost } from "@/lib/geo/safe-url";
import { dfsLocation } from "@/lib/scan/engines/google-aio";
import type { Business } from "@/lib/scan/types";
import { dfsConfigured, organic } from "./dfs";
import { bareDomain, countryName } from "./research";

// Authority building: find websites where a business could earn a listing,
// mention or link (directories, local media, "best of" lists, associations,
// blogs), research one, and prepare an outreach email. Nothing here places a
// link: it finds and prepares opportunities for the owner to act on.

export type Kind = "Directory" | "Local news & media" | "List article" | "Association & chamber" | "Blog" | "Resource page" | "Other";
export type Opportunity = { domain: string; url: string; title: string; kind: Kind; foundFor: string[]; why: string; how: string };

const SKIP = /(^|\.)(google|youtube|facebook|instagram|twitter|x|tiktok|linkedin|pinterest|wikipedia|amazon|apple|microsoft|bing|reddit|quora|indeed|glassdoor|craigslist)\.[a-z.]+$/i;

function queries(b: Business) {
  const where = b.city && b.reach !== "online" ? b.city : countryName(b);
  const c = b.category;
  return [
    `best ${c} in ${where}`,
    `top ${c} ${where} list`,
    `${c} directory ${where}`,
    `${where} business directory`,
    `${where} local news ${c}`,
    `${c} association ${countryName(b)}`,
    `${c} blog guest post`,
  ];
}

/** Find opportunities: real search results, filtered and explained. */
export async function discover(b: Business, exclude: string[]): Promise<Opportunity[]> {
  const skip = new Set([bareDomain(b.website), ...exclude.map(bareDomain), ...(b.competitors ?? []).map((c) => bareDomain(c.website))].filter(Boolean) as string[]);
  const found = new Map<string, { domain: string; url: string; title: string; description: string; foundFor: string[] }>();
  const add = (q: string, r: { domain: string; url: string; title: string; description?: string }) => {
    const d = bareDomain(r.domain);
    if (!d || SKIP.test(d) || skip.has(d)) return;
    const e = found.get(d) ?? { domain: d, url: r.url, title: r.title, description: r.description ?? "", foundFor: [] };
    if (!e.foundFor.includes(q)) e.foundFor.push(q);
    found.set(d, e);
  };
  const qs = queries(b);
  if (dfsConfigured()) {
    const where = dfsLocation({ lat: b.reach === "online" ? undefined : b.lat, lng: b.reach === "online" ? undefined : b.lng, searchCountry: countryName(b) });
    const results = await Promise.all(qs.map((q) => organic(q, where, 20).then((r) => ({ q, r }), () => ({ q, r: [] }))));
    for (const { q, r } of results) for (const x of r) add(q, x);
  } else if (openaiEngine.available()) {
    const results = await Promise.all(qs.slice(0, 4).map((q) => openaiEngine.ask(`List websites that appear for the search "${q}" (directories, local news, list articles, associations, blogs). Give the site names and links.`, b).then((a) => ({ q, a }), () => null)));
    for (const x of results) for (const c of x?.a.citations ?? []) add(x!.q, { domain: c.domain, url: c.url, title: c.title ?? c.domain });
  } else {
    throw new Error("Opportunity discovery needs search data, which isn't switched on yet.");
  }
  const list = [...found.values()].sort((a, c) => c.foundFor.length - a.foundFor.length).slice(0, 40);
  if (!list.length) return [];
  const out = await structured<{ items: { domain: string; kind: Kind; why: string; how: string; useful: boolean }[] }>(
    `You help a business build authority: being listed, mentioned or linked on other websites. For each website found in search results, say what kind of site it is, why it matters for this business, and the realistic way to get on it (claim a free listing, submit to a list, pitch a story to the editor, join the association, offer a guest article, suggest a resource). Mark useful=false for sites where a small business can't realistically appear (competitors, huge national brands, irrelevant results). Never promise a link or placement.`,
    `${factSheet(b)}\n\nWEBSITES FOUND\n${list.map((x) => `- ${x.domain} | ${x.title} | ${x.description.slice(0, 160)} | found for: ${x.foundFor.join("; ")}`).join("\n")}`,
    obj({ items: arr(obj({ domain: str("The domain, exactly as given"), kind: str("Directory | Local news & media | List article | Association & chamber | Blog | Resource page | Other"), why: str("One sentence"), how: str("One or two sentences: the realistic next step"), useful: { type: "boolean" } }), "One per website") }),
    "medium",
  );
  const info = new Map(out.items.map((i) => [bareDomain(i.domain), i]));
  return list
    .map((x) => ({ x, i: info.get(x.domain) }))
    .filter(({ i }) => i && i.useful)
    .map(({ x, i }) => ({ domain: x.domain, url: x.url, title: x.title, kind: i!.kind, foundFor: x.foundFor, why: i!.why, how: i!.how }));
}

export type Research = { domain: string; summary: string; accepts: string[]; contact: { emails: string[]; pages: string[] }; submitUrl: string | null; pitchAngles: string[]; notes: string };

/** Read a site and work out how to get on it. */
export async function research(b: Business, domainRaw: string): Promise<Research> {
  const domain = bareDomain(domainRaw);
  if (!domain || !(await isSafeHost(domain))) throw new Error("We couldn't reach that website.");
  const scan = await scanWebsite(domain, 8, { deadlineMs: 25_000 }).catch(() => null);
  if (!scan?.pages.length) throw new Error("We couldn't read that website.");
  const text = scan.pages.map((p) => `### ${p.url}\n${p.title}\n${p.text.slice(0, 2500)}`).join("\n\n");
  const emails = [...new Set([...text.matchAll(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)].map((m) => m[0].toLowerCase()))].filter((e) => !/\.(png|jpg|gif|webp)$/.test(e)).slice(0, 6);
  const pages = scan.pages.map((p) => p.url).filter((u) => /contact|about|submit|advertis|write|contribut|list|join|member|press|news|tip/i.test(u)).slice(0, 8);
  const out = await structured<Omit<Research, "domain" | "contact">>(
    "You research a website for a business that wants to be listed, mentioned or linked there. From the pages given only, say what the site is, what it accepts (free listings, paid listings, guest articles, news tips, member directory, resource suggestions), the submission page if there is one, and 3 pitch angles that fit both the site and the business. If the pages don't say, say so; never invent contacts or policies.",
    `${factSheet(b)}\n\nWEBSITE ${domain}\n${text.slice(0, 18_000)}`,
    obj({ summary: str("2 sentences"), accepts: arr(str("What it accepts"), "0-5 items"), submitUrl: str("A submission or listing URL from the pages, or an empty string"), pitchAngles: arr(str("A pitch idea"), "3 ideas"), notes: str("Anything to watch out for, e.g. paid only, sponsored links, no contact found") }),
    "medium",
  );
  return { domain, ...out, submitUrl: out.submitUrl || null, contact: { emails, pages } };
}

export type Outreach = { subject: string; body: string; followUp: string };

/** A short, honest outreach email the owner can edit and send themselves. */
export async function outreachEmail(b: Business, o: { domain: string; angle: string; contactName?: string }): Promise<Outreach> {
  return structured<Outreach>(
    "Write a short outreach email from a business owner to a website editor or organiser. Personal, specific to the site, under 150 words, one clear ask, no flattery overload, no mention of SEO or backlinks, no payment offers. Use only facts given. Add a 2-3 sentence polite follow-up for a week later.",
    `${factSheet(b)}\n\nWEBSITE: ${o.domain}\nANGLE: ${o.angle}${o.contactName ? `\nCONTACT: ${o.contactName}` : ""}`,
    obj({ subject: str("Subject line"), body: str("Email body with greeting and sign-off placeholder [Your name]"), followUp: str("Follow-up email body") }),
    "low",
  );
}
