import { Writer } from "@/components/tools/widgets/writer";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("local-landing-page-generator")!;
export const metadata = toolMetadata(t);

export default function LocalLandingPageGeneratorPage() {
  return <ToolPageView t={t} form={<Writer id="landing-page" />} />;
}
