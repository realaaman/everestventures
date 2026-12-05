import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("google-ai-overviews-tracker")!;
export const metadata = toolMetadata(t);

export default function GoogleAIOverviewsTrackerPage() {
  return <ToolPageView t={t} />;
}
