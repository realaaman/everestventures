import { Writer } from "@/components/tools/widgets/writer";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("review-reply-generator")!;
export const metadata = toolMetadata(t);

export default function ReviewReplyGeneratorPage() {
  return <ToolPageView t={t} form={<Writer id="review-reply" />} />;
}
