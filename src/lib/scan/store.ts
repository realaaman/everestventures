import "server-only";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { refundScan } from "@/lib/billing/credits";
import { sendReportToLeads } from "@/lib/email/leads";
import { buildFixes } from "./fixes";
import type { ScanPlan } from "./pipeline";
import type { Business, ScanReport, ScoredAnswer } from "./types";

// Persistence for scans. Uses the service role: callers must already have
// decided the request is allowed (rate limit, ownership, share token).

export function requesterHash(ip: string) {
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "dev-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** Scans started from this requester in the last 24h. */
export async function recentScanCount(hash: string) {
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count } = await supabaseAdmin()
    .from("scans")
    .select("id", { count: "exact", head: true })
    .eq("requester_hash", hash)
    .gte("created_at", since);
  return count ?? 0;
}

/** A finished scan of the same place in the last 24h, to reuse instead of re-asking every AI. */
export async function recentScanFor(placeId: string, sample: boolean) {
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data } = await supabaseAdmin()
    .from("scans")
    .select("share_token, locations!inner(google_place_id)")
    .eq("locations.google_place_id", placeId)
    .eq("status", "done")
    .eq("is_sample", sample)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0]?.share_token as string | undefined;
}

export async function createScan(input: {
  business: Business;
  plan: ScanPlan;
  requesterHash: string;
  userId?: string;
  orgId?: string;
  /** Re-scan: the org's existing location for this business. */
  locationId?: string;
}) {
  const db = supabaseAdmin();
  const b = input.business;
  const { data: loc, error: locErr } = input.locationId
    ? { data: { id: input.locationId }, error: null }
    : await db
    .from("locations")
    .insert({
      org_id: input.orgId ?? null,
      google_place_id: b.placeId ?? null,
      name: b.name,
      category: b.category,
      address: b.address ?? null,
      neighborhood: b.neighborhood ?? null,
      city: b.city,
      region: b.region ?? null,
      country: b.country,
      lat: b.lat ?? null,
      lng: b.lng ?? null,
      phone: b.phone ?? null,
      website: b.website ?? null,
      hours: b.hours ?? null,
      rating: b.rating ?? null,
      review_count: b.reviewCount ?? null,
    })
    .select("id")
    .single();
  if (locErr) throw new Error(`Could not save location: ${locErr.message}`);

  const { data: scan, error: scanErr } = await db
    .from("scans")
    .insert({
      location_id: loc.id,
      status: "queued",
      business: b,
      runs_per_prompt: input.plan.runs,
      engines: input.plan.engines,
      is_sample: input.plan.sample,
      total_answers: input.plan.total,
      requester_hash: input.requesterHash,
      requested_by: input.userId ?? null,
    })
    .select("id, share_token")
    .single();
  if (scanErr) throw new Error(`Could not start scan: ${scanErr.message}`);

  const { error: pErr } = await db.from("scan_prompts").insert(
    input.plan.prompts.map((p, i) => ({ scan_id: scan.id, text: p.text, intent: p.intent, demand_weight: p.weight, position: i })),
  );
  if (pErr) throw new Error(`Could not save prompts: ${pErr.message}`);
  return { scanId: scan.id as string, token: scan.share_token as string };
}

export type LoadedScan = {
  id: string;
  status: string;
  business: Business;
  plan: ScanPlan;
  promptIds: string[];
};

export async function loadScan(scanId: string): Promise<LoadedScan> {
  const db = supabaseAdmin();
  const { data: s, error } = await db
    .from("scans")
    .select("id, status, business, runs_per_prompt, engines, is_sample, total_answers, scan_prompts(id, text, intent, demand_weight, position)")
    .eq("id", scanId)
    .single();
  if (error || !s) throw new Error(`Scan ${scanId} not found`);
  const prompts = [...(s.scan_prompts as { id: string; text: string; intent: string; demand_weight: number; position: number }[])]
    .sort((a, b) => a.position - b.position);
  return {
    id: s.id,
    status: s.status,
    business: s.business as Business,
    promptIds: prompts.map((p) => p.id),
    plan: {
      prompts: prompts.map((p) => ({ text: p.text, intent: p.intent, weight: p.demand_weight })),
      engines: s.engines,
      runs: s.runs_per_prompt,
      sample: s.is_sample,
      total: s.total_answers,
    },
  };
}

export async function markRunning(scanId: string) {
  await supabaseAdmin().from("scans").update({ status: "running", started_at: new Date().toISOString() }).eq("id", scanId);
}

export async function saveAnswer(scan: LoadedScan, a: ScoredAnswer) {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("scan_answers")
    .upsert(
      {
        scan_id: scan.id,
        prompt_id: scan.promptIds[a.promptIndex],
        engine: a.engine,
        run_index: a.run,
        model: a.model,
        raw_text: a.text,
        target_named: a.targetNamed,
        target_position: a.targetPosition,
        latency_ms: a.latencyMs,
        error: a.error ?? null,
        no_answer: Boolean(a.noAnswer),
      },
      { onConflict: "scan_id,prompt_id,engine,run_index" },
    )
    .select("id")
    .single();
  if (error || !data) throw new Error(`Could not save answer: ${error?.message}`);
  // Children are replaced on retry.
  await db.from("answer_mentions").delete().eq("answer_id", data.id);
  await db.from("answer_citations").delete().eq("answer_id", data.id);
  if (a.businesses.length) {
    await db.from("answer_mentions").insert(
      a.businesses.map((name, i) => ({ answer_id: data.id, name, position: i + 1, is_target: name === scan.business.name })),
    );
  }
  if (a.citations.length) {
    await db.from("answer_citations").insert(
      a.citations.slice(0, 20).map((c) => ({ answer_id: data.id, url: c.url, domain: c.domain, title: c.title ?? null })),
    );
  }
}

/**
 * Score is final: build the fix list, store it on the report and in `fixes`.
 * Re-scans replace the location's open (todo) fixes; fixes the owner already
 * started, finished or dismissed are kept and not re-added.
 */
export async function finishScan(scan: LoadedScan, report: ScanReport, answers: { error?: string; engine: string }[] = []) {
  const db = supabaseAdmin();
  // Nothing answered (keys rejected, quota, outage): a 0 score would be a lie.
  if (report.answeredCount === 0) {
    const errs = [...new Set(answers.filter((a) => a.error).map((a) => `${a.engine}: ${a.error}`))];
    console.error(`Scan ${scan.id}: no engine answered`, errs.slice(0, 4));
    await failScan(scan.id, "The AI engines didn't answer this time, so we couldn't score you. Please try again in a few minutes.");
    return;
  }
  const fixes = buildFixes(scan.business, report);
  const full: ScanReport = { ...report, fixes };
  await db
    .from("scans")
    .update({
      status: "done",
      score: report.score,
      engine_scores: report.engineScores,
      report: full,
      finished_at: new Date().toISOString(),
    })
    .eq("id", scan.id);

  // Anyone who unlocked the report while it was running gets it by email now.
  await sendReportToLeads(scan.id).catch((e) => console.error("report email failed", e));

  // Sample scans never create real to-dos.
  if (scan.plan.sample || !fixes.length) return;
  const { data: s } = await db.from("scans").select("location_id").eq("id", scan.id).single();
  if (!s) return;
  const { data: existing } = await db.from("fixes").select("title, status").eq("location_id", s.location_id);
  const handled = new Set((existing ?? []).filter((f) => f.status !== "todo").map((f) => f.title));
  await db.from("fixes").delete().eq("location_id", s.location_id).eq("status", "todo");
  const rows = fixes
    .filter((f) => !handled.has(f.title))
    .map((f) => ({
      location_id: s.location_id,
      scan_id: scan.id,
      lever: f.lever,
      title: f.title,
      detail: f.detail,
      impact: f.impact,
      effort: f.effort,
      target_prompt_ids: f.promptIndexes.map((i) => scan.promptIds[i]).filter(Boolean),
    }));
  if (rows.length) {
    const { error } = await db.from("fixes").insert(rows);
    if (error) console.error("Could not save fixes", error.message);
  }
}

export async function failScan(scanId: string, message: string) {
  await supabaseAdmin()
    .from("scans")
    .update({ status: "failed", error: message.slice(0, 500), finished_at: new Date().toISOString() })
    .eq("id", scanId);
  // A scan that couldn't finish shouldn't cost credits.
  await refundScan(scanId).catch((e) => console.error("refund failed", e));
}

/** Everything the results page needs, looked up by share token. */
export async function scanByToken(token: string) {
  const db = supabaseAdmin();
  const { data: s } = await db
    .from("scans")
    .select("id, status, score, report, error, is_sample, total_answers, engines, business, created_at, finished_at, location_id, locations(org_id), scan_prompts(id, text, position)")
    .eq("share_token", token)
    .maybeSingle();
  if (!s) return null;
  const { data: answers } = await db
    .from("scan_answers")
    .select("prompt_id, engine, run_index, target_named, target_position, error, no_answer, answer_mentions(name, position, is_target)")
    .eq("scan_id", s.id);
  return { scan: s, answers: answers ?? [] };
}

/** Attach an unclaimed (anonymous) location to the signed-in user's org. */
export async function claimScan(token: string, userId: string) {
  const db = supabaseAdmin();
  const { data: s } = await db.from("scans").select("location_id, locations(org_id)").eq("share_token", token).maybeSingle();
  if (!s) return { ok: false as const, reason: "not_found" };
  const loc = s.locations as unknown as { org_id: string | null } | null;
  if (loc?.org_id) return { ok: true as const };   // already claimed (by them or someone else)
  const { data: m } = await db.from("org_members").select("org_id").eq("user_id", userId).eq("role", "owner").limit(1).maybeSingle();
  if (!m) return { ok: false as const, reason: "no_org" };
  await db.from("locations").update({ org_id: m.org_id }).eq("id", s.location_id).is("org_id", null);
  await db.from("scans").update({ requested_by: userId }).eq("share_token", token).is("requested_by", null);
  return { ok: true as const };
}

/** Is this user a member of the org that owns the location? (Full report access.) */
export async function isOwnerOf(orgId: string | null | undefined, userId: string | undefined) {
  if (!orgId || !userId) return false;
  const { data } = await supabaseAdmin().from("org_members").select("org_id").eq("org_id", orgId).eq("user_id", userId).limit(1).maybeSingle();
  return Boolean(data);
}

/** Score history of a location: its finished, non-sample scans, oldest first. */
export async function scanHistory(locationId: string | null | undefined) {
  if (!locationId) return [];
  const { data } = await supabaseAdmin()
    .from("scans")
    .select("score, finished_at, created_at")
    .eq("location_id", locationId)
    .eq("status", "done")
    .eq("is_sample", false)
    .not("score", "is", null)
    .order("created_at", { ascending: false })
    .limit(12);
  return (data ?? []).reverse().map((s) => ({ date: (s.finished_at ?? s.created_at) as string, score: s.score as number }));
}

export type ExampleAnswer = { question: string; engine: string; excerpt: string; named: boolean; others: string[] };

/**
 * One real AI answer to show as "how AI sees you". Picks from the given prompts
 * (the free report only passes the questions it shows), preferring ChatGPT and
 * an answer that names competitors, and trims it to a short excerpt.
 */
export async function exampleAnswer(scanId: string, prompts: { id: string; text: string }[]): Promise<ExampleAnswer | null> {
  if (!prompts.length) return null;
  const { data } = await supabaseAdmin()
    .from("scan_answers")
    .select("prompt_id, engine, raw_text, target_named, error, no_answer, answer_mentions(name, is_target)")
    .eq("scan_id", scanId)
    .in("prompt_id", prompts.map((p) => p.id))
    .is("error", null)
    .limit(200);
  const engineRank: Record<string, number> = { chatgpt: 0, google_aio: 1, perplexity: 2, gemini: 3, google_ai_mode: 4, claude: 5, grok: 6 };
  const usable = (data ?? [])
    .filter((a) => !a.no_answer && typeof a.raw_text === "string" && a.raw_text.trim().length > 80)
    .map((a) => {
      const others = [...new Set(((a.answer_mentions ?? []) as { name: string; is_target: boolean }[]).filter((m) => !m.is_target).map((m) => m.name))];
      return { a, others };
    })
    .sort(
      (x, y) =>
        Number(y.others.length > 0) - Number(x.others.length > 0) ||
        (engineRank[x.a.engine] ?? 9) - (engineRank[y.a.engine] ?? 9) ||
        prompts.findIndex((p) => p.id === x.a.prompt_id) - prompts.findIndex((p) => p.id === y.a.prompt_id),
    );
  const pick = usable[0];
  if (!pick) return null;
  const plain = (pick.a.raw_text as string)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")      // markdown links -> text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_#>`]+/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Start near the first business named, so the excerpt shows who AI picked.
  const first = pick.others[0] ? plain.indexOf(pick.others[0]) : -1;
  let start = first > 120 ? plain.lastIndexOf(". ", first - 1) + 2 : 0;
  if (start < 0 || first - start > 200) start = Math.max(0, first - 60);
  let excerpt = plain.slice(start, start + 420);
  if (start + 420 < plain.length) excerpt = excerpt.replace(/\s+\S*$/, "") + "…";
  if (start > 0) excerpt = "…" + excerpt;
  return {
    question: prompts.find((p) => p.id === pick.a.prompt_id)?.text ?? "",
    engine: pick.a.engine,
    excerpt,
    named: Boolean(pick.a.target_named),
    others: pick.others.slice(0, 6),
  };
}

export const CONSENT_TEXT = "Send me tips and updates to improve my AI visibility. Unsubscribe anytime.";

/** Save the email a visitor gave to unlock a report. Returns the lead id (kept in a cookie). */
export async function saveLead(input: { email: string; scanId: string; business?: { name?: string; city?: string }; consent: boolean; requesterHash: string }) {
  const { data, error } = await supabaseAdmin()
    .from("leads")
    .insert({
      email: input.email,
      scan_id: input.scanId,
      business_name: input.business?.name?.slice(0, 200),
      city: input.business?.city?.slice(0, 120),
      marketing_consent: input.consent,
      consent_text: input.consent ? CONSENT_TEXT : null,
      requester_hash: input.requesterHash,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

/**
 * An email from the free audit page, saved before the scan exists. Without the
 * newer columns (migration not run yet) it still saves the email.
 */
export async function saveAuditLead(input: { email: string; website: string; country: string; consent: boolean; requesterHash: string; source?: string }) {
  const base = {
    email: input.email,
    business_name: input.website.slice(0, 200),
    marketing_consent: input.consent,
    consent_text: input.consent ? CONSENT_TEXT : null,
    requester_hash: input.requesterHash,
  };
  const db = supabaseAdmin();
  let r = await db.from("leads").insert({ ...base, website: input.website, country: input.country, source: input.source ?? "free-audit" }).select("id").single();
  if (r.error && /column|PGRST204/i.test(`${r.error.code} ${r.error.message}`)) r = await db.from("leads").insert(base).select("id").single();
  if (r.error) throw r.error;
  return r.data.id as string;
}

/** A free-audit email given in the last few hours, not yet tied to a scan: tie it to this one. */
export async function attachLeadToScan(leadId: string | undefined, scanId: string) {
  if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId)) return;
  await supabaseAdmin()
    .from("leads")
    .update({ scan_id: scanId })
    .eq("id", leadId)
    .is("scan_id", null)
    .gte("created_at", new Date(Date.now() - 6 * 3600_000).toISOString());
}

/** Has this browser already given us an email (cookie holds a lead id)? */
export async function isKnownLead(leadId: string | undefined) {
  const valid = Boolean(leadId && /^[0-9a-f-]{36}$/i.test(leadId));
  const { data, error } = await supabaseAdmin()
    .from("leads")
    .select("id")
    .eq("id", valid ? leadId! : "00000000-0000-0000-0000-000000000000")
    .maybeSingle();
  // Until the leads table exists (migration not run yet), don't lock anyone out.
  if (error && /42P01|PGRST205|does not exist|could not find the table/i.test(`${error.code} ${error.message}`)) return true;
  return valid && Boolean(data);
}

/** The org's existing location for this business (same Google place, or same name + city). */
export async function findOrgLocation(orgId: string, b: { placeId?: string; name: string; city?: string }) {
  const db = supabaseAdmin();
  if (b.placeId) {
    const { data } = await db.from("locations").select("id").eq("org_id", orgId).eq("google_place_id", b.placeId).limit(1).maybeSingle();
    if (data) return data.id as string;
  }
  const { data } = await db.from("locations").select("id, city").eq("org_id", orgId).ilike("name", b.name.replace(/[%_]/g, "")).limit(5);
  return (data ?? []).find((l) => !b.city || (l.city ?? "").toLowerCase() === b.city.toLowerCase())?.id as string | undefined;
}

export async function orgLocationCount(orgId: string) {
  const { count } = await supabaseAdmin().from("locations").select("id", { count: "exact", head: true }).eq("org_id", orgId);
  return count ?? 0;
}
