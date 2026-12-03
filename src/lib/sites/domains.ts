import "server-only";

// Custom domains through the Vercel API: the business points DNS at Vercel,
// Vercel issues the certificate, and our proxy serves their site on that host.

const API = "https://api.vercel.com";
export const domainsConfigured = () => Boolean(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID);

async function vercel<T>(path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const team = process.env.VERCEL_TEAM_ID ? `${path.includes("?") ? "&" : "?"}teamId=${encodeURIComponent(process.env.VERCEL_TEAM_ID)}` : "";
  const res = await fetch(`${API}${path}${team}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  return { ok: res.ok, status: res.status, data: (await res.json().catch(() => ({}))) as T };
}

/** "https://WWW.Joes-Dental.com/" → "joes-dental.com"; null if it isn't a domain we can host. */
export function normalizeDomain(input: string): string | null {
  let h = input.trim().toLowerCase();
  h = h.replace(/^[a-z]+:\/\//, "").replace(/[/?#].*$/, "").replace(/:\d+$/, "").replace(/\.$/, "").replace(/^www\./, "");
  if (h.length > 253 || !/^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/.test(h)) return null;
  if (!/\.[a-z]{2,}$/.test(h) && !/\.xn--/.test(h)) return null;
  if (/(^|\.)(vercel\.app|visibloom\.site|localhost)$/.test(h)) return null;
  return h;
}

/** Is it a bare domain (needs an A record) rather than a subdomain (CNAME)? Good enough for the common TLDs. */
export function isApex(domain: string) {
  const parts = domain.split(".");
  const twoPartTld = /^(co|com|net|org|gov|ac|edu)\.[a-z]{2}$/.test(parts.slice(-2).join("."));
  return parts.length === (twoPartTld ? 3 : 2);
}

type VErr = { error?: { code?: string; message?: string } };

/** Add the domain (and www → it) to the project. Safe to call again. */
export async function addDomain(domain: string) {
  const pid = encodeURIComponent(process.env.VERCEL_PROJECT_ID!);
  const r = await vercel<VErr>(`/v10/projects/${pid}/domains`, { method: "POST", body: JSON.stringify({ name: domain }) });
  if (!r.ok) {
    // Already on this project is fine; anything else (e.g. used by another Vercel account) is not.
    const mine = await vercel(`/v9/projects/${pid}/domains/${encodeURIComponent(domain)}`);
    if (!mine.ok) throw new Error(r.data.error?.message ?? `Vercel said ${r.status}`);
  }
  if (isApex(domain)) {
    await vercel(`/v10/projects/${pid}/domains`, { method: "POST", body: JSON.stringify({ name: `www.${domain}`, redirect: domain, redirectStatusCode: 308 }) }).catch(() => null);
  }
}

export async function removeDomain(domain: string) {
  const pid = encodeURIComponent(process.env.VERCEL_PROJECT_ID!);
  for (const d of isApex(domain) ? [`www.${domain}`, domain] : [domain]) {
    await vercel(`/v9/projects/${pid}/domains/${encodeURIComponent(d)}`, { method: "DELETE" }).catch(() => null);
  }
}

export type DnsRecord = { type: "A" | "CNAME" | "TXT"; name: string; value: string; why: string };
export type DomainState = { status: "active" | "pending" | "error"; records: DnsRecord[]; message?: string };

/** Where the domain stands, and exactly which DNS records still need adding. */
export async function domainState(domain: string): Promise<DomainState> {
  const pid = encodeURIComponent(process.env.VERCEL_PROJECT_ID!);
  const [proj, conf] = await Promise.all([
    vercel<VErr & { verified?: boolean; verification?: { type: string; domain: string; value: string }[] }>(`/v9/projects/${pid}/domains/${encodeURIComponent(domain)}`),
    vercel<VErr & { misconfigured?: boolean; recommendedIPv4?: { rank: number; value: string[] }[]; recommendedCNAME?: { rank: number; value: string }[] }>(`/v6/domains/${encodeURIComponent(domain)}/config`),
  ]);
  if (!proj.ok) return { status: "error", records: [], message: proj.data.error?.message ?? "Domain not found on the project." };

  const records: DnsRecord[] = [];
  const apex = isApex(domain);
  const sub = apex ? "@" : domain.split(".").slice(0, -2).join(".");
  if (conf.data.misconfigured !== false) {
    if (apex) {
      const ip = conf.data.recommendedIPv4?.sort((a, b) => a.rank - b.rank)[0]?.value[0] ?? "76.76.21.21";
      records.push({ type: "A", name: "@", value: ip, why: "Points your domain at your new site" });
      const cname = conf.data.recommendedCNAME?.sort((a, b) => a.rank - b.rank)[0]?.value ?? "cname.vercel-dns.com";
      records.push({ type: "CNAME", name: "www", value: cname.replace(/\.$/, ""), why: "So www works too" });
    } else {
      const cname = conf.data.recommendedCNAME?.sort((a, b) => a.rank - b.rank)[0]?.value ?? "cname.vercel-dns.com";
      records.push({ type: "CNAME", name: sub, value: cname.replace(/\.$/, ""), why: "Points this address at your new site" });
    }
  }
  if (proj.data.verified === false) {
    for (const v of proj.data.verification ?? []) {
      records.push({ type: v.type as DnsRecord["type"], name: v.domain.replace(new RegExp(`\\.?${domain.replace(/\./g, "\\.")}$`), "") || "@", value: v.value, why: "Proves you own the domain" });
    }
    // Ask Vercel to check again now (no-op if records aren't there yet).
    await vercel(`/v9/projects/${pid}/domains/${encodeURIComponent(domain)}/verify`, { method: "POST" }).catch(() => null);
  }
  const active = proj.data.verified !== false && conf.data.misconfigured === false;
  return { status: active ? "active" : "pending", records: active ? [] : records };
}
