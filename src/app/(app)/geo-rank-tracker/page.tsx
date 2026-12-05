import { GeoForm } from "@/components/geo/geo-form";
import { ToolPageView, toolMetadata } from "@/components/tools/tool-page";
import { GEO_LIMITS } from "@/lib/geo/config";
import { liveEngines } from "@/lib/geo/engines";
import { toolBySlug } from "@/lib/tools";

const t = toolBySlug("geo-rank-tracker")!;
export const metadata = toolMetadata(t);

export default function GeoRankTrackerPage() {
  return <ToolPageView t={t} form={<GeoForm live={liveEngines()} maxPrompts={GEO_LIMITS.free.prompts} />} />;
}
