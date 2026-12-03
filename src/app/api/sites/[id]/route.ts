import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { json, siteAccess, upgradeNeeded } from "@/lib/sites/access";
import { pingIndexNow } from "@/lib/sites/automation";
import { validSlug } from "@/lib/sites/generate";
import { invalidateSite, publicUrl } from "@/lib/sites/store";
import { isTemplate } from "@/lib/sites/themes";
import type { SiteContent } from "@/lib/sites/types";

type Params = { params: Promise<{ id: string }> };

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
const list = <T,>(v: unknown, max: number, map: (x: Record<string, unknown>) => T | null): T[] | undefined =>
  Array.isArray(v) ? (v.slice(0, max).map((x) => (x && typeof x === "object" ? map(x as Record<string, unknown>) : null)).filter(Boolean) as T[]) : undefined;

// Edit the design, the copy, the address or publish state. Review quotes can be
// hidden or reordered, never rewritten.
export async function PATCH(req: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  const { site, limits } = acc;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (b.template !== undefined) {
    if (!isTemplate(b.template)) return json({ error: "Unknown design." }, 400);
    patch.template = b.template;
  }
  if (b.palette !== undefined) {
    if (typeof b.palette !== "string" || !/^[a-c]$/.test(b.palette)) return json({ error: "Unknown palette." }, 400);
    patch.palette = b.palette;
  }
  if (b.slug !== undefined) {
    const slug = s(b.slug, 40)?.toLowerCase() ?? "";
    if (!validSlug(slug)) return json({ error: "Use 3–40 lowercase letters, numbers and single dashes." }, 400);
    if (slug !== site.slug) {
      const { data } = await supabaseAdmin().from("sites").select("id").eq("slug", slug).maybeSingle();
      if (data) return json({ error: "That address is taken." }, 409);
      patch.slug = slug;
    }
  }
  if (b.published !== undefined) {
    if (b.published === true && !limits.publish) return upgradeNeeded("Publishing your website");
    patch.published = b.published === true;
    if (b.published === true && !site.published) patch.published_at = new Date().toISOString();
  }

  const c = b.content as Record<string, unknown> | undefined;
  if (c && typeof c === "object") {
    const next: SiteContent = { ...site.content };
    for (const k of ["tagline", "headline", "subheadline", "cta"] as const) {
      const v = s(c[k], k === "subheadline" ? 400 : 120);
      if (v) next[k] = v;
    }
    const about = Array.isArray(c.about) ? c.about.map((p) => s(p, 1200)).filter(Boolean) as string[] : undefined;
    if (about?.length) next.about = about.slice(0, 4);
    const services = list(c.services, 12, (x) => (s(x.name, 80) ? { name: s(x.name, 80)!, description: s(x.description, 300) ?? "" } : null));
    if (services) next.services = services;
    const highlights = list(c.highlights, 4, (x) => (s(x.title, 60) ? { title: s(x.title, 60)!, body: s(x.body, 300) ?? "" } : null));
    if (highlights) next.highlights = highlights;
    const faqs = list(c.faqs, 12, (x) => (s(x.q, 200) && s(x.a, 800) ? { q: s(x.q, 200)!, a: s(x.a, 800)! } : null));
    if (faqs) next.faqs = faqs;
    const areas = Array.isArray(c.areas) ? (c.areas.map((a) => s(a, 60)).filter(Boolean) as string[]).slice(0, 10) : undefined;
    if (areas) next.areas = areas;
    const seo = c.seo as Record<string, unknown> | undefined;
    if (seo && typeof seo === "object") next.seo = { title: s(seo.title, 70) || next.seo.title, description: s(seo.description, 170) || next.seo.description };
    if (typeof c.showPhotos === "boolean") next.showPhotos = c.showPhotos;
    // Reviews: keep only quotes that are already on the site (hide / reorder).
    if (Array.isArray(c.reviews)) {
      const keep = c.reviews.map((q) => site.content.reviews.find((r) => r.quote === (q as { quote?: string })?.quote)).filter(Boolean) as SiteContent["reviews"];
      next.reviews = keep;
    }
    if (Array.isArray(c.pageOrder)) {
      const order = c.pageOrder as string[];
      next.pages = site.content.pages.filter((p) => order.includes(p.slug)).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
    }
    patch.content = next;
  }

  const { data, error } = await supabaseAdmin().from("sites").update(patch).eq("id", site.id).select("*").single();
  if (error) return json({ error: error.message }, 500);
  invalidateSite(data, site.slug, site.custom_domain);
  if (data.published && limits.indexNow && (patch.content || patch.published)) {
    await pingIndexNow(data, ["/", "/llms.txt"]).catch(() => null);
  }
  return json({ site: data, url: publicUrl(data) });
}
