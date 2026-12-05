import "server-only";
import { IntegrationError, readJson, safeFetch } from "./http";

// Shopify blog articles through the Admin GraphQL API. Two ways to sign in:
//  - an Admin API access token (shpat_…) from an existing custom app, or
//  - a Dev Dashboard app's client ID and secret (client credentials grant),
//    which we swap for a short-lived token each time.
// The app needs the read_content and write_content scopes.

const VERSION = process.env.SHOPIFY_API_VERSION || "2026-10";

export type ShopifyLogin = { token?: string; clientId?: string; clientSecret?: string };
export type ShopifyMeta = { blogId: string; blogHandle: string };

export function shopDomain(input: string) {
  const host = input.trim().toLowerCase().replace(/^https?:\/\//, "").split(/[/?#]/)[0];
  const name = host.endsWith(".myshopify.com") ? host.slice(0, -".myshopify.com".length) : host.includes(".") ? "" : host;
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(name)) throw new IntegrationError("Enter your store’s myshopify.com address, e.g. your-store.myshopify.com (Settings → Domains in Shopify shows it).");
  return `${name}.myshopify.com`;
}

async function accessToken(shop: string, login: ShopifyLogin) {
  if (login.token) return login.token.trim();
  if (!login.clientId || !login.clientSecret) throw new IntegrationError("Add an Admin API access token, or your app’s client ID and secret.");
  const res = await safeFetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: login.clientId.trim(), client_secret: login.clientSecret.trim() }).toString(),
  });
  const body = await readJson<{ access_token?: string; error?: string; error_description?: string }>(res);
  if (!res.ok || !body?.access_token)
    throw new IntegrationError(`Shopify didn’t accept that client ID and secret${body?.error_description ? ` (${body.error_description})` : ""}. Check the app is installed on this store and belongs to the same Shopify organization.`);
  return body.access_token;
}

async function gql<T>(shop: string, token: string, query: string, variables: Record<string, unknown> = {}) {
  const res = await safeFetch(`https://${shop}/admin/api/${VERSION}/graphql.json`, {
    method: "POST",
    headers: { "X-Shopify-Access-Token": token, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await readJson<{ data?: T; errors?: { message: string }[] | string }>(res);
  if (res.status === 401) throw new IntegrationError("Shopify didn’t accept that access token. Check it, or create a new one.");
  if (res.status === 403) throw new IntegrationError("The Shopify app needs the read_content and write_content permissions (scopes) to post articles.");
  if (!res.ok || !body?.data) {
    const msg = typeof body?.errors === "string" ? body.errors : body?.errors?.[0]?.message;
    throw new IntegrationError(msg ? `Shopify said: ${msg}` : `Shopify answered with an error (${res.status}).`);
  }
  return body.data;
}

function userError(errs: { message: string }[] | undefined) {
  if (errs?.length) throw new IntegrationError(`Shopify said: ${errs.map((e) => e.message).join("; ")}`);
}

/** Check the store and login, and pick (or create) the blog articles go to. */
export async function connectShopify(input: string, login: ShopifyLogin) {
  const shop = shopDomain(input);
  const token = await accessToken(shop, login);
  const data = await gql<{ shop: { name: string; primaryDomain: { url: string } }; blogs: { nodes: { id: string; handle: string; title: string }[] } }>(
    shop,
    token,
    `{ shop { name primaryDomain { url } } blogs(first: 10) { nodes { id handle title } } }`,
  );
  let blog = data.blogs.nodes.find((b) => b.handle === "news") ?? data.blogs.nodes[0];
  if (!blog) {
    const made = await gql<{ blogCreate: { blog: { id: string; handle: string; title: string } | null; userErrors: { message: string }[] } }>(
      shop,
      token,
      `mutation($blog: BlogCreateInput!) { blogCreate(blog: $blog) { blog { id handle title } userErrors { field message } } }`,
      { blog: { title: "Blog" } },
    );
    userError(made.blogCreate.userErrors);
    if (!made.blogCreate.blog) throw new IntegrationError("We couldn’t create a blog on your store.");
    blog = made.blogCreate.blog;
  }
  return { shop, siteUrl: data.shop.primaryDomain.url.replace(/\/$/, ""), name: data.shop.name, meta: { blogId: blog.id, blogHandle: blog.handle } satisfies ShopifyMeta };
}

/** Create the article, or update the one we made before. */
export async function publishShopify(o: { shop: string; siteUrl: string; meta: ShopifyMeta; login: ShopifyLogin; remoteId?: string; title: string; html: string; summary: string; slug: string; author: string; status: "publish" | "draft" }) {
  const token = await accessToken(o.shop, o.login);
  const fields = { title: o.title, body: o.html, summary: o.summary, isPublished: o.status === "publish" };
  type Out = { article: { id: string; handle: string } | null; userErrors: { message: string }[] };
  let out: Out;
  if (o.remoteId) {
    const r = await gql<{ articleUpdate: Out }>(o.shop, token, `mutation($id: ID!, $article: ArticleUpdateInput!) { articleUpdate(id: $id, article: $article) { article { id handle } userErrors { field message } } }`, { id: o.remoteId, article: fields });
    out = r.articleUpdate;
    if (!out.article && out.userErrors.some((e) => /not exist|not found/i.test(e.message))) return publishShopify({ ...o, remoteId: undefined });
  } else {
    const r = await gql<{ articleCreate: Out }>(o.shop, token, `mutation($article: ArticleCreateInput!) { articleCreate(article: $article) { article { id handle } userErrors { field message } } }`, {
      article: { ...fields, blogId: o.meta.blogId, handle: o.slug, author: { name: o.author } },
    });
    out = r.articleCreate;
  }
  userError(out.userErrors);
  if (!out.article) throw new IntegrationError("Shopify didn’t save the article.");
  return { remoteId: out.article.id, url: `${o.siteUrl}/blogs/${o.meta.blogHandle}/${out.article.handle}`, status: o.status };
}
