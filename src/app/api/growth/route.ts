import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { aiConfigured } from "@/lib/sites/ai";
import { locationFacts } from "@/lib/sites/store";
import { OverAllowance, allowance, checkAllowance, recordRun, usage } from "@/lib/billing/usage";
import { AUTHORITY_COSTS } from "@/lib/billing/plans";
import { contentGaps, researchKeywords } from "@/lib/growth/research";
import { discover, outreachEmail, research } from "@/lib/growth/authority";
import { GbpError, gbpAudit, gbpPlan } from "@/lib/growth/gbp";
import { getBranding, latestReports, saveBranding } from "@/lib/growth/branding";

export const maxDuration = 180;

// The dashboard's growth tools: keyword research, content gaps, authority
// opportunities (authority credits) and Google profile optimization.

const UUID = /^[0-9a-f-]{36}$/i;
const json = (b: unknown, status = 200) => NextResponse.json(b, { status });
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n) : "");

/** The location, read as the signed-in user (row-level security proves access). */
async function own(locationId: string) {
  if (!UUID.test(locationId)) return null;
  const db = await supabaseServer();
  const { data: c } = await db.auth.getClaims();
  if (!c?.claims?.sub) return null;
  const { data } = await db.from("locations").select("id, org_id").eq("id", locationId).maybeSingle();
  return data as { id: string; org_id: string } | null;
}

export async function GET(req: NextRequest) {
  const loc = await own(req.nextUrl.searchParams.get("locationId") ?? "");
  if (!loc) return json({ error: "Not found." }, 404);
  const [a, u, runs] = await Promise.all([
    allowance(loc.org_id),
    usage(loc.org_id),
    supabaseAdmin().from("growth_runs").select("id, kind, input, result, authority_used, created_at").eq("location_id", loc.id).order("created_at", { ascending: false }).limit(40),
  ]);
  const [branding, reports] = a.whiteLabel ? await Promise.all([getBranding(loc.org_id), latestReports(loc.org_id)]) : [null, []];
  return json({ allowance: a, usage: u, runs: runs.error ? [] : runs.data, ready: !runs.error, branding, reports }, 200);
}

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const loc = await own(clip(b.locationId, 40));
  if (!loc) return json({ error: "Not found." }, 404);
  if (clip(b.action, 30) === "branding") {
    const a = await allowance(loc.org_id);
    if (!a.whiteLabel) return json({ error: "White-label reports come with Growth.", upgrade: true }, 402);
    const r = await saveBranding(loc.org_id, (b.branding ?? {}) as Record<string, unknown>);
    return json(r, "error" in r ? 400 : 200);
  }
  if (!aiConfigured()) return json({ error: "The AI tools aren't switched on yet." }, 503);
  const facts = await locationFacts(loc.id);
  if (!facts) return json({ error: "Run a scan for this business first, so we know what it does." }, 409);
  const biz = facts.business;
  const action = clip(b.action, 30);

  try {
    if (action === "keywords") {
      const { allowance: a } = await checkAllowance(loc.org_id, { keywordSearch: true });
      const seed = clip(b.seed, 100) || `${biz.category}${biz.city ? ` ${biz.city}` : ""}`;
      const result = await researchKeywords(biz, seed, a.keywordRows);
      const id = await recordRun({ orgId: loc.org_id, locationId: loc.id, kind: "keywords", input: { seed }, result });
      return json({ id, result });
    }
    if (action === "content_gap") {
      await checkAllowance(loc.org_id, { contentGap: true });
      const extra = (Array.isArray(b.competitors) ? b.competitors : []).map((x) => clip(x, 200)).filter(Boolean).slice(0, 3);
      const result = await contentGaps(biz, extra);
      const id = await recordRun({ orgId: loc.org_id, locationId: loc.id, kind: "content_gap", input: { competitors: result.competitors }, result });
      return json({ id, result });
    }
    if (action === "discover") {
      await checkAllowance(loc.org_id, { authority: AUTHORITY_COSTS.discovery });
      const result = await discover(biz, []);
      const id = await recordRun({ orgId: loc.org_id, locationId: loc.id, kind: "authority", input: { step: "discover" }, result, authority: AUTHORITY_COSTS.discovery });
      return json({ id, result });
    }
    if (action === "research") {
      await checkAllowance(loc.org_id, { authority: AUTHORITY_COSTS.research });
      const domain = clip(b.domain, 200);
      const result = await research(biz, domain);
      const id = await recordRun({ orgId: loc.org_id, locationId: loc.id, kind: "authority", input: { step: "research", domain }, result, authority: AUTHORITY_COSTS.research });
      return json({ id, result });
    }
    if (action === "outreach") {
      await checkAllowance(loc.org_id, { authority: AUTHORITY_COSTS.outreach });
      const domain = clip(b.domain, 200);
      const angle = clip(b.angle, 400);
      if (!domain || angle.length < 5) return json({ error: "Pick a website and an angle first." }, 400);
      const result = await outreachEmail(biz, { domain, angle, contactName: clip(b.contactName, 80) || undefined });
      const id = await recordRun({ orgId: loc.org_id, locationId: loc.id, kind: "outreach", input: { domain, angle }, result, authority: AUTHORITY_COSTS.outreach });
      return json({ id, result });
    }
    if (action === "gbp") {
      await checkAllowance(loc.org_id, {});
      const placeId = biz.placeId;
      if (!placeId) return json({ error: "This business isn't linked to a Google listing yet. Redo its setup and pick it from Google." }, 409);
      const audit = await gbpAudit(placeId);
      const plan = await gbpPlan(biz, audit);
      const result = { audit, plan };
      const id = await recordRun({ orgId: loc.org_id, locationId: loc.id, kind: "gbp", input: { placeId }, result });
      return json({ id, result });
    }
    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    if (e instanceof OverAllowance) return json({ error: e.message, upgrade: true }, 402);
    if (e instanceof GbpError) return json({ error: e.message }, 502);
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`growth ${action} failed`, e);
    if (/SQL migration|Add your website|Add at least one|couldn't (reach|read)|needs search data/.test(msg)) return json({ error: msg }, 400);
    return json({ error: "That didn't work just now. Please try again in a minute." }, 502);
  }
}
