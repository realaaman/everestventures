import "server-only";
import { headers } from "next/headers";
import { publicSite, publicUrl, sitePhotos } from "@/lib/sites/store";
import { SITE_TIERS, tierOf } from "@/lib/sites/tiers";
import type { SiteRow } from "@/lib/sites/types";

export const HOST_HEADER = "x-vb-site-host";

/** A live site for a request: null when it doesn't exist, isn't published or its plan lapsed. */
export async function loadSite(key: string) {
  const viaHost = (await headers()).get(HOST_HEADER) === "1"; // request-time only, never prerendered
  const k = decodeURIComponent(key).toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9.-]{1,253}$/.test(k)) return null;
  const row = await publicSite(k);
  if (!row) return null;
  const tier = tierOf(row.plan);
  if (!SITE_TIERS[tier].publish) return null;
  return { site: row, tier, base: viaHost ? "" : `/s/${row.slug}`, url: publicUrl(row) };
}

/** Photo URLs (through our proxy) plus their Google attributions. */
export async function photosFor(site: SiteRow, base: string): Promise<{ urls: string[]; site: SiteRow }> {
  if (!site.content.showPhotos || !site.content.placeId) return { urls: [], site };
  const list = (await sitePhotos(site.content.placeId)).slice(0, 5);
  const credits = [...new Set(list.map((p) => p.author).filter(Boolean) as string[])];
  return { urls: list.map((_, i) => `${base}/photo/${i}`), site: { ...site, content: { ...site.content, photoCredits: credits } } };
}
