import { TrackerPage, trackerMetadata } from "@/components/tools/tracker-page";
import { trackerBySlug } from "@/lib/tools/trackers";

const t = trackerBySlug("gemini-visibility-tracker")!;
export const metadata = trackerMetadata(t);

export default function GeminiTrackerPage() {
  return <TrackerPage t={t} />;
}
