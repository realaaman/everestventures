import "server-only";
import { randomBytes } from "node:crypto";
import { isSupabaseConfigured } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { GeoProgress } from "./stages";
import type { GeoAnswer, GeoConfig, GeoResult } from "./types";

// geo_analyses / geo_responses, service role only. Reports are reached by an
// unguessable token; nothing here is listed or indexed.

export type GeoRow = {
  id: string;
  token: string;
  created_at: string;
  finished_at: string | null;
  expires_at: string;
  revoked: boolean;
  email: string | null;
  lead_id: string | null;
  status: "queued" | "running" | "done" | "failed";
  stage: number;
  progress: GeoProgress;
  config: GeoConfig;
  business: { brand: string; summary?: string } | null;
  result: GeoResult | null;
  error: string | null;
  report_sent_at: string | null;
};

const db = () => supabaseAdmin();

export const cacheKey = (c: GeoConfig) =>
  JSON.stringify([c.domain, c.brand ?? "", c.prompts.map((p) => p.trim().toLowerCase()), [...c.engines].sort(), c.countryCode, c.language, c.runs, c.variations]);

export async function createAnalysis(input: { config: GeoConfig; requesterHash: string; userId?: string; orgId?: string; leadId?: string; email: string }) {
  const token = randomBytes(18).toString("base64url");
  const { data, error } = await db()
    .from("geo_analyses")
    .insert({
      token,
      requester_hash: input.requesterHash,
      user_id: input.userId ?? null,
      org_id: input.orgId ?? null,
      lead_id: input.leadId ?? null,
      email: input.email,
      cache_key: cacheKey(input.config),
      config: input.config,
    })
    .select("id, token")
    .single();
  if (error) throw error;
  return data as { id: string; token: string };
}

/** A finished analysis with the same settings from the last few hours (no new AI calls needed). */
export async function cachedAnalysis(config: GeoConfig, hours: number) {
  if (!hours) return null;
  const { data } = await db()
    .from("geo_analyses")
    .select("token")
    .eq("cache_key", cacheKey(config))
    .eq("status", "done")
    .eq("revoked", false)
    .gte("created_at", new Date(Date.now() - hours * 3600_000).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.token as string | undefined) ?? null;
}

/** One in flight with the same settings: send the visitor there instead of starting another. */
export async function runningAnalysis(config: GeoConfig, requesterHash: string) {
  const { data } = await db()
    .from("geo_analyses")
    .select("token")
    .eq("cache_key", cacheKey(config))
    .eq("requester_hash", requesterHash)
    .in("status", ["queued", "running"])
    .gte("created_at", new Date(Date.now() - 30 * 60_000).toISOString())
    .limit(1)
    .maybeSingle();
  return (data?.token as string | undefined) ?? null;
}

export async function analysesToday(requesterHash: string) {
  const { count } = await db()
    .from("geo_analyses")
    .select("id", { count: "exact", head: true })
    .eq("requester_hash", requesterHash)
    .gte("created_at", new Date(Date.now() - 24 * 3600_000).toISOString());
  return count ?? 0;
}

export async function loadById(id: string) {
  const { data, error } = await db().from("geo_analyses").select("*").eq("id", id).single();
  if (error) throw error;
  return data as GeoRow;
}

export async function loadByToken(token: string) {
  if (!isSupabaseConfigured || !/^[A-Za-z0-9_-]{16,40}$/.test(token)) return null;
  const { data } = await db().from("geo_analyses").select("*").eq("token", token).maybeSingle();
  const row = data as GeoRow | null;
  if (!row || row.revoked || new Date(row.expires_at).getTime() < Date.now()) return null;
  return row;
}

export async function setStage(id: string, stage: number, progress: GeoProgress = {}) {
  await db().from("geo_analyses").update({ status: "running", stage, progress }).eq("id", id);
}

export async function saveBusiness(id: string, business: GeoRow["business"], site: unknown) {
  await db().from("geo_analyses").update({ business, site }).eq("id", id);
}

export async function saveResponse(analysisId: string, a: GeoAnswer, latencyMs?: number) {
  const parsed = { named: a.named, position: a.position, ordered: a.ordered, brands: a.brands, recommended: a.recommended, sentiment: a.sentiment, judgedBy: a.judgedBy };
  await db()
    .from("geo_responses")
    .upsert(
      {
        analysis_id: analysisId,
        prompt_index: a.promptIndex,
        variant: a.variant,
        run: a.run,
        engine: a.engine,
        prompt: a.prompt,
        model: a.model ?? null,
        text: a.text.slice(0, 20000),
        citations: a.citations.slice(0, 40),
        no_answer: Boolean(a.noAnswer),
        error: a.error ?? null,
        latency_ms: latencyMs ?? null,
        parsed,
      },
      { onConflict: "analysis_id,prompt_index,variant,run,engine" },
    );
}

export async function responseCount(analysisId: string) {
  const { count } = await db().from("geo_responses").select("id", { count: "exact", head: true }).eq("analysis_id", analysisId);
  return count ?? 0;
}

export async function finishAnalysis(id: string, result: GeoResult) {
  // The answers are kept in geo_responses; the stored result carries them too so a report loads in one read.
  const { error } = await db().from("geo_analyses").update({ status: "done", stage: 9, result, finished_at: new Date().toISOString(), error: null }).eq("id", id);
  if (error) throw error;
}

export async function failAnalysis(id: string, message: string) {
  await db().from("geo_analyses").update({ status: "failed", error: message.slice(0, 300), finished_at: new Date().toISOString() }).eq("id", id);
}

export async function markReportSent(id: string) {
  await db().from("geo_analyses").update({ report_sent_at: new Date().toISOString() }).eq("id", id).is("report_sent_at", null);
}
