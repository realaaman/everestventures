import type { NextRequest } from "next/server";
import { InsufficientCredits, spendCredits } from "@/lib/billing/credits";
import { CREDIT_COSTS } from "@/lib/billing/plans";
import { supabaseAdmin } from "@/lib/supabase/server";
import { json, siteAccess, upgradeNeeded } from "@/lib/sites/access";
import { pingIndexNow, writeTopicPage } from "@/lib/sites/automation";
import { aiConfigured } from "@/lib/sites/ai";
import { invalidateSite, locationFacts } from "@/lib/sites/store";

export const maxDuration = 180;
type Params = { params: Promise<{ id: string }> };

// Write an AI answer page for a customer question. The plan's monthly pages are
// included; beyond that each one costs credits.
export async function POST(req: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  const { site, limits } = acc;
  if (!limits.publish) return upgradeNeeded("AI answer pages");
  if (!aiConfigured()) return json({ error: "The AI writer isn't switched on (missing ANTHROPIC_API_KEY)." }, 503);
  const { prompt } = (await req.json().catch(() => ({}))) as { prompt?: string };
  const q = typeof prompt === "string" ? prompt.trim().slice(0, 200) : "";
  if (q.length < 8) return json({ error: "Type the question customers ask." }, 400);
  if (site.content.pages.length >= 60) return json({ error: "This site has the maximum number of pages." }, 400);

  const month = site.content.pages.filter((p) => Date.now() - new Date(p.createdAt).getTime() < 30 * 86_400_000).length;
  if (month >= limits.pagesPerMonth) {
    try {
      await spendCredits(site.org_id, CREDIT_COSTS.answerPage, "answer_page", `answer_page:${site.id}:${Date.now()}`);
    } catch (e) {
      if (e instanceof InsufficientCredits) return json({ error: e.message, needCredits: true, buyUrl: "/dashboard?view=billing" }, 402);
      throw e;
    }
  }
  const facts = await locationFacts(site.location_id);
  if (!facts) return json({ error: "Run a scan for this business first." }, 409);
  const page = await writeTopicPage(facts.business, q, site.content.pages);
  const content = { ...site.content, pages: [...site.content.pages, page] };
  const { data, error } = await supabaseAdmin().from("sites").update({ content, updated_at: new Date().toISOString() }).eq("id", site.id).select("*").single();
  if (error) return json({ error: error.message }, 500);
  invalidateSite(data);
  if (data.published && limits.indexNow) await pingIndexNow(data, [`/${page.slug}`, "/sitemap.xml"]).catch(() => null);
  return json({ site: data, page });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  const slug = req.nextUrl.searchParams.get("slug");
  const content = { ...acc.site.content, pages: acc.site.content.pages.filter((p) => p.slug !== slug) };
  const { data, error } = await supabaseAdmin().from("sites").update({ content, updated_at: new Date().toISOString() }).eq("id", acc.site.id).select("*").single();
  if (error) return json({ error: error.message }, 500);
  invalidateSite(data);
  return json({ site: data });
}
