import { AiAccuracy } from "@/components/tools/widgets/ai-accuracy";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-brand-sentiment-checker")!;
export const metadata = toolMetadata(t);

export default function AiSentimentCheckerPage() {
  return <ToolPageView t={t} form={<AiAccuracy mode="sentiment" />} />;
}
