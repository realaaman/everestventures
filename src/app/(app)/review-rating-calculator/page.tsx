import { RatingCalc } from "@/components/tools/widgets/rating-calc";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("review-rating-calculator")!;
export const metadata = toolMetadata(t);

export default function ReviewRatingCalculatorPage() {
  return <ToolPageView t={t} form={<RatingCalc />} />;
}
