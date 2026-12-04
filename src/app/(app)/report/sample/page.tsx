import type { Metadata } from "next";
import { Deck } from "@/components/deck/deck";
import { sampleReport } from "@/lib/report/sample";

export const metadata: Metadata = {
  title: "Sample AI Visibility Intelligence Report",
  description: "Explore an interactive AI visibility report: competitors, missed recommendations, citation sources and a 90-day roadmap. Illustrative sample with a fictional business.",
};

export default function SampleReportPage() {
  return <Deck report={sampleReport()} />;
}
