import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { json, siteAccess, upgradeNeeded } from "@/lib/sites/access";
import { pingIndexNow } from "@/lib/sites/automation";
import { validSlug } from "@/lib/sites/generate";
import { invalidateSite, publicUrl } from "@/lib/sites/store";
import { isTemplate } from "@/lib/sites/themes";
import { applyContentEdit } from "@/lib/sites/edit";

type Params = { params: Promise<{ id: string }> };

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

// Edit the design, the copy, the address or publish state. Review quotes can be
// hidden or reordered, never rewritten.
export async function PATCH(req: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  const { site, limits } = acc;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (b.template !== undefined) {
    if (!isTemplate(b.template)) return json({ error: "Unknown design." }, 400);
    patch.template = b.template;
  }
  if (b.palette !== undefined) {
    if (typeof b.palette !== "string" || !/^[a-c]$/.test(b.palette)) return json({ error: "Unknown palette." }, 400);
    patch.palette = b.palette;
  }
  if (b.slug !== undefined) {
    const slug = s(b.slug, 40)?.toLowerCase() ?? "";
    if (!validSlug(slug)) return json({ error: "Use 3–40 lowercase letters, numbers and single dashes." }, 400);
    if (slug !== site.slug) {
      const { data } = await supabaseAdmin().from("sites").select("id").eq("slug", slug).maybeSingle();
      if (data) return json({ error: "That address is taken." }, 409);
      patch.slug = slug;
    }
  }
  if (b.published !== undefined) {
    if (b.published === true && !limits.publish) return upgradeNeeded("Publishing your website");
    patch.published = b.published === true;
    if (b.published === true && !site.published) patch.published_at = new Date().toISOString();
  }

  const c = b.content as Record<string, unknown> | undefined;
  if (c && typeof c === "object") patch.content = applyContentEdit(site.content, c);

  const { data, error } = await supabaseAdmin().from("sites").update(patch).eq("id", site.id).select("*").single();
  if (error) return json({ error: error.message }, 500);
  invalidateSite(data, site.slug, site.custom_domain);
  if (data.published && limits.indexNow && (patch.content || patch.published)) {
    await pingIndexNow(data, ["/", "/llms.txt"]).catch(() => null);
  }
  return json({ site: data, url: publicUrl(data) });
}
