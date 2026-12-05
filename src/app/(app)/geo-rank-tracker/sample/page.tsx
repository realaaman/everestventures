import type { Metadata } from "next";
import { GeoDeck } from "@/components/geo/geo-deck";
import { geoSample } from "@/lib/geo/sample";

export const metadata: Metadata = {
  title: { absolute: "Sample GEO Rank Tracker Report | Visibloom" },
  description: "See what a GEO rank tracker report looks like: visibility score, prompt competition, entry difficulty, AI leaderboard, citations, gaps and an action plan, as slides you can download. Fictional company, synthetic data.",
  alternates: { canonical: "/geo-rank-tracker/sample" },
};

export default function GeoSamplePage() {
  return <GeoDeck r={geoSample()} />;
}
