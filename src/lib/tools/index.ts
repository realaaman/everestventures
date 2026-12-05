import { aioChecker } from "./pages/aio-checker";
import { brand } from "./pages/brand";
import { chatgpt } from "./pages/chatgpt";
import { competitors } from "./pages/competitors";
import { crawlers } from "./pages/crawlers";
import { faq } from "./pages/faq";
import { llms } from "./pages/llms";
import { readiness } from "./pages/readiness";
import { robots } from "./pages/robots";
import { schema } from "./pages/schema";
import { gemini } from "./pages/gemini";
import { geo } from "./pages/geo";
import { googleAio } from "./pages/google-aio";
import { perplexity } from "./pages/perplexity";
import type { ToolPage } from "./types";

/** Every public free tool page, in the order they're listed. */
export const TOOL_PAGES: ToolPage[] = [geo, brand, chatgpt, perplexity, gemini, googleAio, aioChecker, competitors, readiness, crawlers, llms, schema, robots, faq];

export const toolBySlug = (slug: string) => TOOL_PAGES.find((t) => t.slug === slug);
export const TOOL_SOURCES = TOOL_PAGES.map((t) => t.source);
