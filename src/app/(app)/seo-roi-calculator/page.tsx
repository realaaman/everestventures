import { SeoRoi } from "@/components/tools/widgets/seo-roi";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("seo-roi-calculator")!;
export const metadata = toolMetadata(t);

export default function SeoRoiPage() {
  return <ToolPageView t={t} form={<SeoRoi />} />;
}
