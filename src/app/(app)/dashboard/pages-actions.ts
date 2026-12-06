"use server";

import { requireUser } from "@/lib/auth";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import type { TopicPage } from "@/lib/sites/types";

const UUID = /^[0-9a-f-]{36}$/i;
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Reading through row-level security proves the user belongs to the business's org. */
async function ownDraft(id: string) {
  await requireUser();
  if (!UUID.test(id)) return null;
  const { data } = await (await supabaseServer()).from("page_drafts").select("id, location_id, org_id, status, page").eq("id", id).maybeSingle();
  return data as { id: string; location_id: string; org_id: string; status: string; page: TopicPage } | null;
}

async function ownLocation(locationId: string) {
  await requireUser();
  if (!UUID.test(locationId)) return null;
  const { data } = await (await supabaseServer()).from("locations").select("id, org_id").eq("id", locationId).maybeSingle();
  return data as { id: string; org_id: string } | null;
}

/** Approve a page: live on their Visibloom website, or ready to copy onto their own. */
export async function approveDraft(id: string): Promise<Result<{ status: string }>> {
  const d = await ownDraft(id);
  if (!d || d.status !== "pending") return { ok: false, error: "This page was already handled." };
  const { publishToSite } = await import("@/lib/sites/drafts");
  const live = await publishToSite(d.location_id, [d.page]);
  const status = live ? "published" : "approved";
  await supabaseAdmin().from("page_drafts").update({ status, decided_at: new Date().toISOString() }).eq("id", id);
  // Websites set to receive articles automatically (WordPress, WooCommerce, Shopify).
  const { orgPlan } = await import("@/lib/billing/org-plan");
  if ((await orgPlan(d.org_id)) !== "free") {
    const { autoPush } = await import("@/lib/integrations");
    const { data: loc } = await supabaseAdmin().from("locations").select("name").eq("id", d.location_id).maybeSingle();
    await autoPush({ draftId: id, locationId: d.location_id, page: d.page, author: (loc?.name as string) || "Team" }).catch((e) => console.error("auto push failed", e));
  }
  return { ok: true, status };
}

export async function rejectDraft(id: string): Promise<Result> {
  const d = await ownDraft(id);
  if (!d || d.status !== "pending") return { ok: false, error: "This page was already handled." };
  await supabaseAdmin().from("page_drafts").update({ status: "rejected", decided_at: new Date().toISOString() }).eq("id", id);
  return { ok: true };
}

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** The owner's edits to a page before they approve it. */
export async function saveDraft(id: string, edit: Pick<TopicPage, "title" | "answer" | "sections" | "faqs">): Promise<Result> {
  const d = await ownDraft(id);
  if (!d || d.status !== "pending") return { ok: false, error: "Only pages waiting for approval can be edited." };
  const page: TopicPage = {
    ...d.page,
    title: clip(edit.title, 140) || d.page.title,
    answer: clip(edit.answer, 1500) || d.page.answer,
    sections: (Array.isArray(edit.sections) ? edit.sections : []).slice(0, 8).map((s) => ({ heading: clip(s.heading, 140), body: clip(s.body, 4000) })).filter((s) => s.heading || s.body),
    faqs: (Array.isArray(edit.faqs) ? edit.faqs : []).slice(0, 8).map((f) => ({ q: clip(f.q, 200), a: clip(f.a, 1200) })).filter((f) => f.q && f.a),
    updatedAt: new Date().toISOString(),
  };
  await supabaseAdmin().from("page_drafts").update({ page }).eq("id", id);
  return { ok: true };
}

/** Auto-publish autopilot pages without asking (off by default). */
export async function setAutopublish(locationId: string, on: boolean): Promise<Result> {
  const l = await ownLocation(locationId);
  if (!l) return { ok: false, error: "Unknown business." };
  const { error } = await supabaseAdmin().from("locations").update({ autopublish_pages: on }).eq("id", locationId);
  return error ? { ok: false, error: "Couldn't save that setting." } : { ok: true };
}

async function pageAllowance(locationId: string) {
  const { locationPlan } = await import("@/lib/sites/drafts");
  const plan = await locationPlan(locationId);
  if (!plan) return { limit: 0, used: 0 };
  const { allowance, usage } = await import("@/lib/billing/usage");
  const [a, u] = await Promise.all([allowance(plan.orgId), usage(plan.orgId)]);
  return { limit: a.articles, used: u.articles };
}

/** Step 1 of a page the owner asks for: the questions we need answered. */
export async function startOwnerPage(locationId: string, topic: string): Promise<Result<{ questions: string[] }>> {
  const l = await ownLocation(locationId);
  const t = clip(topic, 160);
  if (!l || t.length < 4) return { ok: false, error: "Tell us what the page should be about." };
  const { aiConfigured } = await import("@/lib/sites/ai");
  if (!aiConfigured()) return { ok: false, error: "Page writing isn't switched on yet." };
  const { limit, used } = await pageAllowance(locationId);
  if (used >= limit) return { ok: false, error: limit ? `You've used this month's ${limit} articles. Add 30 more from Billing, or move to a bigger plan.` : "Writing pages comes with a paid plan." };
  const { locationFacts } = await import("@/lib/sites/store");
  const facts = await locationFacts(locationId);
  if (!facts) return { ok: false, error: "Run a scan first, so we know the business." };
  try {
    const { briefQuestions } = await import("@/lib/sites/drafts");
    return { ok: true, questions: await briefQuestions(facts.business, t) };
  } catch (e) {
    console.error("brief questions failed", e);
    return { ok: false, error: "We couldn't prepare the questions. Please try again." };
  }
}

/** Step 2: write the page from the topic and the owner's answers. It waits for approval like any other. */
export async function writeOwnerPage(locationId: string, topic: string, answers: { q: string; a: string }[]): Promise<Result<{ id: string }>> {
  const l = await ownLocation(locationId);
  const t = clip(topic, 160);
  if (!l || t.length < 4) return { ok: false, error: "Tell us what the page should be about." };
  const notes = (Array.isArray(answers) ? answers : []).slice(0, 8).map((x) => ({ q: clip(x.q, 300), a: clip(x.a, 1200) }));
  const { limit, used } = await pageAllowance(locationId);
  if (used >= limit) return { ok: false, error: `You've used this month's ${limit} articles.` };
  const { locationFacts } = await import("@/lib/sites/store");
  const facts = await locationFacts(locationId);
  if (!facts) return { ok: false, error: "Run a scan first, so we know the business." };
  try {
    const { writeTopicPage } = await import("@/lib/sites/automation");
    const { saveDrafts, stripFit } = await import("@/lib/sites/drafts");
    const page = stripFit(await writeTopicPage(facts.business, t, [], notes));
    const [id] = await saveDrafts([{ orgId: l.org_id, locationId, source: "owner", status: "pending", page, brief: notes }]);
    return { ok: true, id };
  } catch (e) {
    console.error("owner page failed", e);
    return { ok: false, error: "We couldn't write the page just now. Please try again." };
  }
}

/** Where and how to publish an approved page: ready-to-post text per platform. Nothing is posted for them. */
export async function getPublishKit(draftId: string, siteUrl: string | null): Promise<Result<{ items: import("@/lib/sites/publish-kit").KitItem[] }>> {
  const d = await ownDraft(draftId);
  if (!d) return { ok: false, error: "This page could not be found." };
  const { data: loc } = await supabaseAdmin().from("locations").select("name").eq("id", d.location_id).maybeSingle();
  const { publishKit } = await import("@/lib/sites/publish-kit");
  const url = siteUrl && /^https?:\/\//.test(siteUrl) ? siteUrl : null;
  const kit = await publishKit(d.page, { name: (loc?.name as string) || "our business", city: "", url }).catch((e) => {
    console.error("publish kit failed", e);
    return null;
  });
  if (!kit) return { ok: false, error: "Couldn't prepare the posts just now. Try again in a minute." };
  return { ok: true, items: kit.items };
}
