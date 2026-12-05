import type { EngineId } from "@/lib/scan/types";
import type { SourceKind } from "@/lib/report/types";

// GEO Rank Tracker data. Raw answers (GeoAnswer) are evidence; GeoResult is
// derived from them with a versioned methodology (see metrics.ts) and can be
// recomputed from the evidence at any time.

export type Goal = "mention" | "recommend" | "cite" | "all";
export type EngineChoice = EngineId | "copilot";

export type GeoConfig = {
  domain: string;
  brand?: string;
  aliases: string[];
  competitors: string[]; // domains the user gave us
  industry?: string;
  goal: Goal;
  prompts: string[]; // as submitted
  engines: EngineId[];
  country: string; // display name, e.g. "United States"
  countryCode: string; // ISO-2
  language: string; // display name, e.g. "English"
  runs: number; // repeated asks of each wording
  variations: number; // same-intent rewordings per prompt (on top of the original)
  paid: boolean; // larger sample allowed
};

export type Sentiment = "positive" | "neutral" | "negative" | "mixed";

export type GeoAnswer = {
  promptIndex: number;
  variant: number;
  run: number;
  engine: EngineId;
  prompt: string;
  model?: string;
  text: string;
  citations: { url: string; title?: string; domain: string }[];
  noAnswer?: boolean;
  error?: string;
  at: string;
  /** Read from the answer. */
  named: boolean;
  position: number | null; // place in an explicitly ordered list, when there was one
  ordered: boolean; // the answer was a numbered list, so positions mean something
  brands: { name: string; recommended: boolean }[]; // every business/brand named, in order
  recommended: boolean; // the prospect was explicitly suggested
  sentiment: Sentiment | null; // about the prospect, when named
  /** How "recommended" was decided: the AI reader, or the list heuristic when it's unavailable. */
  judgedBy: "ai" | "heuristic";
};

export type Interval = { low: number; high: number };

export type Rates = {
  valid: number;
  failed: number;
  noAnswer: number;
  mention: number;
  recommendation: number;
  citation: number;
  prominence: number;
  avgPosition: number | null;
  ci: { mention: Interval; recommendation: Interval; citation: Interval };
};

export type Band = "Open opportunity" | "Low competition" | "Competitive" | "Highly competitive" | "Dominated";

export type Scored = {
  score: number;
  range: Interval; // 80% bootstrap range
  band: Band | null; // null: too uncertain to name a band
  lowConfidence: boolean;
};

export type DifficultyPart = {
  id: string;
  label: string;
  weight: number;
  value: number | null; // 0–100, higher = harder; null = not measured
  detail: string;
};

export type BrandRow = {
  name: string;
  domain?: string;
  you: boolean;
  mentions: number;
  mentionRate: number;
  recommendationRate: number;
  citationRate: number;
  avgPosition: number | null;
  share: number;
};

export type SourceRow = {
  url: string;
  domain: string;
  title?: string;
  kind: SourceKind;
  count: number;
  withYou: number;
  competitors: string[];
  action: string;
};

export type FunnelStage = {
  id: "access" | "retrieval" | "citation" | "mention" | "recommendation";
  label: string;
  observable: boolean;
  appeared: boolean | null;
  evidence: string;
  competitors: string[];
  gap: string;
  action: string;
};

export type PromptStats = {
  index: number;
  text: string;
  variants: { variant: number; text: string; rates: Rates }[];
  rates: Rates;
  visibility: Scored;
  competition: Scored;
  difficulty: Scored & { parts: DifficultyPart[] };
  leaderboard: BrandRow[];
};

export type ContentOpportunity = {
  title: string;
  prompt: string;
  intent: string;
  format: string;
  evidence: string;
  examples: string[]; // cited competitor/third-party URLs
  headings: string[];
  topics: string[];
  effort: "low" | "medium" | "high";
  priority: "high" | "medium" | "low";
};

export type RelatedPrompt = { text: string; relevance: number; note: string };

export type Action = {
  group: "immediate" | "short" | "long";
  title: string;
  priority: "high" | "medium" | "low";
  evidence: string;
  effort: "low" | "medium" | "high";
  area: string;
  owner: string;
};

export type Authority = { domain: string; url: string; count: number; competitors: string[]; kind: SourceKind; reason: string; approach: string };

export type GapRow = { aspect: string; you: string; leader: string; observed: boolean; note: string };

export type CrawlerRow = { bot: string; owner: string; purpose: "search" | "training" | "user"; allowed: boolean | null; implication: string };

export type GeoResult = {
  methodology: "geo-1";
  createdAt: string;
  sample?: boolean;
  brand: string;
  domain: string;
  config: Pick<GeoConfig, "prompts" | "engines" | "country" | "language" | "runs" | "variations" | "goal">;
  environment: { engine: EngineId; model?: string; via: string; location: string; limits: string }[];
  totals: { responses: number; valid: number; failed: number; noAnswer: number; prompts: number; wordings: number };
  overall: { rates: Rates; visibility: Scored; competition: Scored; difficulty: Scored & { parts: DifficultyPart[] }; rank: number | null; of: number };
  prompts: PromptStats[];
  leaderboard: BrandRow[];
  funnel: FunnelStage[];
  citations: { total: number; unique: number; own: number; competitor: number; thirdParty: number; kinds: { kind: SourceKind; count: number }[]; domains: { domain: string; count: number }[]; sources: SourceRow[] };
  gaps: GapRow[];
  technical: { checks: { title: string; ok: boolean; detail: string; pages?: string[] }[]; crawlers: CrawlerRow[]; read: boolean; error?: string };
  related: RelatedPrompt[];
  content: ContentOpportunity[];
  authority: Authority[];
  actions: Action[];
  summary: { text: string; opportunity: string; by: "ai" | "rules" };
  answers: GeoAnswer[];
};
