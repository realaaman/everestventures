import "server-only";
import { follow, IntegrationError, readJson, safeFetch } from "./http";

// WordPress (and WooCommerce stores, which run on WordPress) through the
// built-in REST API, signed in with an Application Password
// (Users → Profile → Application Passwords). No plugin needed.

export type WpLogin = { username: string; password: string };
export type WpMeta = { route: "pretty" | "query" };

const auth = (l: WpLogin) => `Basic ${Buffer.from(`${l.username}:${l.password.replace(/\s+/g, "")}`).toString("base64")}`;

function endpoint(origin: string, route: WpMeta["route"], path: string) {
  return route === "pretty" ? `${origin}/wp-json/wp/v2${path}` : `${origin}/?rest_route=${encodeURIComponent(`/wp/v2${path}`)}`;
}

async function call<T>(origin: string, meta: WpMeta, login: WpLogin, path: string, init: RequestInit = {}) {
  const res = await safeFetch(endpoint(origin, meta.route, path), {
    ...init,
    headers: { Authorization: auth(login), Accept: "application/json", "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await readJson<T & { code?: string; message?: string }>(res);
  return { res, body };
}

function explain(status: number, body: { code?: string; message?: string } | null) {
  if (status === 401 || body?.code === "rest_not_logged_in" || body?.code === "incorrect_password" || body?.code === "invalid_username")
    return "WordPress didn’t accept that login. Use your WordPress username and an Application Password (not your normal password). If it’s right, your host may be blocking logins to the API: ask them to allow the Authorization header.";
  if (status === 403 || body?.code === "rest_cannot_create") return "That WordPress user can’t publish posts. Use an Administrator, Editor or Author account.";
  if (status === 404) return "We couldn’t find the WordPress API on that site. Check the address, and that the REST API isn’t switched off by a security plugin.";
  return body?.message ? `WordPress said: ${body.message.replace(/<[^>]+>/g, "")}` : `WordPress answered with an error (${status}).`;
}

/** Check the address and login. Returns the site's own address, name and API style. */
export async function connectWordPress(siteUrl: string, login: WpLogin) {
  const typed = new URL(/^https?:\/\//i.test(siteUrl) ? siteUrl : `https://${siteUrl}`);
  // Find the real address (www or not) by following redirects on the homepage.
  // WordPress can live in a folder (example.com/blog), so keep the path.
  const start = `${typed.origin}${typed.pathname.replace(/\/+$/, "")}/`;
  const { res: home, url: landed } = await follow(start, { method: "GET" });
  const linkHeader = home.headers.get("link") ?? "";
  const apiRoot = linkHeader.match(/<([^>]+)>;\s*rel="https:\/\/api\.w\.org\/"/)?.[1];
  // The API root ends in /wp-json/ (or ?rest_route=/): the site lives just above it.
  const root = apiRoot ? apiRoot.replace(/\/wp-json\/?$/, "").replace(/\/?\?rest_route=.*$/, "") : `${landed.origin}${landed.pathname}`;
  const base = root.replace(/\/+$/, "");

  for (const route of ["pretty", "query"] as const) {
    const meta = { route };
    const { res, body } = await call<{ id?: number; name?: string; capabilities?: Record<string, boolean> }>(base, meta, login, "/users/me?context=edit");
    if (res.status === 404 && route === "pretty") continue;
    if (!res.ok || !body?.id) throw new IntegrationError(explain(res.status, body));
    if (body.capabilities && !body.capabilities.publish_posts && !body.capabilities.edit_posts) throw new IntegrationError(explain(403, null));
    const info = await safeFetch(route === "pretty" ? `${base}/wp-json/` : `${base}/?rest_route=/`, { method: "GET" }).then((r) => readJson<{ name?: string; url?: string; home?: string }>(r)).catch(() => null);
    return { origin: base, siteUrl: info?.home || info?.url || base, name: info?.name || new URL(base).hostname, meta };
  }
  throw new IntegrationError(explain(404, null));
}

/** Create the post, or update the one we made before. */
export async function publishWordPress(o: { origin: string; meta: WpMeta; login: WpLogin; remoteId?: string; title: string; html: string; excerpt: string; slug: string; status: "publish" | "draft" }) {
  const path = o.remoteId ? `/posts/${encodeURIComponent(o.remoteId)}` : "/posts";
  const { res, body } = await call<{ id?: number; link?: string; status?: string }>(o.origin, o.meta, o.login, path, {
    method: "POST",
    body: JSON.stringify({ title: o.title, content: o.html, excerpt: o.excerpt, slug: o.slug, status: o.status }),
  });
  if (res.status === 404 && o.remoteId) return publishWordPress({ ...o, remoteId: undefined }); // deleted on their side
  if (!res.ok || !body?.id) throw new IntegrationError(explain(res.status, body));
  return { remoteId: String(body.id), url: body.link ?? null, status: body.status ?? o.status };
}
