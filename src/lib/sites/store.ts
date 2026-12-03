import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";
import { placePhotos } from "@/lib/scan/business";
import type { Business, ScanReport } from "@/lib/scan/types";
import { slugify, validSlug, writeSite } from "./generate";
import { suggestTemplate } from "./themes";
import type { SiteContent, SiteRow } from "./types";

const COLS = "id, location_id, org_id, slug, template, palette, content, published, published_at, custom_domain, domain_status, automation, automated_at, tracked_at, synced_at, faq_at, updated_at";

/** Where a site lives: its custom domain when connected, else the free subdomain, else a path on the app. */
export function publicUrl(site: Pick<SiteRow, "slug" | "custom_domain" | "domain_status">) {
  if (site.custom_domain && site.domain_status === "active") return `https://${site.custom_domain}`;
  const root = sitesRoot();
  return root ? `https://${site.slug}.${root}` : `${siteUrl()}/s/${site.slug}`;
}
export const sitesRoot = () => (process.env.SITES_ROOT_DOMAIN ?? "").trim().toLowerCase().replace(/^\.+|\/+$/g, "") || null;

export const siteTag = (key: string) => `site:${key}`;

/** A published site by slug or custom domain (cached; the dashboard invalidates on change). */
export async function publicSite(key: string): Promise<SiteRow | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(siteTag(key));
  const db = supabaseAdmin();
  const q = db.from("sites").select(`${COLS}, locations(plan)`).eq("published", true);
  const { data } = await (key.includes(".") ? q.eq("custom_domain", key) : q.eq("slug", key)).maybeSingle();
  if (!data) return null;
  cacheTag(siteTag(data.id as string));
  const { locations, ...row } = data as unknown as SiteRow & { locations: { plan: string } | null };
  return { ...row, plan: locations?.plan ?? "free" };
}

/** Photo list for a site (cached an hour: Google photo names are short-lived). */
export async function sitePhotos(placeId: string) {
  "use cache";
  cacheLife("hours");
  return placePhotos(placeId).catch(() => []);
}

export function invalidateSite(site: Pick<SiteRow, "id" | "slug" | "custom_domain">, ...old: (string | null | undefined)[]) {
  for (const k of [site.id, site.slug, site.custom_domain, ...old]) if (k) revalidateTag(siteTag(k), { expire: 0 });
}

export async function siteForLocation(locationId: string) {
  const { data } = await supabaseAdmin().from("sites").select(COLS).eq("location_id", locationId).maybeSingle();
  return (data as SiteRow | null) ?? null;
}

export async function siteById(id: string) {
  const { data } = await supabaseAdmin().from("sites").select(COLS).eq("id", id).maybeSingle();
  return (data as SiteRow | null) ?? null;
}

/** The facts behind a location's site: its latest finished scan (business + the prompts customers ask). */
export async function locationFacts(locationId: string): Promise<{ business: Business; prompts: string[]; report: ScanReport | null } | null> {
  const { data } = await supabaseAdmin()
    .from("scans")
    .select("business, report, scan_prompts(text, position)")
    .eq("location_id", locationId)
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data?.business) return null;
  const prompts = [...((data.scan_prompts as { text: string; position: number }[] | null) ?? [])].sort((a, b) => a.position - b.position).map((p) => p.text);
  return { business: data.business as Business, prompts, report: (data.report as ScanReport | null) ?? null };
}

async function freeSlug(base: string) {
  const db = supabaseAdmin();
  const root = validSlug(base) ? base : `${base || "site"}-site`.replace(/^-/, "");
  for (let i = 0; i < 20; i++) {
    const s = i === 0 ? root : `${root.slice(0, 36)}-${i + 1}`;
    if (!validSlug(s)) continue;
    const { data } = await db.from("sites").select("id").eq("slug", s).maybeSingle();
    if (!data) return s;
  }
  return `${root.slice(0, 30)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Write (or rewrite) a location's site from its latest facts. */
export async function buildSite(locationId: string, orgId: string, fresh?: Business): Promise<SiteRow> {
  const facts = await locationFacts(locationId);
  const business = fresh ?? facts?.business;
  if (!business) throw new Error("Run a scan for this business first: the site is built from what the scan learns.");
  const written = await writeSite(business, facts?.prompts ?? []);
  const existing = await siteForLocation(locationId);
  const content: SiteContent = {
    ...written,
    showPhotos: existing?.content.showPhotos ?? true,
    pages: existing?.content.pages ?? [],
  };
  const db = supabaseAdmin();
  if (existing) {
    const { data, error } = await db.from("sites").update({ content, updated_at: new Date().toISOString() }).eq("id", existing.id).select(COLS).single();
    if (error) throw error;
    invalidateSite(data as SiteRow);
    return data as SiteRow;
  }
  const base = slugify(business.name);
  const slug = await freeSlug(base.length >= 3 ? base : slugify(`${business.name} ${business.city}`));
  const { data, error } = await db
    .from("sites")
    .insert({ location_id: locationId, org_id: orgId, slug, template: suggestTemplate(business.category), palette: "a", content })
    .select(COLS)
    .single();
  if (error) throw error;
  return data as SiteRow;
}

export async function logAutomation(site: SiteRow, actions: string[], patch: Record<string, unknown> = {}) {
  const runs = actions.length ? [{ at: new Date().toISOString(), actions }, ...(site.automation ?? [])].slice(0, 30) : site.automation;
  await supabaseAdmin().from("sites").update({ automation: runs, ...patch }).eq("id", site.id);
}
