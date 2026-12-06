import { LocalKeywords } from "@/components/tools/widgets/local-keywords";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("local-keyword-generator")!;
export const metadata = toolMetadata(t);

export default function LocalKeywordGeneratorPage() {
  return <ToolPageView t={t} form={<LocalKeywords />} />;
}
