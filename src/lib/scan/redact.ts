import type { Business, ScanReport } from "./types";

// What a free (not signed-in / not owner) visitor sees. Enforced on the server,
// so locked content never reaches the browser.
export const FREE_QUESTIONS = 3;
export const FREE_FIXES = 3;
export const FREE_SITE_ISSUES = 3;

export function redactReport(r: ScanReport | null): ScanReport | null {
  if (!r) return r;
  return {
    ...r,
    prompts: r.prompts.map((p, i) => (i < FREE_QUESTIONS ? p : { ...p, text: "" })),
    fixes: r.fixes?.slice(0, FREE_FIXES).map((f) => ({ ...f, promptIndexes: f.promptIndexes.filter((i) => i < FREE_QUESTIONS) })),
  };
}

export function redactBusiness(b: Business): Business {
  if (!b.site?.checks) return b;
  let shown = 0;
  const checks = [...b.site.checks]
    .sort((a, z) => Number(a.ok) - Number(z.ok) || z.weight - a.weight)
    .map((c) => {
      if (c.ok) return c;
      if (shown++ < FREE_SITE_ISSUES) return c;
      return { ...c, detail: "", pages: undefined };
    });
  return { ...b, site: { ...b.site, checks } };
}
