import { FaqGenerator } from "@/components/tools/widgets/faq-generator";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-faq-generator")!;
export const metadata = toolMetadata(t);

export default function AiFaqGeneratorPage() {
  return <ToolPageView t={t} form={<FaqGenerator />} />;
}
