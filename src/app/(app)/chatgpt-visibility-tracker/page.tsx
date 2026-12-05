import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("chatgpt-visibility-tracker")!;
export const metadata = toolMetadata(t);

export default function ChatGPTTrackerPage() {
  return <ToolPageView t={t} />;
}
