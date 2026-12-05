import { Writer } from "@/components/tools/widgets/writer";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("google-business-profile-description-generator")!;
export const metadata = toolMetadata(t);

export default function GbpDescriptionGeneratorPage() {
  return <ToolPageView t={t} form={<Writer id="gbp-description" />} />;
}
