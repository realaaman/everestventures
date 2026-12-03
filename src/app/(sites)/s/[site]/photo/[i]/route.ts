import { photoUrl } from "@/lib/scan/business";
import { sitePhotos } from "@/lib/sites/store";
import { loadSite } from "../../load";

// A site's Google photo: we look up a fresh, short-lived image URL and redirect
// to it, so the Places key never reaches the browser.
export async function GET(_: Request, { params }: { params: Promise<{ site: string; i: string }> }) {
  const { site: key, i } = await params;
  const live = await loadSite(key);
  const idx = Number(i);
  const placeId = live?.site.content.placeId;
  if (!live || !placeId || !live.site.content.showPhotos || !Number.isInteger(idx) || idx < 0 || idx > 4) return new Response("Not found", { status: 404 });
  const photo = (await sitePhotos(placeId))[idx];
  const url = photo && (await photoUrl(photo.name));
  if (!url) return new Response("Not found", { status: 404 });
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "public, max-age=1800, s-maxage=1800" } });
}
