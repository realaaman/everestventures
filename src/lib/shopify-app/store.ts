import "server-only";
import { safeFetch, readJson, IntegrationError } from "@/lib/integrations/http";
import { open, seal } from "@/lib/integrations/crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { shopifyKeys } from "./config";

// One row per store that installed the app. Shopify now requires expiring offline tokens:
// we keep the access token, its expiry and the refresh token, all encrypted.

type Stored = { token: string; refresh?: string; expiresAt?: number };
export type Grant = { access_token: string; refresh_token?: string; expires_in?: number };

export async function saveInstall(shop: string, grant: Grant, scopes: string) {
  const stored: Stored = {
    token: grant.access_token,
    refresh: grant.refresh_token,
    expiresAt: grant.expires_in ? Date.now() + grant.expires_in * 1000 : undefined,
  };
  const { error } = await supabaseAdmin()
    .from("shopify_shops")
    .upsert({ shop, access_token: seal(stored), scopes, uninstalled_at: null, updated_at: new Date().toISOString() }, { onConflict: "shop" });
  if (error) throw new Error(error.message);
}

/** A working access token for the store, renewed from the refresh token when it has expired. */
export async function tokenFor(shop: string): Promise<string | null> {
  const { data } = await supabaseAdmin().from("shopify_shops").select("access_token, uninstalled_at").eq("shop", shop).maybeSingle();
  if (!data?.access_token || data.uninstalled_at) return null;
  const stored = open<Stored>(data.access_token);
  // Older installs stored a non-expiring token, which Shopify no longer accepts: they must reinstall.
  if (!stored.expiresAt) return stored.token;
  if (stored.expiresAt - 60_000 > Date.now()) return stored.token;
  if (!stored.refresh) return null;
  return renew(shop, stored.refresh);
}

async function renew(shop: string, refresh: string): Promise<string> {
  const keys = shopifyKeys();
  if (!keys) throw new IntegrationError("The app isn’t configured yet.");
  const res = await safeFetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: keys.apiKey, client_secret: keys.apiSecret, grant_type: "refresh_token", refresh_token: refresh }),
  });
  const body = await readJson<Grant & { error?: string }>(res);
  if (!res.ok || !body?.access_token) throw new IntegrationError(`The store needs to reinstall Visibloom (status ${res.status}).`);
  const { data } = await supabaseAdmin().from("shopify_shops").select("scopes").eq("shop", shop).maybeSingle();
  await saveInstall(shop, body, data?.scopes ?? "");
  return body.access_token;
}

/** The scopes the store granted at its last install. */
export async function scopesFor(shop: string): Promise<string> {
  const { data } = await supabaseAdmin().from("shopify_shops").select("scopes").eq("shop", shop).maybeSingle();
  return (data?.scopes as string | undefined) ?? "";
}

export async function markUninstalled(shop: string) {
  await supabaseAdmin().from("shopify_shops").update({ access_token: null, uninstalled_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("shop", shop);
}

/** shop/redact: the store asked for its data to be deleted. */
export async function deleteShop(shop: string) {
  await supabaseAdmin().from("shopify_shops").delete().eq("shop", shop);
}
