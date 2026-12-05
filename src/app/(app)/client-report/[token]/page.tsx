import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { scanByToken } from "@/lib/scan/store";
import { buildFixes } from "@/lib/scan/fixes";
import { allowance } from "@/lib/billing/usage";
import { getBranding } from "@/lib/growth/branding";
import type { Business, EngineId, ScanReport } from "@/lib/scan/types";
import { ClientReport } from "./client-report";

// White-label client report (Growth): the agency's branding, no Visibloom.

export const metadata: Metadata = { title: "AI visibility report", robots: { index: false, follow: false } };

export default function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#f7f6f3]" />}>
      <Report params={params} />
    </Suspense>
  );
}

async function Report({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const found = await scanByToken(token);
  const s = found?.scan;
  const orgId = (s?.locations as { org_id?: string } | null)?.org_id;
  if (!s || s.status !== "done" || !s.report || !orgId) notFound();
  const [a, brand] = await Promise.all([allowance(orgId), getBranding(orgId)]);
  if (!a.whiteLabel || !brand) notFound();
  const business = s.business as Business;
  let report = s.report as ScanReport;
  if (!report.fixes) report = { ...report, fixes: buildFixes(business, report) };
  return <ClientReport brand={brand} business={business} report={report} engines={s.engines as EngineId[]} date={(s.finished_at as string | null) ?? (s.created_at as string)} />;
}
