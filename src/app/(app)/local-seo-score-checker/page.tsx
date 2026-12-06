import { LocalScore } from "@/components/tools/widgets/local-score";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("local-seo-score-checker")!;
export const metadata = toolMetadata(t);

export default function LocalSeoScorePage() {
  return <ToolPageView t={t} form={<LocalScore />} />;
}
