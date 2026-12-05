"use server";

import { requireUser } from "@/lib/auth";
import { orgPlan } from "@/lib/billing/org-plan";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import type { TopicPage } from "@/lib/sites/types";
import type { Connection, ConnectInput, Platform } from "@/lib/integrations";

const UUID = /^[0-9a-f-]{36}$/i;
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const PLATFORMS: Platform[] = ["wordpress", "woocommerce", "shopify"];
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Reading through row-level security proves the user belongs to the business's org. */
async function ownLocation(locationId: string) {
  await requireUser();
  if (!UUID.test(locationId)) return null;
  const { data } = await (await supabaseServer()).from("locations").select("id, org_id, name").eq("id", locationId).maybeSingle();
  return data as { id: string; org_id: string; name: string } | null;
}

async function fail(e: unknown): Promise<{ ok: false; error: string }> {
  const { IntegrationError } = await import("@/lib/integrations");
  if (e instanceof IntegrationError) return { ok: false, error: e.message };
  console.error("integration action failed", e);
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function connectSite(locationId: string, raw: Record<string, unknown>): Promise<Result<{ connection: Connection }>> {
  const l = await ownLocation(locationId);
  if (!l) return { ok: false, error: "Unknown business." };
  if ((await orgPlan(l.org_id)) === "free") return { ok: false, error: "Publishing to your website comes with every paid plan. Start your free trial from Billing." };
  const platform = raw.platform as Platform;
  if (!PLATFORMS.includes(platform)) return { ok: false, error: "Pick WordPress, WooCommerce or Shopify." };
  const siteUrl = str(raw.siteUrl, 300);
  if (!siteUrl) return { ok: false, error: platform === "shopify" ? "Add your store’s myshopify.com address." : "Add your website’s address." };
  const input: ConnectInput =
    platform === "shopify"
      ? { platform, siteUrl, token: str(raw.token), clientId: str(raw.clientId), clientSecret: str(raw.clientSecret) }
      : { platform, siteUrl, username: str(raw.username, 200), password: str(raw.password, 200) };
  try {
    const { connect } = await import("@/lib/integrations");
    return { ok: true, connection: await connect({ orgId: l.org_id, locationId, input }) };
  } catch (e) {
    return fail(e);
  }
}

export async function disconnectSite(locationId: string, connectionId: string): Promise<Result> {
  const l = await ownLocation(locationId);
  if (!l || !UUID.test(connectionId)) return { ok: false, error: "Unknown connection." };
  const { error } = await supabaseAdmin().from("site_connections").delete().eq("id", connectionId).eq("location_id", locationId);
  return error ? { ok: false, error: "Couldn’t disconnect. Please try again." } : { ok: true };
}

export async function updateConnection(locationId: string, connectionId: string, patch: { autoPush?: boolean; postStatus?: "publish" | "draft" }): Promise<Result> {
  const l = await ownLocation(locationId);
  if (!l || !UUID.test(connectionId)) return { ok: false, error: "Unknown connection." };
  const set: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof patch.autoPush === "boolean") set.auto_push = patch.autoPush;
  if (patch.postStatus === "publish" || patch.postStatus === "draft") set.post_status = patch.postStatus;
  const { error } = await supabaseAdmin().from("site_connections").update(set).eq("id", connectionId).eq("location_id", locationId);
  return error ? { ok: false, error: "Couldn’t save that setting." } : { ok: true };
}

/** Send an approved article to a connected website (again, to update it). */
export async function pushDraft(draftId: string, connectionId: string): Promise<Result<{ url: string | null }>> {
  await requireUser();
  if (!UUID.test(draftId) || !UUID.test(connectionId)) return { ok: false, error: "Unknown article." };
  const { data: d } = await (await supabaseServer()).from("page_drafts").select("id, location_id, org_id, status, page").eq("id", draftId).maybeSingle();
  if (!d) return { ok: false, error: "Unknown article." };
  if (d.status !== "approved" && d.status !== "published") return { ok: false, error: "Approve the article first." };
  if ((await orgPlan(d.org_id as string)) === "free") return { ok: false, error: "Publishing to your website comes with every paid plan." };
  try {
    const { connectionRow, pushPage } = await import("@/lib/integrations");
    const connection = await connectionRow(connectionId, d.location_id as string);
    if (!connection) return { ok: false, error: "That website isn’t connected any more." };
    const { data: loc } = await supabaseAdmin().from("locations").select("name").eq("id", d.location_id).maybeSingle();
    const out = await pushPage({ draftId, page: d.page as TopicPage, connection, author: (loc?.name as string) || "Team" });
    return { ok: true, url: out.url };
  } catch (e) {
    return fail(e);
  }
}
