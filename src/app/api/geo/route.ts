import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { requester } from "@/lib/scan/access";
import { cleanDomain } from "@/lib/scan/research";
import { saveAuditLead } from "@/lib/scan/store";
import { COUNTRY_CODES, GEO_LIMITS, GOALS, LANGUAGES } from "@/lib/geo/config";
import { dispatchGeo } from "@/lib/geo/dispatch";
import { liveEngines } from "@/lib/geo/engines";
import { isSafeHost } from "@/lib/geo/safe-url";
import { analysesToday, cachedAnalysis, createAnalysis, runningAnalysis } from "@/lib/geo/store";
import type { GeoConfig, Goal } from "@/lib/geo/types";
import type { EngineId } from "@/lib/scan/types";

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
const MAX_ANSWERS = Math.max(20, Number(process.env.GEO_MAX_ANSWERS) || 300);
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");
const list = (v: unknown, max: number, len: number) => (Array.isArray(v) ? v.map((x) => clean(x, len)).filter(Boolean) : []).filter((x, i, a) => a.indexOf(x) === i).slice(0, max);

// Starts a GEO Rank Tracker analysis. Free visitors get a small sample a few
// times a day; signed-in paying accounts get the larger one.
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "The tracker isn’t switched on yet." }, { status: 503 });
  const live = liveEngines();
  if (!live.length) return NextResponse.json({ error: "The AI engines aren’t connected yet, so we can’t measure real answers. Please check back soon." }, { status: 503 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = clean(body.email, 254).toLowerCase();
  if (!EMAIL.test(email)) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  const domain = cleanDomain(clean(body.domain, 300));
  if (!domain || !domain.includes(".")) return NextResponse.json({ error: "Please enter your website, like yourbusiness.com." }, { status: 400 });
  if (!(await isSafeHost(domain))) return NextResponse.json({ error: "We couldn’t find a public website at that address. Check the spelling and try again." }, { status: 400 });

  const r = await requester(req);
  const paid = r.paying;
  const lim = paid ? GEO_LIMITS.paid : GEO_LIMITS.free;
  const prompts = list(body.prompts, lim.prompts, 200).filter((p) => p.length >= 4);
  if (!prompts.length) return NextResponse.json({ error: "Add at least one prompt to check." }, { status: 400 });
  if (list(body.prompts, 50, 200).length > lim.prompts) {
    return NextResponse.json({ error: `The free tracker checks up to ${lim.prompts} prompts at a time. Remove some, or sign in to check more.` }, { status: 400 });
  }
  const wanted = list(body.engines, 10, 30).filter((e): e is EngineId => (live as string[]).includes(e));
  const engines = (wanted.length ? wanted : [live.includes("chatgpt") ? "chatgpt" : live[0]]).slice(0, lim.engines);
  const country = typeof body.country === "string" && COUNTRY_CODES[body.country] ? body.country : "United States";
  const language = LANGUAGES.find((l) => l.name === body.language)?.name ?? "English";
  const goal: Goal = GOALS.some((g) => g.id === body.goal) ? (body.goal as Goal) : "all";

  // Keep each analysis to a sensible number of AI calls: trim repeats first, then rewordings.
  let runs = lim.runs;
  let variations = lim.variations;
  const size = () => prompts.length * (1 + variations) * engines.length * runs;
  while (size() > MAX_ANSWERS && runs > 2) runs--;
  while (size() > MAX_ANSWERS && variations > 0) variations--;
  while (size() > MAX_ANSWERS && runs > 1) runs--;

  const config: GeoConfig = {
    domain,
    brand: clean(body.brand, 80) || undefined,
    aliases: list(body.aliases, 5, 80),
    competitors: list(body.competitors, 5, 120).map((d) => cleanDomain(d)).filter((d): d is string => Boolean(d && d.includes("."))),
    industry: clean(body.industry, 80) || undefined,
    goal,
    prompts,
    engines,
    country,
    countryCode: COUNTRY_CODES[country],
    language,
    runs,
    variations,
    paid,
  };

  // Same settings already running for this visitor, or finished recently: reuse it.
  const running = await runningAnalysis(config, r.hash);
  if (running) return NextResponse.json({ token: running, next: `/geo-rank-tracker/r/${running}` });
  const cached = await cachedAnalysis(config, GEO_LIMITS.cacheHours);
  if (cached) return NextResponse.json({ token: cached, next: `/geo-rank-tracker/r/${cached}`, cached: true });

  if (!paid && !r.admin && (await analysesToday(r.hash)) >= GEO_LIMITS.free.perDay) {
    return NextResponse.json({ error: "You’ve used today’s free checks. Try again tomorrow, or create an account to track prompts continuously." }, { status: 429 });
  }

  try {
    let leadId: string | undefined;
    try {
      leadId = await saveAuditLead({ email, website: domain, country, consent: body.consent === true, requesterHash: r.hash, source: "geo-rank-tracker" });
    } catch (e) {
      console.error("geo lead save failed", e);
    }
    const a = await createAnalysis({ config, requesterHash: r.hash, userId: r.userId, orgId: r.orgId, leadId, email });
    await dispatchGeo(a.id);
    return NextResponse.json({ token: a.token, next: `/geo-rank-tracker/r/${a.token}` });
  } catch (e) {
    console.error("geo start failed", e);
    return NextResponse.json({ error: "We couldn’t start the analysis just now. Please try again." }, { status: 500 });
  }
}
