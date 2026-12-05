import { ReviewKit } from "@/components/tools/widgets/review-kit";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("review-request-generator")!;
export const metadata = toolMetadata(t);

export default function ReviewRequestGeneratorPage() {
  return <ToolPageView t={t} form={<ReviewKit />} />;
}
