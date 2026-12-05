import { Writer } from "@/components/tools/widgets/writer";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("meta-title-description-generator")!;
export const metadata = toolMetadata(t);

export default function MetaTagGeneratorPage() {
  return <ToolPageView t={t} form={<Writer id="meta-tags" />} />;
}
