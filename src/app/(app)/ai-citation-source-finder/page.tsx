import { SourcesFinder } from "@/components/tools/widgets/sources-finder";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-citation-source-finder")!;
export const metadata = toolMetadata(t);

export default function CitationSourceFinderPage() {
  return <ToolPageView t={t} form={<SourcesFinder />} />;
}
