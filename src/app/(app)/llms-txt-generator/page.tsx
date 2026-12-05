import { LlmsGenerator } from "@/components/tools/widgets/llms-generator";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("llms-txt-generator")!;
export const metadata = toolMetadata(t);

export default function LlmsTxtGeneratorPage() {
  return <ToolPageView t={t} form={<LlmsGenerator />} />;
}
