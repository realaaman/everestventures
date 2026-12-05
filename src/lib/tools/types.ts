import type { EngineId } from "@/lib/scan/types";

// The shape of every free tool page (see src/components/tools/tool-page.tsx).
// Text may hold internal links written as [words](/path); the template turns
// them into real links, so pages can link each other in context.

export type Pair = [string, string];

export type Block =
  | { p: string }
  | { h3: string }
  | { list: string[]; ordered?: boolean }
  | { cards: Pair[] }
  | { steps: Pair[] }
  | { table: { head: string[]; rows: string[][] } }
  | { note: string }
  | { cta: string };

export type Section = {
  id: string; // keyword-rich anchor, e.g. "how-to-improve-perplexity-rankings"
  title: string; // the H2, and the table-of-contents entry
  blocks: Block[];
};

export type ToolPage = {
  slug: string; // URL path, no leading slash
  engine?: EngineId; // one platform's tracker; omit for cross-platform tools
  name: string; // short name used in copy, e.g. "Perplexity"
  label: string; // tool name, e.g. "Perplexity Visibility Tracker"
  badge?: string; // short mark on the free tools hub for cross-platform tools (default "vs")
  kind?: "tracker" | "utility"; // trackers ask AI about you; utilities check or build things for your site (default "tracker")
  h1: [string, string]; // [plain, accent]
  source: string; // lead tag saved with the email
  title: string; // <title> without the brand
  description: string;
  keywords: string[];
  lead: string;
  takeaways: string[]; // "Key takeaways" box at the top of the guide: direct, quotable answers
  updated?: string; // ISO date the guide was last reviewed (default TOOLS_UPDATED)
  heroChecks: string[];
  formTitle: string;
  formLead: string;
  sections: Section[]; // the guide, in table-of-contents order (FAQ is added last)
  faqId: string;
  faq: Pair[];
  final: { title: string; lead: string };
};

/** When the tool guides were first published and last reviewed. */
export const TOOLS_PUBLISHED = "2026-12-05";
export const TOOLS_UPDATED = "2026-12-05";
