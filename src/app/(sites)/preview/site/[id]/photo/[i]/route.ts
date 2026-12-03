import { photoUrl } from "@/lib/scan/business";
import { sitePhotos } from "@/lib/sites/store";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(_: Request, { params }: { params: Promise<{ id: string; i: string }> }) {
  const { id, i } = await params;
  const idx = Number(i);
  if (!/^[0-9a-f-]{36}$/.test(id) || !Number.isInteger(idx) || idx < 0 || idx > 4) return new Response("Not found", { status: 404 });
  const { data } = await (await supabaseServer()).from("sites").select("content->placeId").eq("id", id).maybeSingle();
  const placeId = (data as { placeId?: string } | null)?.placeId;
  const photo = placeId ? (await sitePhotos(placeId))[idx] : undefined;
  const url = photo && (await photoUrl(photo.name));
  if (!url) return new Response("Not found", { status: 404 });
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, max-age=1800" } });
}
