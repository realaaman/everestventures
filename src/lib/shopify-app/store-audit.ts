import "server-only";
import { scanWebsite } from "@/lib/scan/website";
import type { CheckId, SiteCheck } from "@/lib/scan/types";
import { adminGraphql } from "./admin";

// Store-wide AI readiness: we read the storefront the way AI crawlers do, using Visibloom's website audit.
// Local-business checks (address, service areas, phone) don't apply to online stores and are left out.

const SKIP: CheckId[] = ["schema-local", "nap", "phone-visible", "service-pages", "areas", "markets"];

export async function storeDomain(shop: string, token: string): Promise<{ name: string; url: string }> {
  const d = await adminGraphql<{ shop: { name: string; primaryDomain: { url: string } } }>(shop, token, `{ shop { name primaryDomain { url } } }`);
  return { name: d.shop.name, url: d.shop.primaryDomain.url };
}

export type StoreAudit = { url: string; score: number; passed: number; total: number; checks: SiteCheck[]; locked: boolean; pagesRead: number; error?: string };

export async function auditStore(url: string): Promise<StoreAudit> {
  const scan = await scanWebsite(url, 12, { reach: "online", deadlineMs: 45_000 });
  const home = scan.pages[0];
  // Shopify shows a password page while a store isn't open yet: crawlers (and we) see only that page.
  const locked = !!home && (/\/password\b/.test(home.url) || /opening soon|enter store using password|password/i.test(home.title ?? ""));
  const checks = scan.checks.filter((c) => !SKIP.includes(c.id)).sort((a, b) => Number(a.ok) - Number(b.ok) || b.weight - a.weight);
  const total = checks.reduce((n, c) => n + c.weight, 0);
  const got = checks.filter((c) => c.ok).reduce((n, c) => n + c.weight, 0);
  return {
    url: scan.origin || url,
    score: total ? Math.round((got / total) * 100) : 0,
    passed: checks.filter((c) => c.ok).length,
    total: checks.length,
    checks,
    locked,
    pagesRead: scan.pages.length,
    error: scan.error,
  };
}
