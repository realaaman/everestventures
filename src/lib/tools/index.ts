import { chatgpt } from "./pages/chatgpt";
import { competitors } from "./pages/competitors";
import { gemini } from "./pages/gemini";
import { geo } from "./pages/geo";
import { googleAio } from "./pages/google-aio";
import { perplexity } from "./pages/perplexity";
import type { ToolPage } from "./types";

/** Every public free tool page, in the order they're listed. */
export const TOOL_PAGES: ToolPage[] = [geo, chatgpt, perplexity, gemini, googleAio, competitors];

export const toolBySlug = (slug: string) => TOOL_PAGES.find((t) => t.slug === slug);
export const TOOL_SOURCES = TOOL_PAGES.map((t) => t.source);
