import type { EngineId } from "@/lib/scan/types";

export type DashFix = { id: string; title: string; detail: string | null; lever: string; impact: number | null; effort: string | null; status: string; created_at: string; done_at?: string | null };
export type DashScan = {
  id: string;
  score: number | null;
  status: string;
  share_token: string;
  created_at: string;
  finished_at: string | null;
  is_sample: boolean;
  engine_scores?: Partial<Record<EngineId, number>> | null;
  named?: number | null;
  answered?: number | null;
  competitors?: { name: string; mentions: number; share: number }[] | null;
};
export type Client = { id: string; name: string; city: string | null; category: string | null; plan: string; createdAt: string; scans: DashScan[]; fixes: DashFix[] };
