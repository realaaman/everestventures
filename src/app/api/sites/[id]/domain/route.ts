import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { json, siteAccess, upgradeNeeded } from "@/lib/sites/access";
import { addDomain, domainState, domainsConfigured, normalizeDomain, removeDomain } from "@/lib/sites/domains";
import { invalidateSite } from "@/lib/sites/store";

type Params = { params: Promise<{ id: string }> };
const notReady = () => json({ error: "Custom domains aren't switched on yet (the server needs its Vercel API token and project ID)." }, 503);

// Connect the business's own domain.
export async function POST(req: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  if (!acc.limits.customDomain) return upgradeNeeded("Your own domain");
  if (!domainsConfigured()) return notReady();
  const { domain: raw } = (await req.json().catch(() => ({}))) as { domain?: string };
  const domain = normalizeDomain(String(raw ?? ""));
  if (!domain) return json({ error: "That doesn't look like a domain. Try something like joesdental.com." }, 400);
  const db = supabaseAdmin();
  const { data: taken } = await db.from("sites").select("id").eq("custom_domain", domain).neq("id", acc.site.id).maybeSingle();
  if (taken) return json({ error: "That domain is connected to another site." }, 409);
  try {
    if (acc.site.custom_domain && acc.site.custom_domain !== domain) await removeDomain(acc.site.custom_domain);
    await addDomain(domain);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Vercel refused the domain." }, 400);
  }
  const state = await domainState(domain);
  const { data } = await db.from("sites").update({ custom_domain: domain, domain_status: state.status, updated_at: new Date().toISOString() }).eq("id", acc.site.id).select("*").single();
  if (data) invalidateSite(data, acc.site.custom_domain);
  return json({ site: data, state });
}

// Check DNS progress.
export async function GET(_: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  const domain = acc.site.custom_domain;
  if (!domain) return json({ state: null });
  if (!domainsConfigured()) return notReady();
  const state = await domainState(domain);
  if (state.status !== acc.site.domain_status) {
    const { data } = await supabaseAdmin().from("sites").update({ domain_status: state.status }).eq("id", acc.site.id).select("*").single();
    if (data) invalidateSite(data);
  }
  return json({ state });
}

export async function DELETE(_: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  if (acc.site.custom_domain && domainsConfigured()) await removeDomain(acc.site.custom_domain);
  const { data } = await supabaseAdmin().from("sites").update({ custom_domain: null, domain_status: null }).eq("id", acc.site.id).select("*").single();
  if (data) invalidateSite(data, acc.site.custom_domain);
  return json({ site: data });
}
