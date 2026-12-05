import "server-only";
import { askOne } from "@/lib/scan/pipeline";
import { nameMatcher, normalize, sameBusiness, domainOf } from "@/lib/scan/names";
import { scanWebsite } from "@/lib/scan/website";
import type { Business, ScoredAnswer } from "@/lib/scan/types";
import { isEmailConfigured, sendEmail } from "@/lib/email/postmark";
import { geoReportEmail } from "@/lib/email/templates";
import { aiConfigured, readAnswers, variationsOf, writeInsights } from "./ai";
import { buildResult, corePrompt, evidenceText, type RivalSite, type SiteFacts } from "./build";
import { LANGUAGES } from "./config";
import { cleanUrl, isValid } from "./metrics";
import { isSafeHost } from "./safe-url";
import { failAnalysis, finishAnalysis, loadById, markReportSent, responseCount, saveBusiness, saveResponse, setStage } from "./store";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { GeoAnswer, GeoConfig, GeoResult } from "./types";

// One analysis, in stages. Each exported function is one durable step in the
// Inngest job (src/inngest/functions.ts) and the same functions run in-process
// when no queue is configured. Every number in the report comes from answers
// collected here; nothing is estimated or filled in.

export type Job = { promptIndex: number; variant: number; text: string; engine: GeoConfig["engines"][number]; run: number };
export type Plan = { brand: string; business: Business; jobs: Job[] };

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.visibloom.ai").replace(/\/$/, "");

function facts(scan: Awaited<ReturnType<typeof scanWebsite>> | null, error?: string): SiteFacts {
  if (!scan || !scan.pages.length) return { read: false, error: error ?? scan?.error ?? "We couldn’t read this website.", checks: [], blockedBots: scan?.blockedBots ?? [], pages: [] };
  return {
    read: true,
    checks: scan.checks.map((c) => ({ id: c.id, title: c.title, ok: c.ok, detail: c.detail, pages: c.pages })),
    blockedBots: scan.blockedBots,
    pages: scan.pages.map((p) => ({ url: p.url, title: p.title, h1: p.h1, words: p.words, hasFaq: p.hasFaq, schemaTypes: p.schemaTypes })),
  };
}

const domainName = (d: string) => {
  const root = d.replace(/^www\./, "").split(".")[0];
  return root.charAt(0).toUpperCase() + root.slice(1);
};

/** Stages 1–3: read the site, settle the brand name, write the wordings. */
export async function prepare(id: string): Promise<Plan> {
  const row = await loadById(id);
  const cfg = row.config;
  await setStage(id, 1);
  let scan: Awaited<ReturnType<typeof scanWebsite>> | null = null;
  let siteError: string | undefined;
  if (await isSafeHost(cfg.domain)) {
    scan = await scanWebsite(cfg.domain, 8, { deadlineMs: 20_000, reach: "online" }).catch(() => null);
  } else siteError = "This address doesn’t resolve to a public website, so we didn’t read it.";
  const site = facts(scan, siteError);

  await setStage(id, 2, { pagesRead: site.pages.length });
  const brand = (cfg.brand?.trim() || scan?.identity.name || scan?.businessName || domainName(cfg.domain)).slice(0, 80);
  await saveBusiness(id, { brand, summary: scan?.identity.description?.slice(0, 300) }, site);

  await setStage(id, 3, { pagesRead: site.pages.length });
  const wordings: string[][] = [];
  for (const p of cfg.prompts) {
    const extra = await variationsOf(p, cfg.variations, cfg.language).catch(() => []);
    // Drop rewordings that are the prompt again.
    wordings.push([p, ...extra.filter((v) => normalize(v) !== normalize(p))]);
  }

  const lang = LANGUAGES.find((l) => l.name === cfg.language);
  const business: Business = {
    name: brand,
    category: cfg.industry || "business",
    city: "",
    country: cfg.countryCode,
    searchCountry: cfg.country,
    market: cfg.country,
    reach: "online",
    website: cfg.domain,
    language: cfg.language,
    languageCode: lang?.code ?? "en",
  };
  const jobs: Job[] = [];
  wordings.forEach((ws, promptIndex) =>
    ws.forEach((text, variant) => {
      for (const engine of cfg.engines) for (let run = 0; run < cfg.runs; run++) jobs.push({ promptIndex, variant, text, engine, run });
    }),
  );
  await setStage(id, 4, { asked: 0, total: jobs.length });
  return { brand, business, jobs };
}

const NUMBERED = /^\s*(\d+)[.)]\s+/m;

/** A first reading without the AI reader: deterministic name matching. */
function firstRead(a: ScoredAnswer, job: Job, cfg: GeoConfig, brand: string): GeoAnswer {
  const aliasHit = cfg.aliases.some((x) => nameMatcher(x, { website: cfg.domain })(a.text));
  const domainHit = normalize(a.text).includes(normalize(cfg.domain.replace(/^www\./, "")));
  const named = !a.error && !a.noAnswer && (a.targetNamed || aliasHit || domainHit);
  const ordered = NUMBERED.test(a.text);
  return {
    promptIndex: job.promptIndex,
    variant: job.variant,
    run: job.run,
    engine: job.engine,
    prompt: job.text,
    model: a.model || undefined,
    text: a.text,
    citations: a.citations.map((c) => ({ url: cleanUrl(c.url), title: c.title, domain: c.domain || domainOf(c.url) })),
    noAnswer: a.noAnswer || undefined,
    error: a.error,
    at: new Date().toISOString(),
    named,
    position: named && ordered ? a.targetPosition : null,
    ordered,
    brands: a.businesses.filter((n) => !sameBusiness(n, brand)).map((name) => ({ name, recommended: ordered })).concat(named ? [{ name: brand, recommended: ordered }] : []),
    // Heuristic until the AI reader runs: named inside a numbered list.
    recommended: named && ordered && a.targetPosition !== null,
    sentiment: null,
    judgedBy: "heuristic",
  };
}

/** Stage 4: one question to one engine. Never throws. */
export async function ask(id: string, plan: Pick<Plan, "brand" | "business">, job: Job, cfg: GeoConfig, total: number) {
  const a = await askOne(plan.business, job.engine, { text: job.text, intent: "geo", weight: 1 }, job.promptIndex, job.run);
  const g = firstRead(a, job, cfg, plan.brand);
  await saveResponse(id, g, a.latencyMs);
  const asked = await responseCount(id);
  await setStage(id, 4, { asked, total });
  return { ok: !g.error && !g.noAnswer };
}

type ResponseRow = {
  prompt_index: number; variant: number; run: number; engine: GeoAnswer["engine"]; prompt: string; model: string | null; text: string | null;
  citations: GeoAnswer["citations"]; no_answer: boolean; error: string | null; created_at: string; parsed: Partial<GeoAnswer> | null;
};

async function loadAnswers(id: string): Promise<GeoAnswer[]> {
  const { data, error } = await supabaseAdmin().from("geo_responses").select("*").eq("analysis_id", id).order("prompt_index").order("variant").order("engine").order("run");
  if (error) throw error;
  return (data as ResponseRow[]).map((r) => ({
    promptIndex: r.prompt_index,
    variant: r.variant,
    run: r.run,
    engine: r.engine,
    prompt: r.prompt,
    model: r.model ?? undefined,
    text: r.text ?? "",
    citations: r.citations ?? [],
    noAnswer: r.no_answer || undefined,
    error: r.error ?? undefined,
    at: r.created_at,
    named: Boolean(r.parsed?.named),
    position: r.parsed?.position ?? null,
    ordered: Boolean(r.parsed?.ordered),
    brands: r.parsed?.brands ?? [],
    recommended: Boolean(r.parsed?.recommended),
    sentiment: r.parsed?.sentiment ?? null,
    judgedBy: r.parsed?.judgedBy ?? "heuristic",
  }));
}

/** Stages 5–6: the AI reader decides "recommended", sentiment and the brand list. */
export async function classify(id: string, brand: string) {
  const row = await loadById(id);
  const cfg = row.config;
  const all = await loadAnswers(id);
  const total = all.length;
  const failed = all.filter((a) => a.error).length;
  await setStage(id, 5, { asked: total, total, failed });
  if (!aiConfigured()) return { judged: 0 };
  let judged = 0;
  for (let p = 0; p < cfg.prompts.length; p++) {
    const valid = all.filter((a) => a.promptIndex === p && isValid(a));
    for (let i = 0; i < valid.length; i += 6) {
      const batch = valid.slice(i, i + 6);
      try {
        const read = await readAnswers(brand, cfg.aliases, cfg.prompts[p], batch.map((a) => a.text));
        await Promise.all(
          batch.map((a, k) => {
            const r = read[k];
            if (!r) return null;
            const brandInList = r.brands.some((b) => sameBusiness(b.name, brand) || cfg.aliases.some((x) => sameBusiness(b.name, x)));
            const named = a.named || brandInList;
            const brands = r.brands.map((b) => (sameBusiness(b.name, brand) || cfg.aliases.some((x) => sameBusiness(b.name, x)) ? { ...b, name: brand } : b));
            const next: GeoAnswer = {
              ...a,
              named,
              position: named && a.ordered ? (a.position ?? (brands.findIndex((b) => b.name === brand) + 1 || null)) : null,
              brands,
              recommended: named && r.recommended,
              sentiment: named && r.sentiment !== "none" ? (r.sentiment as GeoAnswer["sentiment"]) : null,
              judgedBy: "ai",
            };
            judged++;
            return saveResponse(id, next);
          }),
        );
      } catch (e) {
        console.error("geo classify batch failed", e);
      }
    }
  }
  await setStage(id, 6, { asked: total, total, failed });
  return { judged };
}

/** Stage 7: read the leading competitor's site (the gap analysis compares against it). */
export async function rival(id: string, brand: string): Promise<RivalSite | null> {
  const row = await loadById(id);
  await setStage(id, 7, row.progress);
  const answers = await loadAnswers(id);
  const draft = buildResult({ cfg: row.config, brand, answers, site: { read: false, checks: [], blockedBots: [], pages: [] } });
  const leader = corePrompt(draft.prompts)?.leaderboard.find((b) => !b.you && b.domain) ?? draft.leaderboard.find((b) => !b.you && b.domain);
  if (!leader?.domain || !(await isSafeHost(leader.domain))) return null;
  const scan = await scanWebsite(leader.domain, 5, { deadlineMs: 15_000, reach: "online" }).catch(() => null);
  return { name: leader.name, domain: leader.domain, facts: facts(scan) };
}

/** Stages 8–9: score, write the insights from the evidence, store, email. */
export async function finish(id: string, brand: string, rivalSite: RivalSite | null) {
  const row = await loadById(id);
  await setStage(id, 8, row.progress);
  const answers = await loadAnswers(id);
  const { data } = await supabaseAdmin().from("geo_analyses").select("site").eq("id", id).single();
  const site = (data?.site as SiteFacts | null) ?? { read: false, checks: [], blockedBots: [], pages: [] };
  const valid = answers.filter(isValid).length;
  if (!valid) {
    await failAnalysis(id, "None of the AI engines returned a usable answer. This is usually temporary: please try again in a few minutes.");
    return null;
  }
  const base = { cfg: row.config, brand, answers, site, rival: rivalSite ?? undefined, createdAt: row.created_at };
  let result: GeoResult = buildResult(base);
  await setStage(id, 9, row.progress);
  if (aiConfigured()) {
    const insights = await writeInsights(evidenceText(result)).catch((e) => {
      console.error("geo insights failed", e);
      return null;
    });
    if (insights) result = buildResult({ ...base, insights });
  }
  await finishAnalysis(id, result);
  await emailReport(id).catch((e) => console.error("geo email failed", e));
  return { visibility: result.overall.visibility.score };
}

export async function emailReport(id: string) {
  const row = await loadById(id);
  if (!row.email || !row.result || row.report_sent_at || !isEmailConfigured()) return;
  const r = row.result;
  const msg = geoReportEmail({
    site: siteUrl(),
    url: `${siteUrl()}/geo-rank-tracker/r/${row.token}`,
    brand: r.brand,
    prompts: r.config.prompts,
    visibility: r.overall.visibility.score,
    mention: r.overall.rates.mention,
    valid: r.totals.valid,
    leader: r.leaderboard.find((b) => !b.you)?.name,
    opportunity: r.summary.opportunity,
  });
  const sent = await sendEmail({ to: row.email, ...msg, tag: "geo-report" });
  if (sent.ok) await markReportSent(id);
}

/** Everything in one process, for when no job queue is configured. */
export async function runInProcess(id: string) {
  try {
    const plan = await prepare(id);
    const cfg = (await loadById(id)).config;
    let next = 0;
    const worker = async () => {
      while (next < plan.jobs.length) {
        const job = plan.jobs[next++];
        await ask(id, plan, job, cfg, plan.jobs.length);
      }
    };
    await Promise.all(Array.from({ length: Math.min(8, plan.jobs.length) }, worker));
    await classify(id, plan.brand);
    const r = await rival(id, plan.brand).catch(() => null);
    await finish(id, plan.brand, r);
  } catch (e) {
    console.error("geo analysis failed", e);
    await failAnalysis(id, "The analysis couldn’t finish. Please try again.");
  }
}
