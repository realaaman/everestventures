import { NextResponse, type NextRequest } from "next/server";
import { requester, researchThrottled } from "@/lib/scan/access";
import { readDraft } from "@/lib/scan/draft";
import { clean } from "@/lib/scan/resolve";
import { questionsForTopic, writeTopics } from "@/lib/scan/research";
import { buildPrompts } from "@/lib/scan/prompts";
import { aiConfigured } from "@/lib/sites/ai";
import type { Draft } from "@/lib/scan/draft";
import type { Rival } from "@/lib/scan/types";

// Onboarding steps 3–4: topics people ask AI about in this market, each with
// questions; or, with `topic`, questions for a topic the owner added.
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const draft = readDraft<Draft>(body.draft);
  if (!draft) return NextResponse.json({ error: "This setup expired. Please start again." }, { status: 410 });
  if (researchThrottled(await requester(req), 40)) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });

  const b = draft.business;
  const topic = clean(body.topic, 60);
  const rivals = Array.isArray(body.competitors)
    ? (body.competitors as Record<string, unknown>[]).flatMap((c) => (clean(c?.name, 80) ? [{ name: clean(c.name, 80)!, source: "you" as const } satisfies Rival] : [])).slice(0, 10)
    : [];

  if (!aiConfigured()) {
    // No AI connected: one topic of our standard questions, still editable.
    const qs = buildPrompts(b, 10).map((p) => ({ ...p, basis: "Common customer question" }));
    return NextResponse.json({ topics: [{ name: topic ?? `Finding a ${b.category.toLowerCase()}`, why: "", demand: 0.7, questions: qs.slice(0, topic ? 3 : 10) }] });
  }
  try {
    const write = () => (topic ? questionsForTopic(b, draft.research, topic).then((t) => [t]) : writeTopics(b, draft.research, rivals));
    const topics = await write().catch((e) => {
      console.error("topics failed, retrying", e);
      return write();
    });
    return NextResponse.json({ topics });
  } catch (e) {
    console.error("topics failed", e);
    return NextResponse.json({ error: "We couldn't write questions right now. Please try again." }, { status: 502 });
  }
}
