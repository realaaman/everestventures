import type { Business, EngineId, RawAnswer } from "../types";

export interface Engine {
  id: EngineId;
  /** True when the API key for this engine is configured. */
  available(): boolean;
  ask(prompt: string, business: Business): Promise<RawAnswer>;
}
