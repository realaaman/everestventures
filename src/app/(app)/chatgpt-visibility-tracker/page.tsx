import { TrackerPage, trackerMetadata } from "@/components/tools/tracker-page";
import { trackerBySlug } from "@/lib/tools/trackers";

const t = trackerBySlug("chatgpt-visibility-tracker")!;
export const metadata = trackerMetadata(t);

export default function ChatGPTTrackerPage() {
  return <TrackerPage t={t} />;
}
