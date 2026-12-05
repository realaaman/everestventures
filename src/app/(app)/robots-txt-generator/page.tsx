import { RobotsGenerator } from "@/components/tools/widgets/robots-generator";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("robots-txt-generator")!;
export const metadata = toolMetadata(t);

export default function RobotsTxtGeneratorPage() {
  return <ToolPageView t={t} form={<RobotsGenerator />} />;
}
