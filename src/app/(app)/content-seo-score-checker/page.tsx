import { ContentScore } from "@/components/tools/widgets/content-score";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("content-seo-score-checker")!;
export const metadata = toolMetadata(t);

export default function ContentPage() {
  return <ToolPageView t={t} form={<ContentScore />} />;
}
