import { AioChecker } from "@/components/tools/widgets/aio-checker";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-overview-checker")!;
export const metadata = toolMetadata(t);

export default function AiOverviewCheckerPage() {
  return <ToolPageView t={t} form={<AioChecker />} />;
}
