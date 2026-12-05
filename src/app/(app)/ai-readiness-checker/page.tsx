import { ReadinessChecker } from "@/components/tools/widgets/readiness-checker";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-readiness-checker")!;
export const metadata = toolMetadata(t);

export default function AiReadinessCheckerPage() {
  return <ToolPageView t={t} form={<ReadinessChecker />} />;
}
