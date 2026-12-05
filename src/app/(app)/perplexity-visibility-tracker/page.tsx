import { TrackerPage, trackerMetadata } from "@/components/tools/tracker-page";
import { trackerBySlug } from "@/lib/tools/trackers";

const t = trackerBySlug("perplexity-visibility-tracker")!;
export const metadata = trackerMetadata(t);

export default function PerplexityTrackerPage() {
  return <TrackerPage t={t} />;
}
