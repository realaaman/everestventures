import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GeoProgressView } from "@/components/geo/geo-progress";
import { GeoWaitExtras } from "@/components/geo/geo-extras";
import { GeoReport } from "@/components/geo/geo-report";
import { GeoShell } from "@/components/geo/geo-shell";
import { loadByToken } from "@/lib/geo/store";

// A private report: reached only through its link, never indexed.
export const metadata: Metadata = { title: "Your GEO report", robots: { index: false, follow: false } };

export default function GeoResultPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-cream2" />}>
      <Result params={params} />
    </Suspense>
  );
}

async function Result({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await loadByToken(token);
  if (!row) notFound();
  if (row.status !== "done" || !row.result) {
    return (
      <GeoShell title="Checking your AI rankings">
        <GeoProgressView token={token} initial={{ status: row.status, stage: row.stage, progress: row.progress, error: row.error, brand: row.business?.brand ?? null }} />
        <GeoWaitExtras />
      </GeoShell>
    );
  }
  return (
    <GeoShell title={`GEO report: ${row.result.brand}`} deckHref={`/geo-rank-tracker/r/${token}/deck`}>
      <GeoReport r={row.result} token={token} />
      <GeoWaitExtras />
    </GeoShell>
  );
}
