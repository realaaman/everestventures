import "server-only";
import { open, seal } from "@/lib/integrations/crypto";
import { supabaseAdmin } from "@/lib/supabase/server";

// One row per store that installed the app. The access token is encrypted (see integrations/crypto).

export async function saveInstall(shop: string, token: string, scopes: string) {
  const { error } = await supabaseAdmin()
    .from("shopify_shops")
    .upsert({ shop, access_token: seal({ token }), scopes, uninstalled_at: null, updated_at: new Date().toISOString() }, { onConflict: "shop" });
  if (error) throw new Error(error.message);
}

export async function tokenFor(shop: string): Promise<string | null> {
  const { data } = await supabaseAdmin().from("shopify_shops").select("access_token, uninstalled_at").eq("shop", shop).maybeSingle();
  if (!data?.access_token || data.uninstalled_at) return null;
  return open<{ token: string }>(data.access_token).token;
}

export async function markUninstalled(shop: string) {
  await supabaseAdmin().from("shopify_shops").update({ access_token: null, uninstalled_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("shop", shop);
}

/** shop/redact: the store asked for its data to be deleted. */
export async function deleteShop(shop: string) {
  await supabaseAdmin().from("shopify_shops").delete().eq("shop", shop);
}
