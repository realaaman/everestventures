import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("gemini-visibility-tracker")!;
export const metadata = toolMetadata(t);

export default function GeminiTrackerPage() {
  return <ToolPageView t={t} />;
}
