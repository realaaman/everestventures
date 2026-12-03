import Anthropic from "@anthropic-ai/sdk";
import { domainOf } from "../names";
import type { Citation } from "../types";
import { answerStyle } from "./style";
import type { Engine } from "./types";

// Claude with Anthropic's server-side web search, located in the business's
// area (as claude.ai's search would be). Citations come back on text blocks.
let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 120_000, maxRetries: 3 }));

export const claudeEngine: Engine = {
  id: "claude",
  available: () => Boolean(process.env.ANTHROPIC_API_KEY),
  async ask(prompt, b) {
    const model = process.env.CLAUDE_MODEL || "claude-opus-5-5";
    const started = Date.now();
    const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: prompt }];
    let text = "";
    const citations: Citation[] = [];
    // A server-tool turn can pause; resume it (bounded) by sending the content back.
    for (let turn = 0; turn < 3; turn++) {
      const res = await anthropic().beta.messages.create({
        model,
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: answerStyle(b),
        output_config: { effort: "low" },
        tools: [
          {
            type: "web_search_20260209",
            name: "web_search",
            max_uses: 3,
            user_location: { type: "approximate", city: b.city || null, region: b.region ?? null, country: b.country },
          },
        ],
        messages,
      });
      for (const block of res.content) {
        if (block.type !== "text") continue;
        text += block.text;
        for (const c of block.citations ?? []) {
          if (c.type === "web_search_result_location" && c.url) {
            citations.push({ url: c.url, title: c.title ?? undefined, domain: domainOf(c.url) });
          }
        }
      }
      if (res.stop_reason === "refusal") throw new Error("claude refusal");
      if (res.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: res.content });
    }
    return { engine: "claude", model, text, citations, latencyMs: Date.now() - started };
  },
};
