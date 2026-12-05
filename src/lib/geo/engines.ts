import "server-only";
import { enginesForScan } from "@/lib/scan/engines";
import type { EngineId } from "@/lib/scan/types";

/** Engines with real API keys set. Empty means the tracker can't measure anything (we never use sample answers here). */
export function liveEngines(): EngineId[] {
  const { engines, sample } = enginesForScan();
  return sample ? [] : engines.map((e) => e.id);
}
