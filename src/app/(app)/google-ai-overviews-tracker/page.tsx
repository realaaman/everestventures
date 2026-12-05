import { TrackerPage, trackerMetadata } from "@/components/tools/tracker-page";
import { trackerBySlug } from "@/lib/tools/trackers";

const t = trackerBySlug("google-ai-overviews-tracker")!;
export const metadata = trackerMetadata(t);

export default function GoogleAIOverviewsTrackerPage() {
  return <TrackerPage t={t} />;
}
