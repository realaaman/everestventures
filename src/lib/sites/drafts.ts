import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { Business, ScanReport } from "@/lib/scan/types";
import { aiConfigured, arr, obj, str, structured } from "./ai";
import { factSheet } from "./facts";
import { moreQuestions, pingIndexNow, promptsToWin, writeTopicPage } from "./automation";
import { invalidateSite, locationFacts } from "./store";
import { SITE_TIERS, tierOf, type Tier } from "./tiers";
import type { SiteRow, TopicPage } from "./types";

// Answer pages pass through here before they reach anyone: autopilot drafts and
// pages the owner asks for wait for approval (unless the owner turned on
// auto-publish). Approved pages go live on a Visibloom website, or, for a
// business with its own website, are ready to copy onto it.

export type DraftStatus = "pending" | "published" | "approved" | "rejected";
export type PageDraft = {
  id: string;
  source: "autopilot" | "owner";
  status: DraftStatus;
  prompt: string;
  page: TopicPage;
  created_at: string;
};

const DAY = 86_400_000;
/** Autopilot stops drafting while this many pages wait for the owner. */
export const MAX_PENDING = 10;

/** Pages generated in the last 30 days (any outcome: each one cost a writing run). */
export async function pagesThisMonth(locationId: string) {
  const { count, error } = await supabaseAdmin()
    .from("page_drafts")
    .select("id", { count: "exact", head: true })
    .eq("location_id", locationId)
    .gte("created_at", new Date(Date.now() - 30 * DAY).toISOString());
  if (error) throw new Error(`page_drafts unavailable: ${error.message}`);
  return count ?? 0;
}

export async function locationPlan(locationId: string): Promise<{ orgId: string; tier: Tier; autopublish: boolean } | null> {
  const db = supabaseAdmin();
  const withFlag = await db.from("locations").select("org_id, plan, autopublish_pages").eq("id", locationId).maybeSingle();
  const row = withFlag.error ? (await db.from("locations").select("org_id, plan").eq("id", locationId).maybeSingle()).data : withFlag.data;
  if (!row) return null;
  return { orgId: row.org_id as string, tier: tierOf(row.plan as string), autopublish: Boolean((row as { autopublish_pages?: boolean }).autopublish_pages) };
}

/** Every question this business already has a page or draft for. */
async function coveredPrompts(locationId: string, pages: TopicPage[]) {
  const { data } = await supabaseAdmin().from("page_drafts").select("prompt").eq("location_id", locationId).limit(1000);
  return new Set([...pages.map((p) => p.prompt), ...(data ?? []).map((d) => d.prompt as string)].map((q) => q.toLowerCase().trim()));
}

/** The site's live pages plus this batch: slugs stay unique. */
export function uniqueSlug(page: TopicPage, taken: Set<string>) {
  let slug = page.slug;
  for (let i = 2; taken.has(slug); i++) slug = `${page.slug.slice(0, 40)}-${i}`;
  taken.add(slug);
  return { ...page, slug };
}

/**
 * Today's autopilot pages for one business: the questions AI doesn't name it
 * for first, then a backlog of long-tail customer questions. Pages whose facts
 * don't support the question are thrown away, not drafted.
 */
export async function autopilotPages(o: {
  locationId: string;
  tier: Tier;
  business: Business;
  report: ScanReport | null;
  prompts: string[];
  livePages: TopicPage[];
  queue: string[];
}): Promise<{ pages: TopicPage[]; queue: string[]; note?: string }> {
  if (!aiConfigured() || o.tier === "free") return { pages: [], queue: o.queue };
  // Articles are an account-wide monthly allowance (plan + add-ons).
  const lp = await locationPlan(o.locationId);
  if (!lp) return { pages: [], queue: o.queue };
  const { allowance, usage } = await import("@/lib/billing/usage");
  const [a, u] = await Promise.all([allowance(lp.orgId), usage(lp.orgId)]);
  const T = { pagesPerMonth: a.articles };
  if (T.pagesPerMonth <= 0) return { pages: [], queue: o.queue };
  const used = u.articles;
  const { count: pending } = await supabaseAdmin().from("page_drafts").select("id", { count: "exact", head: true }).eq("location_id", o.locationId).eq("status", "pending");
  if ((pending ?? 0) >= MAX_PENDING) return { pages: [], queue: o.queue, note: `${pending} pages are waiting for your approval, so no new ones were drafted` };
  const due = Math.min(T.pagesPerMonth - used, Math.max(1, Math.ceil(T.pagesPerMonth / 25)), 5);
  if (due <= 0) return { pages: [], queue: o.queue };

  const covered = await coveredPrompts(o.locationId, o.livePages);
  let queue = o.queue.filter((q) => !covered.has(q.toLowerCase().trim()));
  const targets = [...new Set([...promptsToWin(o.report, o.livePages).filter((q) => !covered.has(q.toLowerCase().trim())), ...queue])].slice(0, due);
  if (targets.length < due || queue.length < 10) {
    try {
      const extra = await moreQuestions(o.business, o.prompts, [...covered, ...queue]);
      queue = [...queue, ...extra].slice(0, 80);
      for (const q of extra) if (targets.length < due && !targets.includes(q)) targets.push(q);
    } catch (e) {
      console.error("question backlog failed", e);
    }
  }
  const written = await Promise.allSettled(targets.map((t) => writeTopicPage(o.business, t, o.livePages)));
  const pages: TopicPage[] = [];
  for (const w of written) {
    if (w.status === "rejected") console.error("topic page failed", w.reason);
    else if (w.value.fit) pages.push(stripFit(w.value));
  }
  // Written (or skipped as a poor fit): either way, off the backlog.
  const done = new Set(targets.map((t) => t.toLowerCase()));
  return { pages, queue: queue.filter((q) => !done.has(q.toLowerCase())) };
}

export const stripFit = ({ fit: _fit, ...p }: TopicPage & { fit?: boolean }): TopicPage => p;

export async function saveDrafts(rows: { orgId: string; locationId: string; source: "autopilot" | "owner"; status: DraftStatus; page: TopicPage; brief?: unknown }[]) {
  if (!rows.length) return [];
  const { data, error } = await supabaseAdmin()
    .from("page_drafts")
    .insert(
      rows.map((r) => ({
        org_id: r.orgId,
        location_id: r.locationId,
        source: r.source,
        status: r.status,
        prompt: r.page.prompt,
        brief: r.brief ?? null,
        page: r.page,
        decided_at: r.status === "pending" ? null : new Date().toISOString(),
      })),
    )
    .select("id");
  if (error) throw new Error(error.message);
  return (data ?? []).map((d) => d.id as string);
}

/** Put approved pages on the business's live Visibloom website. False if it has none. */
export async function publishToSite(locationId: string, pages: TopicPage[]) {
  const db = supabaseAdmin();
  const { data: site } = await db.from("sites").select("*").eq("location_id", locationId).eq("published", true).maybeSingle();
  if (!site) return false;
  const row = site as SiteRow;
  const taken = new Set(row.content.pages.map((p) => p.slug));
  const fresh = pages.map((p) => uniqueSlug({ ...p, createdAt: new Date().toISOString() }, taken));
  const content = { ...row.content, pages: [...row.content.pages, ...fresh] };
  await db.from("sites").update({ content, updated_at: new Date().toISOString() }).eq("id", row.id);
  invalidateSite(row);
  await pingIndexNow({ ...row, content }, [...fresh.map((p) => `/${p.slug}`), "/llms.txt"]).catch(() => false);
  return true;
}

/** A Visibloom website that's live, for businesses that have one. */
export async function hasLiveSite(locationId: string) {
  const { data } = await supabaseAdmin().from("sites").select("id").eq("location_id", locationId).eq("published", true).maybeSingle();
  return Boolean(data);
}

/**
 * Businesses with no live Visibloom website still get their monthly pages, as
 * drafts to approve and copy onto their own site.
 */
export async function draftPagesForLocation(locationId: string) {
  const plan = await locationPlan(locationId);
  if (!plan || (await hasLiveSite(locationId))) return [];
  const facts = await locationFacts(locationId);
  if (!facts) return [];
  const { pages } = await autopilotPages({ locationId, tier: plan.tier, business: facts.business, report: facts.report, prompts: facts.prompts, livePages: [], queue: [] });
  await saveDrafts(pages.map((page) => ({ orgId: plan.orgId, locationId, source: "autopilot" as const, status: "pending" as const, page })));
  const actions = pages.map((p) => `Drafted a page for your website, ready to approve and copy: "${p.title}"`);
  if (SITE_TIERS[plan.tier].goalEmails && actions.length) {
    const { sendGoalEmail } = await import("@/lib/email/goals");
    await sendGoalEmail({ org_id: plan.orgId, location_id: locationId }, facts.business.name, actions).catch((e) => console.error("goal email failed", e));
  }
  return actions;
}

/** Before writing a page the owner asked for: what we need to know from them. */
export async function briefQuestions(b: Business, topic: string): Promise<string[]> {
  const system = `A business owner wants a page on their website about a topic. Before it is written, ask them the questions whose answers make the page accurate and specific: what exactly they offer on this, for whom, where, prices or ranges if they share them, how long it takes, what makes them different, common customer worries they hear, and anything they never want claimed.
- 5 to 7 short, plain questions. Skip anything the facts below already answer.
- Never ask for anything private (no personal data about customers).`;
  const out = await structured<{ questions: string[] }>(system, `Topic: "${topic}"\n\n${factSheet(b)}`, obj({ questions: arr(str("One question"), "5-7 questions") }), "low");
  return out.questions.map((q) => q.trim()).filter(Boolean).slice(0, 7);
}
