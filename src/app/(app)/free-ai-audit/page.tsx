import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { freeAudit } from "@/lib/tools/pages/free-audit";
import { AuditForm } from "./form";

// The free AI visibility audit, with the full SEO guide around the form.
export const metadata = toolMetadata(freeAudit);

export default function FreeAuditPage() {
  return <ToolPageView t={freeAudit} form={<AuditForm />} />;
}
