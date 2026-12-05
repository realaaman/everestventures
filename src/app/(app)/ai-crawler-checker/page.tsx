import { CrawlerChecker } from "@/components/tools/widgets/crawler-checker";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-crawler-checker")!;
export const metadata = toolMetadata(t);

export default function AiCrawlerCheckerPage() {
  return <ToolPageView t={t} form={<CrawlerChecker />} />;
}
