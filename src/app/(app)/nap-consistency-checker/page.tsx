import { GbpAudit } from "@/components/tools/widgets/gbp-audit";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("nap-consistency-checker")!;
export const metadata = toolMetadata(t);

export default function NapCheckerPage() {
  return <ToolPageView t={t} form={<GbpAudit mode="nap" />} />;
}
