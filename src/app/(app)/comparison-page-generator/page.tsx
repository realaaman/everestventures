import { Writer } from "@/components/tools/widgets/writer";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("comparison-page-generator")!;
export const metadata = toolMetadata(t);

export default function ComparisonPageGeneratorPage() {
  return <ToolPageView t={t} form={<Writer id="comparison" />} />;
}
