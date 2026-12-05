import type { Metadata } from "next";
import { Deck } from "@/components/deck/deck";
import { geoToReport } from "@/lib/geo/deck";
import { geoSample } from "@/lib/geo/sample";

export const metadata: Metadata = { title: "Sample GEO report (slides)", robots: { index: false } };

export default function GeoSampleDeckPage() {
  return <Deck report={geoToReport(geoSample(), "geo-sample")} />;
}
