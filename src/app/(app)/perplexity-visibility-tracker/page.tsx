import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("perplexity-visibility-tracker")!;
export const metadata = toolMetadata(t);

export default function PerplexityTrackerPage() {
  return <ToolPageView t={t} />;
}
