import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { bodyHtml } from "@/lib/sites/page-html";
import type { TopicPage } from "@/lib/sites/types";
import { open, seal } from "./crypto";
import { IntegrationError } from "./http";
import { connectShopify, publishShopify, type ShopifyLogin, type ShopifyMeta } from "./shopify";
import { connectWordPress, publishWordPress, type WpLogin, type WpMeta } from "./wordpress";

export { IntegrationError };
export type Platform = "wordpress" | "woocommerce" | "shopify";
export const PLATFORM_NAME: Record<Platform, string> = { wordpress: "WordPress", woocommerce: "WooCommerce", shopify: "Shopify" };

/** What the dashboard sees: never the login. */
export type Connection = {
  id: string;
  platform: Platform;
  siteUrl: string;
  label: string | null;
  postStatus: "publish" | "draft";
  autoPush: boolean;
  lastError: string | null;
};
export type Pushed = { draftId: string; connectionId: string; url: string | null; status: string; publishedAt: string };

type Row = { id: string; org_id: string; location_id: string; platform: Platform; site_url: string; api_host: string; label: string | null; secret: string; meta: Record<string, unknown>; post_status: "publish" | "draft"; auto_push: boolean; last_error: string | null };

const view = (r: Row): Connection => ({ id: r.id, platform: r.platform, siteUrl: r.site_url, label: r.label, postStatus: r.post_status, autoPush: r.auto_push, lastError: r.last_error });

/** Connections and pushes for a business. ready is false until the migration has run. */
export async function connectionsFor(locationId: string): Promise<{ ready: boolean; connections: Connection[]; pushed: Pushed[] }> {
  const db = supabaseAdmin();
  const { data, error } = await db.from("site_connections").select("*").eq("location_id", locationId).order("created_at");
  if (error) return { ready: false, connections: [], pushed: [] };
  const rows = (data ?? []) as Row[];
  const ids = rows.map((r) => r.id);
  const { data: posts } = ids.length ? await db.from("external_posts").select("draft_id, connection_id, url, status, published_at").in("connection_id", ids) : { data: [] };
  return {
    ready: true,
    connections: rows.map(view),
    pushed: (posts ?? []).map((p) => ({ draftId: p.draft_id, connectionId: p.connection_id, url: p.url, status: p.status, publishedAt: p.published_at })),
  };
}

export type ConnectInput =
  | { platform: "wordpress" | "woocommerce"; siteUrl: string; username: string; password: string }
  | { platform: "shopify"; siteUrl: string; token?: string; clientId?: string; clientSecret?: string };

/** Check the login against the site, then save it (encrypted). Replaces an earlier connection to the same platform. */
export async function connect(o: { orgId: string; locationId: string; input: ConnectInput }) {
  const i = o.input;
  let row: Omit<Row, "id" | "org_id" | "location_id" | "post_status" | "auto_push" | "last_error">;
  if (i.platform === "shopify") {
    const login: ShopifyLogin = i.token?.trim() ? { token: i.token.trim() } : { clientId: i.clientId?.trim(), clientSecret: i.clientSecret?.trim() };
    const s = await connectShopify(i.siteUrl, login);
    row = { platform: "shopify", site_url: s.siteUrl, api_host: s.shop, label: s.name, secret: seal(login), meta: s.meta };
  } else {
    if (!i.username.trim() || !i.password.trim()) throw new IntegrationError("Add your WordPress username and Application Password.");
    const login: WpLogin = { username: i.username.trim(), password: i.password.trim() };
    const w = await connectWordPress(i.siteUrl, login);
    row = { platform: i.platform, site_url: w.siteUrl, api_host: w.origin, label: w.name, secret: seal(login), meta: w.meta };
  }
  const { data, error } = await supabaseAdmin()
    .from("site_connections")
    .upsert({ ...row, org_id: o.orgId, location_id: o.locationId, last_error: null, updated_at: new Date().toISOString() }, { onConflict: "location_id,platform" })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "save failed");
  return view(data as Row);
}

export async function connectionRow(id: string, locationId: string) {
  const { data } = await supabaseAdmin().from("site_connections").select("*").eq("id", id).eq("location_id", locationId).maybeSingle();
  return (data as Row | null) ?? null;
}

/** Send one article to one connected website. Pushing again updates the same post. */
export async function pushPage(o: { draftId: string; page: TopicPage; connection: Row; author: string }) {
  const c = o.connection;
  const db = supabaseAdmin();
  const { data: prior } = await db.from("external_posts").select("remote_id").eq("draft_id", o.draftId).eq("connection_id", c.id).maybeSingle();
  const html = bodyHtml(o.page);
  try {
    const out =
      c.platform === "shopify"
        ? await publishShopify({ shop: c.api_host, siteUrl: c.site_url, meta: c.meta as ShopifyMeta, login: open<ShopifyLogin>(c.secret), remoteId: prior?.remote_id, title: o.page.title, html, summary: o.page.answer, slug: o.page.slug, author: o.author, status: c.post_status })
        : await publishWordPress({ origin: c.api_host, meta: c.meta as WpMeta, login: open<WpLogin>(c.secret), remoteId: prior?.remote_id, title: o.page.title, html, excerpt: o.page.answer, slug: o.page.slug, status: c.post_status });
    await db.from("external_posts").upsert({ draft_id: o.draftId, connection_id: c.id, remote_id: out.remoteId, url: out.url, status: out.status, published_at: new Date().toISOString() }, { onConflict: "draft_id,connection_id" });
    if (c.last_error) await db.from("site_connections").update({ last_error: null }).eq("id", c.id);
    return out;
  } catch (e) {
    const msg = e instanceof IntegrationError ? e.message : "Something went wrong sending the article.";
    if (!(e instanceof IntegrationError)) console.error("integration push failed", c.platform, e);
    await db.from("site_connections").update({ last_error: msg }).eq("id", c.id);
    throw new IntegrationError(msg);
  }
}

/** After an article is approved: send it to every website set to receive articles automatically. */
export async function autoPush(o: { draftId: string; locationId: string; page: TopicPage; author: string }) {
  const { data } = await supabaseAdmin().from("site_connections").select("*").eq("location_id", o.locationId).eq("auto_push", true);
  const results = await Promise.allSettled(((data ?? []) as Row[]).map((connection) => pushPage({ ...o, connection })));
  return results.filter((r) => r.status === "fulfilled").length;
}
