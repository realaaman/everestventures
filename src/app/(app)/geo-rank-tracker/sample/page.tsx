import type { Metadata } from "next";
import { GeoWaitExtras } from "@/components/geo/geo-extras";
import { GeoReport } from "@/components/geo/geo-report";
import { GeoShell } from "@/components/geo/geo-shell";
import { GEO_SAMPLE_LABEL, geoSample } from "@/lib/geo/sample";

export const metadata: Metadata = {
  title: { absolute: "Sample GEO Rank Tracker Report | Visibloom" },
  description: "See what a GEO rank tracker report looks like: visibility score, prompt competition, entry difficulty, AI leaderboard, citations, gaps and an action plan. Fictional company, synthetic data.",
  alternates: { canonical: "/geo-rank-tracker/sample" },
};

export default function GeoSamplePage() {
  return (
    <GeoShell
      title="Sample GEO report"
      deckHref="/geo-rank-tracker/sample/deck"
      note={<p className="mt-3 inline-block rounded-full bg-warn/10 px-4 py-2 text-sm font-semibold text-warn">{GEO_SAMPLE_LABEL}</p>}
    >
      <GeoReport r={geoSample()} />
      <GeoWaitExtras />
    </GeoShell>
  );
}
