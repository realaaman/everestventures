import { SchemaGenerator } from "@/components/tools/widgets/schema-generator";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("schema-markup-generator")!;
export const metadata = toolMetadata(t);

export default function SchemaMarkupGeneratorPage() {
  return <ToolPageView t={t} form={<SchemaGenerator />} />;
}
