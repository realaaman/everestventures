import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { creditBalance } from "@/lib/billing/credits";
import { CREDIT_COSTS } from "@/lib/billing/plans";
import { publicUrl } from "@/lib/sites/store";
import { SITE_TIERS, tierOf } from "@/lib/sites/tiers";
import type { SiteRow } from "@/lib/sites/types";
import { supabaseServer } from "@/lib/supabase/server";
import { Studio } from "./studio";

export const metadata: Metadata = { title: "Website Studio", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

export default function StudioRoute(props: Props) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-[#efebe3] text-muted">Opening the studio…</div>}>
      <StudioPage {...props} />
    </Suspense>
  );
}

async function StudioPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  await requireUser(`/studio/${id}`);
  const sb = await supabaseServer();
  // RLS: only members of the site's org can read it.
  const { data } = await sb.from("sites").select("*, locations(name, plan)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const { locations, ...row } = data as SiteRow & { locations: { name: string; plan: string } | null };
  const site = row as SiteRow;
  const tier = tierOf(locations?.plan);
  const balance = await creditBalance(site.org_id).catch(() => null);
  return (
    <Studio
      initial={site}
      url={publicUrl(site)}
      canPublish={SITE_TIERS[tier].publish}
      credits={balance}
      aiCost={CREDIT_COSTS.aiEdit}
    />
  );
}
