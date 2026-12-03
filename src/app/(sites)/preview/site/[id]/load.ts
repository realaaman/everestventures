import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { sitePhotos } from "@/lib/sites/store";
import { isTemplate } from "@/lib/sites/themes";
import type { SiteRow, TemplateId } from "@/lib/sites/types";

/** A site its owner may preview (RLS: org members only), published or not. */
export async function previewSite(id: string) {
  await requireUser("/dashboard?view=website");
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await (await supabaseServer()).from("sites").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return data as SiteRow;
}

export async function previewPhotos(site: SiteRow) {
  if (!site.content.showPhotos || !site.content.placeId) return { urls: [] as string[], site };
  const list = (await sitePhotos(site.content.placeId)).slice(0, 5);
  const credits = [...new Set(list.map((p) => p.author).filter(Boolean) as string[])];
  return { urls: list.map((_, i) => `/preview/site/${site.id}/photo/${i}`), site: { ...site, content: { ...site.content, photoCredits: credits } } };
}

export function overrides(sp: { t?: string; p?: string }) {
  return { template: isTemplate(sp.t) ? (sp.t as TemplateId) : undefined, palette: sp.p && /^[a-c]$/.test(sp.p) ? sp.p : undefined };
}
