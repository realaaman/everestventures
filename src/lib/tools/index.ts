import { aioChecker } from "./pages/aio-checker";
import { brand } from "./pages/brand";
import { chatgpt } from "./pages/chatgpt";
import { competitors } from "./pages/competitors";
import { crawlers } from "./pages/crawlers";
import { faq } from "./pages/faq";
import { aboutUs, gbpDescription, reviewReply } from "./pages/writers-a";
import { ratingCalc, reviewRequest } from "./pages/reviews";
import { comparison, landingPage, metaTags, promptIdeas } from "./pages/writers-b";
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
export const TOOL_PAGES: ToolPage[] = [geo, brand, chatgpt, perplexity, gemini, googleAio, aioChecker, competitors, readiness, crawlers, llms, schema, robots, faq, promptIdeas, reviewReply, gbpDescription, aboutUs, metaTags, comparison, landingPage, reviewRequest, ratingCalc];

export const toolBySlug = (slug: string) => TOOL_PAGES.find((t) => t.slug === slug);
export const TOOL_SOURCES = TOOL_PAGES.map((t) => t.source);

/** The AI writing tools, listed in their own group on the hub. */
export const WRITER_SLUGS = [promptIdeas, reviewReply, gbpDescription, aboutUs, metaTags, comparison, landingPage].map((t) => t.slug);

/** Review tools, listed in their own group on the hub. */
export const REVIEW_SLUGS = [reviewRequest, ratingCalc].map((t) => t.slug);
