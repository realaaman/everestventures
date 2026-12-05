import { SovCalc } from "@/components/tools/widgets/sov-calc";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("ai-share-of-voice-calculator")!;
export const metadata = toolMetadata(t);

export default function ShareOfVoiceCalculatorPage() {
  return <ToolPageView t={t} form={<SovCalc />} />;
}
