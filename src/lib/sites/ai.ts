import "server-only";
import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 180_000, maxRetries: 2 }));

export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** One Claude call that must return JSON matching `schema`. */
// Cheapest Claude by default (CLAUDE_SCAN_MODEL overrides); a call that fails on
// it is retried once on the full model (CLAUDE_MODEL), so nothing breaks.
const CHEAP_MODEL = process.env.CLAUDE_SCAN_MODEL || "claude-haiku-5-5";
const FULL_MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

// `images`: optional public image URLs the model should look at (sent before the text).
export async function structured<T>(system: string, user: string, schema: Record<string, unknown>, effort: "low" | "medium" | "high" = "medium", model?: string, images: string[] = []): Promise<T> {
  if (model) return structuredOn<T>(model, system, user, schema, effort, images);
  if (CHEAP_MODEL === FULL_MODEL) return structuredOn<T>(FULL_MODEL, system, user, schema, effort, images);
  try {
    return await structuredOn<T>(CHEAP_MODEL, system, user, schema, effort, images);
  } catch (e) {
    console.error(`AI writer failed on ${CHEAP_MODEL}, retrying on ${FULL_MODEL}:`, e instanceof Error ? e.message : e);
    return structuredOn<T>(FULL_MODEL, system, user, schema, effort, images);
  }
}

async function structuredOn<T>(model: string, system: string, user: string, schema: Record<string, unknown>, effort: "low" | "medium" | "high", images: string[] = []): Promise<T> {
  const content = images.length
    ? [...images.map((url) => ({ type: "image" as const, source: { type: "url" as const, url } })), { type: "text" as const, text: user }]
    : user;
  const stream = anthropic().messages.stream({
    model,
    max_tokens: 16000,
    system,
    output_config: { effort, format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === "refusal") throw new Error("The writer declined this request.");
  if (msg.stop_reason === "max_tokens") throw new Error("The writer ran out of room.");
  const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  return JSON.parse(text) as T;
}

// JSON-schema helpers (structured outputs need every key required and no extras).
export const str = (description: string) => ({ type: "string", description });
export const arr = (items: unknown, description: string) => ({ type: "array", items, description });
export const obj = (properties: Record<string, unknown>, description?: string) => ({
  type: "object",
  ...(description ? { description } : {}),
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
