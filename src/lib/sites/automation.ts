import "server-only";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { businessProvider, placesConfigured } from "@/lib/scan/business";
import { dispatchScan } from "@/lib/scan/dispatch";
import { planScan } from "@/lib/scan/pipeline";
import { previousPrompts } from "@/lib/scan/ai-prompts";
import { createScan, failScan } from "@/lib/scan/store";
import { InsufficientCredits, creditBalance, spendCredits } from "@/lib/billing/credits";
import { scanCredits } from "@/lib/billing/plans";
import type { Business, ScanReport } from "@/lib/scan/types";
import { aiConfigured, arr, obj, str, structured } from "./ai";
import { GROUND_RULES, factSheet } from "./facts";
import { excerpt, slugify } from "./generate";
import { invalidateSite, locationFacts, logAutomation, publicUrl, sitesRoot, siteById } from "./store";
import { sendGoalEmail } from "@/lib/email/goals";
import { SITE_TIERS, tierOf, type Tier } from "./tiers";
import type { ReviewPick, SiteContent, SiteRow, TopicPage } from "./types";

const DAY = 86_400_000;
const ago = (iso: string | null | undefined) => (iso ? Date.now() - new Date(iso).getTime() : Infinity);

/* ------------------------------------------------------------ prompts to win */

/** Customer prompts where AI rarely names the business: the pages worth writing. */
export function promptsToWin(report: ScanReport | null, pages: TopicPage[]): string[] {
  if (!report) return [];
  const covered = new Set(pages.map((p) => p.prompt.toLowerCase()));
  return report.prompts
    .map((p) => {
      const runs = Object.values(p.byEngine).reduce((s, e) => s + (e?.runs ?? 0), 0);
      const named = Object.values(p.byEngine).reduce((s, e) => s + (e?.named ?? 0), 0);
      return { text: p.text, rate: runs ? named / runs : 0 };
    })
    .filter((p) => p.rate < 0.5 && !covered.has(p.text.toLowerCase()))
    .sort((a, b) => a.rate - b.rate)
    .map((p) => p.text);
}

/* ------------------------------------------------------------ AI answer pages */

const PAGE_SCHEMA = obj({
  title: str("The page's H1: the customer's question in natural words, naming the place, under 70 characters"),
  answer: str("A direct 2-3 sentence answer that names the business, what it does and where, using only the facts. This is what AI assistants will quote."),
  sections: arr(obj({ heading: str("H2"), body: str("1-2 short paragraphs, separated by a blank line, facts only") }), "3-4 sections: what to look for, how this business handles it (from reviews), practical details (hours, location, how to book)"),
  faqs: arr(obj({ q: str("A related question"), a: str("2-3 sentences from the facts only") }), "3-4 FAQs"),
});

export async function writeTopicPage(b: Business, prompt: string, existing: TopicPage[]): Promise<TopicPage> {
  const system = `You write focused answer pages for a local business's website, each targeting one question customers ask AI assistants and search engines. The page should be the most useful, honest answer to that question for someone in this area, and make clear why this business is a good fit, using only what its facts and reviews show.
- One question per page, tightly focused. Use the customer's own words: put the key phrase (service + place or situation) in the title, in the first sentence of the answer and in at least one heading, the way a person would naturally say it.
- Answer first, then detail. Never repeat keywords unnaturally or pad the page: search engines penalise keyword stuffing and thin pages.
${GROUND_RULES}
- Don't name or criticise competitors.
- If reviewers don't mention something the question asks about, don't claim it; describe what the business does offer and suggest calling to ask.`;
  const raw = await structured<Omit<TopicPage, "slug" | "prompt" | "createdAt">>(system, `Customer question: "${prompt}"\n\n${factSheet(b)}`, PAGE_SCHEMA, "medium");
  const taken = new Set(existing.map((p) => p.slug));
  let slug = slugify(raw.title) || slugify(prompt) || "answer";
  for (let i = 2; taken.has(slug); i++) slug = `${slugify(raw.title).slice(0, 34)}-${i}`;
  return { ...raw, slug, prompt, createdAt: new Date().toISOString() };
}

/** More long-tail customer questions to write pages for, once the scan's own questions are covered. */
export async function moreQuestions(b: Business, seeds: string[], taken: string[]): Promise<string[]> {
  const system = `You list the exact questions real customers type into ChatGPT, Google and other AI assistants when looking for a business like this one.
- Long-tail and specific: a service, a situation, a worry, a price or timing question, a comparison of options, or a place. One idea per question.
- Natural wording, as a customer would type it. Only about services and places this business actually covers.
- Never name this business or a competitor. No duplicates of the questions already covered.`;
  const user = `${factSheet(b)}\n\nQuestions already covered (don't repeat or rephrase these):\n${[...seeds, ...taken].slice(0, 80).map((q) => `- ${q}`).join("\n")}`;
  const out = await structured<{ questions: string[] }>(system, user, obj({ questions: arr(str("One customer question"), "25 new questions") }), "low");
  const seen = new Set([...seeds, ...taken].map((q) => q.toLowerCase().trim()));
  const name = b.name.toLowerCase();
  return out.questions
    .map((q) => q.replace(/\s+/g, " ").trim())
    .filter((q) => q.length > 10 && q.length < 160 && !q.toLowerCase().includes(name) && !seen.has(q.toLowerCase()) && (seen.add(q.toLowerCase()), true));
}

/* ------------------------------------------------------------ Google sync */

/** Fresh rating, hours, phone and reviews from Google. New 4–5★ reviews join the featured quotes. */
export function mergeFacts(c: SiteContent, b: Business): { content: SiteContent; changes: string[] } {
  const changes: string[] = [];
  if (b.rating && b.rating !== c.rating) changes.push(`Google rating updated to ${b.rating}`);
  if (b.reviewCount && b.reviewCount !== c.reviewCount) changes.push(`Review count updated to ${b.reviewCount}`);
  if (b.hours?.length && JSON.stringify(b.hours) !== JSON.stringify(c.hours)) changes.push("Opening hours updated");
  if (b.phone && b.phone !== c.phone) changes.push("Phone number updated");
  const seen = new Set(c.reviews.map((r) => r.quote.slice(0, 60)));
  const fresh: ReviewPick[] = (b.reviews ?? [])
    .filter((r) => r.rating >= 4 && r.text.trim().length > 40)
    .map((r) => ({ author: r.author, rating: r.rating, quote: excerpt(r.text.replace(/\s+/g, " ").trim()) }))
    .filter((r) => !c.reviews.some((x) => x.author === r.author) && !seen.has(r.quote.slice(0, 60)));
  if (fresh.length) changes.push(`${fresh.length} new Google review${fresh.length > 1 ? "s" : ""} added to the site`);
  return {
    content: {
      ...c,
      rating: b.rating ?? c.rating,
      reviewCount: b.reviewCount ?? c.reviewCount,
      hours: b.hours?.length ? b.hours : c.hours,
      phone: b.phone ?? c.phone,
      reviews: [...fresh, ...c.reviews].slice(0, 6),
    },
    changes,
  };
}

/* ------------------------------------------------------------ FAQ re-tune */

const FAQ_SCHEMA = obj({ faqs: arr(obj({ q: str("Question"), a: str("2-3 sentence answer from the facts only") }), "6-8 FAQs, led by the questions customers ask AI") });

async function retuneFaq(b: Business, prompts: string[]) {
  const system = `You keep a local business's website FAQ matched to what customers actually ask AI assistants.\n${GROUND_RULES}`;
  const r = await structured<{ faqs: { q: string; a: string }[] }>(system, `Rewrite the FAQ.\n\n${factSheet(b, { prompts })}`, FAQ_SCHEMA, "low");
  return r.faqs.slice(0, 8);
}

/* ------------------------------------------------------------ IndexNow */

export const indexNowKey = () => createHash("sha256").update(`indexnow:${process.env.INDEXNOW_KEY || process.env.CRON_SECRET || "visibloom"}`).digest("hex").slice(0, 32);

/** Tell Bing, Yandex and friends (and through them, ChatGPT search and Copilot) that pages changed. */
export async function pingIndexNow(site: SiteRow, paths: string[]) {
  if (!sitesRoot() && !(site.custom_domain && site.domain_status === "active")) return false;
  const url = publicUrl(site);
  const host = new URL(url).host;
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: indexNowKey(), keyLocation: `${url}/indexnow-key.txt`, urlList: paths.map((p) => `${url}${p}`) }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  return Boolean(res && res.status < 300);
}

/* ------------------------------------------------------------ one automation run */

export async function automateSite(siteId: string, opts: { force?: boolean } = {}): Promise<string[]> {
  const site = await siteById(siteId);
  if (!site) return [];
  const db = supabaseAdmin();
  const { data: loc } = await db.from("locations").select("plan").eq("id", site.location_id).maybeSingle();
  const tier: Tier = tierOf(loc?.plan as string | undefined);
  const T = SITE_TIERS[tier];
  if (!T.publish) return [];

  const actions: string[] = [];
  const changed: string[] = [];
  let content = site.content;
  const patch: Record<string, unknown> = { automated_at: new Date().toISOString() };
  const facts = await locationFacts(site.location_id);
  let business = facts?.business;

  // 1. Google sync.
  if (T.syncEveryDays && (opts.force || ago(site.synced_at) > T.syncEveryDays * DAY) && placesConfigured() && content.placeId) {
    try {
      const fresh = await businessProvider().details(content.placeId);
      business = { ...business, ...fresh, services: business?.services ?? fresh.services };
      const m = mergeFacts(content, fresh);
      content = m.content;
      actions.push(...(m.changes.length ? m.changes : ["Checked Google: reviews, rating and hours are up to date"]));
      if (m.changes.length) changed.push("/");
      patch.synced_at = new Date().toISOString();
    } catch (e) {
      console.error("site sync failed", e);
    }
  }

  // 2. New answer pages, spread through the month: the questions AI doesn't
  // name them for first, then a backlog of long-tail customer questions.
  const monthPages = content.pages.filter((p) => ago(p.createdAt) < 30 * DAY).length;
  const due = Math.min(T.pagesPerMonth - monthPages, Math.max(1, Math.ceil(T.pagesPerMonth / 25)), 3);
  if (aiConfigured() && business && due > 0) {
    const covered = new Set(content.pages.map((p) => p.prompt.toLowerCase()));
    let queue = (content.topicQueue ?? []).filter((q) => !covered.has(q.toLowerCase()));
    const targets = [...new Set([...promptsToWin(facts?.report ?? null, content.pages), ...queue])].slice(0, due);
    if (targets.length < due || queue.length < 10) {
      try {
        const extra = await moreQuestions(business, facts?.prompts ?? [], [...content.pages.map((p) => p.prompt), ...queue]);
        queue = [...queue, ...extra].slice(0, 80);
        for (const q of extra) if (targets.length < due && !targets.includes(q)) targets.push(q);
      } catch (e) {
        console.error("question backlog failed", e);
      }
    }
    const written = await Promise.allSettled(targets.map((t) => writeTopicPage(business!, t, content.pages)));
    const pages: TopicPage[] = [];
    for (const w of written) {
      if (w.status === "rejected") {
        console.error("topic page failed", w.reason);
        continue;
      }
      // Slugs were picked independently: keep them unique.
      let page = w.value;
      const taken = new Set([...content.pages, ...pages].map((p) => p.slug));
      for (let i = 2; taken.has(page.slug); i++) page = { ...page, slug: `${w.value.slug.slice(0, 40)}-${i}` };
      pages.push(page);
      actions.push(`Published answer page: "${page.title}"`);
      changed.push(`/${page.slug}`);
    }
    const done = new Set(pages.map((p) => p.prompt.toLowerCase()));
    content = { ...content, pages: [...content.pages, ...pages], topicQueue: queue.filter((q) => !done.has(q.toLowerCase())) };
  }

  // 3. FAQ re-tune (Growth, monthly).
  if (T.faqRefresh && aiConfigured() && business && facts?.prompts.length && (opts.force || ago(site.faq_at) > 30 * DAY)) {
    try {
      content = { ...content, faqs: await retuneFaq(business, facts.prompts) };
      actions.push("FAQ re-tuned to the questions customers ask AI");
      changed.push("/");
      patch.faq_at = new Date().toISOString();
    } catch (e) {
      console.error("faq retune failed", e);
    }
  }

  if (content !== site.content) {
    patch.content = content;
    patch.updated_at = new Date().toISOString();
  }
  // 4. Instant indexing for whatever changed.
  if (T.indexNow && site.published && changed.length) {
    const ok = await pingIndexNow({ ...site, content }, [...new Set(changed), "/llms.txt"]);
    if (ok) actions.push(`Asked search engines to re-crawl ${new Set(changed).size} page${new Set(changed).size > 1 ? "s" : ""} (IndexNow)`);
  }
  await logAutomation(site, actions, patch);
  invalidateSite(site);
  if (T.goalEmails) await sendGoalEmail(site, content.name, actions).catch((e) => console.error("goal email failed", e));
  return actions;
}

/* ------------------------------------------------------------ scheduled tracking */

/** Locations on paid plans whose last scan is older than their plan's tracking interval. */
export async function dueTracking(limit: number) {
  const db = supabaseAdmin();
  const { data } = await db
    .from("locations")
    .select("id, org_id, plan, track_every_days, scans(created_at, status)")
    .in("plan", ["starter", "pro", "growth", "agency"])
    .not("org_id", "is", null)
    .limit(1000);
  return (data ?? [])
    .map((l) => {
      // The owner's chosen cadence, else the plan's default.
      const every = (l.track_every_days as number | null) ?? SITE_TIERS[tierOf(l.plan as string)].trackEveryDays ?? 30;
      const scans = (l.scans as { created_at: string; status: string }[]) ?? [];
      const busy = scans.some((s) => s.status === "queued" || s.status === "running");
      const last = scans.map((s) => s.created_at).sort().pop();
      return { id: l.id as string, orgId: l.org_id as string, due: !busy && ago(last) > every * DAY - 6 * 3600_000, last };
    })
    .filter((l) => l.due)
    .sort((a, b) => (a.last ?? "").localeCompare(b.last ?? ""))
    .slice(0, limit);
}

/**
 * Re-check a tracked business: its usual questions, on its chosen AIs, asked
 * once each, paid from the account's credit pool. Skipped (not failed) when
 * the pool can't cover it.
 */
export async function trackLocation(locationId: string, orgId: string) {
  const facts = await locationFacts(locationId);
  if (!facts) return null;
  let business = facts.business;
  if (business.placeId && placesConfigured()) business = { ...(await businessProvider().details(business.placeId).catch(() => business)), services: business.services, site: business.site, competitors: business.competitors, description: business.description, audience: business.audience };
  const { data: loc } = await supabaseAdmin().from("locations").select("engines").eq("id", locationId).maybeSingle();
  const plan = planScan(business, { runs: 1, maxPrompts: 12, prompts: (await previousPrompts(locationId)) ?? undefined, engines: (loc?.engines as string[] | null) ?? undefined });
  const cost = scanCredits(plan.prompts.length, plan.engines.length);
  if (((await creditBalance(orgId)) ?? 0) < cost) {
    console.warn(`tracking ${locationId}: skipped, needs ${cost} credits`);
    return null;
  }
  const { scanId } = await createScan({ business, plan, requesterHash: "tracking", orgId, locationId });
  try {
    await spendCredits(orgId, cost, "tracking", `scan:${scanId}`);
  } catch (e) {
    if (e instanceof InsufficientCredits) {
      await failScan(scanId, "Not enough credits.");
      return null;
    }
    throw e;
  }
  await dispatchScan(scanId);
  await supabaseAdmin().from("sites").update({ tracked_at: new Date().toISOString() }).eq("location_id", locationId);
  return scanId;
}
