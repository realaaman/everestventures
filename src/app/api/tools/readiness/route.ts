import { NextResponse, type NextRequest } from "next/server";
import { scanWebsite } from "@/lib/scan/website";
import { body, publicDomain, throttle } from "@/lib/tools/server/gate";

// AI readiness checker: the same website checks the full audit runs, scored
// by weight. No AI calls; just what we can observe on the site.

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 12);
  if (limited) return limited;
  const d = await publicDomain((await body(req)).domain);
  if ("error" in d) return d.error;

  const scan = await scanWebsite(d.domain, 12, { deadlineMs: 18_000 });
  if (!scan.pages.length) return NextResponse.json({ error: scan.error ?? "We couldn’t read that website." }, { status: 422 });

  const total = scan.checks.reduce((s, c) => s + c.weight, 0);
  const got = scan.checks.filter((c) => c.ok).reduce((s, c) => s + c.weight, 0);
  return NextResponse.json({
    origin: scan.origin,
    name: scan.businessName ?? null,
    score: total ? Math.round((got / total) * 100) : 0,
    pagesRead: scan.pages.length,
    checks: scan.checks.map((c) => ({ id: c.id, ok: c.ok, weight: c.weight, title: c.title, detail: c.detail, pages: c.pages ?? [] })),
  });
}
