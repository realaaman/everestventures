import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Deck } from "@/components/deck/deck";
import { geoToReport } from "@/lib/geo/deck";
import { loadByToken } from "@/lib/geo/store";

export const metadata: Metadata = { title: "Your GEO report (slides)", robots: { index: false, follow: false } };

export default function GeoDeckPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={null}>
      <GeoDeck params={params} />
    </Suspense>
  );
}

async function GeoDeck({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await loadByToken(token);
  if (!row?.result) notFound();
  return <Deck report={geoToReport(row.result, row.id)} />;
}
