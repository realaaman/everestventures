import { NextResponse, type NextRequest } from "next/server";
import { exampleAnswer, failScan, isKnownLead, isOwnerOf, scanByToken, scanHistory } from "@/lib/scan/store";
import { FREE_QUESTIONS, redactBusiness, redactReport } from "@/lib/scan/redact";
import { supabaseServer } from "@/lib/supabase/server";
import { buildFixes } from "@/lib/scan/fixes";
import type { Business, EngineId, ScanReport } from "@/lib/scan/types";

// Live progress + result for the results page (polled every ~1.5s while running).
export async function GET(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const found = await scanByToken(token);
  if (!found) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { scan, answers } = found;

  // A scan still "running" long after any scan should finish was cut off
  // (server time limit, deploy). Say so instead of spinning forever.
  if ((scan.status === "running" || scan.status === "queued") && Date.now() - Date.parse(scan.created_at) > 12 * 60_000) {
    const msg = "This scan was interrupted before it finished. Please run it again.";
    await failScan(scan.id, msg);
    scan.status = "failed";
    scan.error = msg;
  }

  const prompts = [...(scan.scan_prompts as { id: string; text: string; position: number }[])].sort((a, b) => a.position - b.position);
  const engines = scan.engines as EngineId[];

  // Live grid: for each prompt × engine, how many runs are in and how many named the business.
  const research = (scan.business as Business).research;
  const grid = prompts.map((p, i) => ({
    text: p.text,
    basis: research?.status === "done" ? (research.basis?.[i] ?? "") : "",
    cells: Object.fromEntries(
      engines.map((e) => {
        const runs = answers.filter((a) => a.prompt_id === p.id && a.engine === e);
        const scored = runs.filter((a) => !a.error && !a.no_answer);
        const positions = scored.filter((a) => a.target_named && a.target_position).map((a) => a.target_position as number);
        return [
          e,
          {
            done: runs.length,
            scored: scored.length,
            named: scored.filter((a) => a.target_named).length,
            best: positions.length ? Math.min(...positions) : null,
            failed: runs.length - scored.length,
          },
        ];
      }),
    ),
  }));

  // Reports saved before fix lists existed get theirs computed on read.
  let report = scan.status === "done" ? (scan.report as ScanReport | null) : null;
  if (report && !report.fixes) report = { ...report, fixes: buildFixes(scan.business as Business, report) };

  // Why engines failed, as a short code only (status + provider error code),
  // never the raw provider message.
  const issues: Partial<Record<EngineId, string>> = {};
  for (const a of answers) {
    const e = a.engine as EngineId;
    if (!a.error || issues[e]) continue;
    const status = /\b([45]\d\d)\b/.exec(a.error)?.[1];
    const code = /"(?:code|type)"\s*:\s*"([\w.-]{1,60})"/.exec(a.error)?.[1];
    issues[e] = [status ?? (/timeout|abort/i.test(a.error) ? "timeout" : "error"), code].filter(Boolean).join(" ");
  }

  const loc = scan.locations as unknown as { org_id: string | null } | null;
  // Full report only for the owner (signed in, location claimed into their org).
  const { data: auth } = await (await supabaseServer()).auth.getClaims();
  const full = await isOwnerOf(loc?.org_id, auth?.claims?.sub);
  const fullFixes = report?.fixes?.length ?? 0;
  if (!full) {
    grid.forEach((g, i) => {
      if (i >= FREE_QUESTIONS) g.text = g.basis = "";
    });
    report = redactReport(report);
  }
  // Trend and a real example answer, only once the scan is done.
  // Free reports unlock once the visitor has given an email (or is signed in).
  const signedIn = Boolean(auth?.claims?.sub);
  const needsEmail = !full && !signedIn && !(await isKnownLead(req.cookies.get("vb_lead")?.value));
  const gated = scan.status === "done" && needsEmail;
  if (gated) {
    report = null;
    grid.forEach((g) => (g.cells = {} as typeof g.cells));
  }
  const finished = scan.status === "done" && !gated;
  const [history, example] = finished
    ? await Promise.all([
        scan.is_sample ? Promise.resolve([]) : scanHistory(scan.location_id as string | null),
        exampleAnswer(scan.id as string, full ? prompts : prompts.slice(0, FREE_QUESTIONS)),
      ])
    : [[], null];

  return NextResponse.json(
    {
      status: scan.status,
      sample: scan.is_sample,
      business: full ? scan.business : redactBusiness(scan.business as Business),
      engines,
      done: answers.length,
      total: scan.total_answers,
      grid,
      report,
      error: scan.status === "failed" ? scan.error : null,
      claimed: Boolean(loc?.org_id),
      full,
      totalFixes: fullFixes,
      issues,
      // How the questions were chosen: live web research, never the raw notes.
      research: research
        ? { status: research.status, by: research.by ?? [], summary: gated ? "" : (research.summary ?? ""), sources: gated ? [] : (research.sources ?? []).slice(0, full ? 12 : 5) }
        : null,
      createdAt: scan.created_at,
      history,
      example,
      gated,
      needsEmail,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
