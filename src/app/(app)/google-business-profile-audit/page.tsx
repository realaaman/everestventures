import { GbpAudit } from "@/components/tools/widgets/gbp-audit";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("google-business-profile-audit")!;
export const metadata = toolMetadata(t);

export default function GbpAuditPage() {
  return <ToolPageView t={t} form={<GbpAudit mode="audit" />} />;
}
