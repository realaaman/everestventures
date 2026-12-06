import { SitemapGenerator } from "@/components/tools/widgets/sitemap-generator";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("xml-sitemap-generator")!;
export const metadata = toolMetadata(t);

export default function SitemapPage() {
  return <ToolPageView t={t} form={<SitemapGenerator />} />;
}
