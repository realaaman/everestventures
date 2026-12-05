import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";

// White-label report branding (Growth): the agency's name, logo, colour and
// website replace Visibloom's on client reports.

export type Branding = { name: string; logo: string | null; color: string; website: string | null };

export async function getBranding(orgId: string): Promise<Branding | null> {
  const { data, error } = await supabaseAdmin().from("orgs").select("brand_name, brand_logo_url, brand_color, brand_website").eq("id", orgId).maybeSingle();
  if (error || !data?.brand_name) return null;
  return { name: data.brand_name as string, logo: (data.brand_logo_url as string | null) ?? null, color: (data.brand_color as string | null) ?? "#15130F", website: (data.brand_website as string | null) ?? null };
}

export async function saveBranding(orgId: string, raw: Record<string, unknown>) {
  const t = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const name = t(raw.name, 80);
  const logo = t(raw.logo, 500);
  const color = t(raw.color, 7);
  let website = t(raw.website, 200);
  if (logo && !/^https:\/\/\S+$/.test(logo)) return { error: "The logo link must start with https://" };
  if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) return { error: "Pick a colour like #1A73E8." };
  if (website && !/^https?:\/\//.test(website)) website = `https://${website}`;
  const { error } = await supabaseAdmin()
    .from("orgs")
    .update({ brand_name: name || null, brand_logo_url: logo || null, brand_color: color || null, brand_website: website || null })
    .eq("id", orgId);
  if (error) return { error: /brand_/.test(error.message) ? "Run the growth tools SQL migration in Supabase first." : error.message };
  return { ok: true as const };
}

/** The latest finished report for each business in the account, for client links. */
export async function latestReports(orgId: string) {
  const db = supabaseAdmin();
  const { data: locs } = await db.from("locations").select("id, name, city").eq("org_id", orgId);
  if (!locs?.length) return [];
  const { data: scans } = await db
    .from("scans")
    .select("location_id, share_token, score, finished_at")
    .in("location_id", locs.map((l) => l.id))
    .eq("status", "done")
    .eq("is_sample", false)
    .order("finished_at", { ascending: false })
    .limit(locs.length * 4);
  const seen = new Set<string>();
  const out: { business: string; city: string | null; token: string; score: number | null; date: string | null }[] = [];
  for (const s of scans ?? []) {
    if (seen.has(s.location_id as string) || !s.share_token) continue;
    seen.add(s.location_id as string);
    const l = locs.find((x) => x.id === s.location_id)!;
    out.push({ business: l.name as string, city: (l.city as string | null) ?? null, token: s.share_token as string, score: (s.score as number | null) ?? null, date: (s.finished_at as string | null) ?? null });
  }
  return out;
}
