import { BrandChecker } from "@/components/tools/widgets/brand-checker";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("is-my-business-on-chatgpt")!;
export const metadata = toolMetadata(t);

export default function IsMyBusinessOnChatGPTPage() {
  return <ToolPageView t={t} form={<BrandChecker />} />;
}
