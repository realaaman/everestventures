import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-competitor-analysis")!;
export const metadata = toolMetadata(t);

export default function AICompetitorAnalysisPage() {
  return <ToolPageView t={t} />;
}
