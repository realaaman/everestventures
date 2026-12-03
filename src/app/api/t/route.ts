import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { classifySource, isBot } from "@/lib/traffic";

// Counts one page view on a client's website: our hosted site ("s:<site id>")
// or their own site via the snippet ("l:<location id>"). Stores counters only.

type Target = { location: string; org: string; property: "site" | "own"; allowHost: string | null; slug?: string };
const cache = new Map<string, { t: Target | null; at: number }>();
const hits = new Map<string, { n: number; at: number }>();
const ok = () => new Response(null, { status: 204, headers: { "access-control-allow-origin": "*" } });
const hostOf = (v: string | null | undefined) => {
  try {
    return v ? new URL(/^[a-z]+:\/\//i.test(v) ? v : `https://${v}`).hostname.toLowerCase().replace(/^www\./, "") : null;
  } catch {
    return null;
  }
};

async function target(key: string): Promise<Target | null> {
  const c = cache.get(key);
  if (c && Date.now() - c.at < 10 * 60_000) return c.t;
  const [kind, id] = key.split(":");
  let t: Target | null = null;
  if (/^[0-9a-f-]{36}$/.test(id ?? "")) {
    if (kind === "s") {
      const { data } = await supabaseAdmin().from("sites").select("location_id, org_id, slug, published").eq("id", id).maybeSingle();
      if (data?.published) t = { location: data.location_id, org: data.org_id, property: "site", allowHost: null, slug: data.slug };
    } else if (kind === "l") {
      const { data } = await supabaseAdmin().from("locations").select("id, org_id, website").eq("id", id).maybeSingle();
      if (data) t = { location: data.id, org: data.org_id, property: "own", allowHost: hostOf(data.website as string | null) };
    }
  }
  cache.set(key, { t, at: Date.now() });
  if (cache.size > 5000) cache.clear();
  return t;
}

export async function POST(req: NextRequest) {
  if (isBot(req.headers.get("user-agent"))) return ok();
  let body: { k?: unknown; p?: unknown; r?: unknown; u?: unknown };
  try {
    body = JSON.parse((await req.text()).slice(0, 2000));
  } catch {
    return ok();
  }
  const key = typeof body.k === "string" ? body.k.slice(0, 40) : "";
  const t = key ? await target(key) : null;
  if (!t) return ok();

  const origin = hostOf(req.headers.get("origin")) ?? hostOf(req.headers.get("referer"));
  // The snippet only counts views on the business's own website (when we know it).
  if (t.property === "own" && t.allowHost && origin && origin !== t.allowHost && !origin.endsWith(`.${t.allowHost}`)) return ok();

  // A light per-visitor brake (kept in memory, never stored).
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const rk = `${ip}|${key}`;
  const h = hits.get(rk);
  const now = Date.now();
  if (h && now - h.at < 3600_000) {
    if (++h.n > 120) return ok();
  } else hits.set(rk, { n: 1, at: now });
  if (hits.size > 20000) hits.clear();

  let path = typeof body.p === "string" ? body.p.slice(0, 200) : "/";
  if (t.slug) path = path.replace(new RegExp(`^/s/${t.slug}(?=/|$)`), "") || "/";
  const source = classifySource(typeof body.r === "string" ? body.r : null, typeof body.u === "string" ? body.u : null, origin);
  await supabaseAdmin()
    .rpc("track_view", { p_location: t.location, p_org: t.org, p_property: t.property, p_source: source, p_path: path })
    .then(({ error }) => error && console.warn("track_view", error.message));
  return ok();
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type" } });
}
