import type { EngineId } from "@/lib/scan/types";

// The AI Visibility Intelligence Report: one structured record that the deck,
// the editor, exports and the GEO rank tracker all render from. Measured data
// lives here; the owner's edits live in `slides` (and `overrides`), never
// written over the evidence.

/** Engines we can show. "copilot" has no integration yet: always "not measured". */
export type EngineKey = EngineId | "copilot";

export type Intent = "informational" | "commercial" | "transactional" | "comparison" | "trust" | "local";

export type Sentiment = { positive: number; neutral: number; negative: number; mixed: number };

/** One AI answer to one prompt. */
export type PromptResult = {
  engine: EngineKey;
  run: number;
  /** The brand is named. */
  mentioned: boolean;
  /** The brand is explicitly suggested as a choice (not just listed or warned about). */
  recommended: boolean;
  /** The brand's own domain is among the answer's citations. */
  cited: boolean;
  /** Position in an explicitly ordered list, when the answer had one. */
  position: number | null;
  competitors: string[];
  /** Cited URLs. */
  sources: string[];
  sentiment: keyof Sentiment | null;
  /** A short excerpt of the answer (evidence). */
  excerpt?: string;
  failed?: boolean;
};

export type ReportPrompt = {
  id: string;
  text: string;
  intent: Intent;
  /** Names the brand ("Is X any good?") rather than the category. */
  branded: boolean;
  results: PromptResult[];
};

export type EngineMeta = {
  id: EngineKey;
  status: "measured" | "not_measured" | "failed";
  /** Model or product identifier, where the provider gives one. */
  model?: string;
  /** How it was measured, e.g. "API with web search" or "Google results via a data provider". */
  via?: string;
};

export type Competitor = { name: string; domain?: string };

export type SourceKind = "own" | "competitor" | "review" | "publication" | "directory" | "forum" | "news" | "other";

export type CitationSource = {
  url: string;
  domain: string;
  title?: string;
  kind: SourceKind;
};

export type Evidence = { engine: EngineKey; prompt: string; text: string; at?: string };

export type Finding = {
  id: string;
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
  fix?: string;
  urls?: string[];
};

export type Effort = "low" | "medium" | "high";
export type Priority = "high" | "medium" | "low";

export type ContentIdea = {
  title: string;
  cluster: string;
  intent: Intent;
  prompts: string[];
  competitorSources: string[];
  effort: Effort;
  priority: Priority;
  format: string;
  brief: string[];
};

export type PageFix = {
  url: string;
  issue: string;
  prompt: string;
  fix: string;
  heading: string;
  effort: Effort;
  priority: Priority;
  before?: string;
  after?: string;
};

export type Outreach = {
  site: string;
  url: string;
  topic: string;
  competitors: string[];
  citations: number;
  reason: string;
  approach: string;
  contact?: string;
};

export type RoadmapAction = {
  phase: 1 | 2 | 3;
  action: string;
  priority: Priority;
  effort: Effort;
  owner: string;
  evidence: string;
  measure: string;
  due: string;
};

export type Growth = {
  /** Monthly relevant AI discovery opportunities, when known. Null: the owner must assume. */
  opportunities: number | null;
  targetRate: number;
  ctr: number;
  conversion: number;
  customerValue: number | null;
};

export type SlideId =
  | "cover" | "summary" | "journey" | "perception" | "platforms" | "competitors" | "branded" | "prompts" | "missed"
  | "citations" | "sentiment" | "technical" | "content" | "pages" | "outreach" | "growth" | "roadmap" | "close";

export type SlideConfig = {
  id: SlideId | `custom-${string}`;
  hidden?: boolean;
  /** The owner's headline / description, replacing the generated one. */
  title?: string;
  body?: string;
  notes?: string;
};

export type Report = {
  version: 1;
  /** Scoring methodology (see metrics.ts). Old reports keep the version they were scored with. */
  methodology: "vb-1";
  id: string;
  /** Illustrative data: every slide carries the sample label. */
  sample: boolean;
  createdAt: string;
  prospect: {
    name: string;
    domain: string;
    category: string;
    city?: string;
    region?: string;
    country: string;
    language: string;
  };
  engines: EngineMeta[];
  prompts: ReportPrompt[];
  competitors: Competitor[];
  sources: CitationSource[];
  perception: {
    description: string;
    positioning: string;
    services: string[];
    missing: string[];
    topics: string[];
    incorrect: { claim: string; engine: EngineKey; note: string }[];
    inconsistencies: string[];
  };
  evidence: Evidence[];
  sentiment: { sources: Sentiment; trust: string[]; concerns: string[] };
  technical: Finding[];
  content: ContentIdea[];
  pageFixes: PageFix[];
  outreach: Outreach[];
  growth: Growth;
  roadmap: RoadmapAction[];
  slides: SlideConfig[];
  limitations: string[];
};

export const SLIDE_ORDER: SlideId[] = [
  "cover", "summary", "journey", "perception", "platforms", "competitors", "branded", "prompts", "missed",
  "citations", "sentiment", "technical", "content", "pages", "outreach", "growth", "roadmap", "close",
];

export const SAMPLE_LABEL = "Illustrative sample — fictional company and demonstration data.";
