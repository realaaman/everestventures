import { Writer } from "@/components/tools/widgets/writer";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-prompt-ideas-generator")!;
export const metadata = toolMetadata(t);

export default function PromptIdeasGeneratorPage() {
  return <ToolPageView t={t} form={<Writer id="prompt-ideas" />} />;
}
