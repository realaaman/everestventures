import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

// The actual AI answers behind a report ("show me what ChatGPT said").
// Same access rule as the report: anyone holding the share token.
export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = supabaseAdmin();
  const { data: scan } = await db.from("scans").select("id, scan_prompts(id, text, position)").eq("share_token", token).maybeSingle();
  if (!scan) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { data: answers } = await db
    .from("scan_answers")
    .select("prompt_id, engine, run_index, model, raw_text, target_named, target_position, no_answer, error, answer_mentions(name, position, is_target), answer_citations(url, domain, title)")
    .eq("scan_id", scan.id);
  const prompts = new Map((scan.scan_prompts as { id: string; text: string; position: number }[]).map((p) => [p.id, p]));
  const out = (answers ?? [])
    .filter((a) => !a.error)
    .map((a) => ({
      prompt: prompts.get(a.prompt_id)?.text ?? "",
      position: prompts.get(a.prompt_id)?.position ?? 0,
      engine: a.engine,
      run: a.run_index,
      model: a.model,
      text: a.raw_text,
      named: a.target_named,
      rank: a.target_position,
      noAnswer: a.no_answer,
      mentions: a.answer_mentions,
      citations: a.answer_citations,
    }))
    .sort((x, y) => x.position - y.position || x.engine.localeCompare(y.engine) || x.run - y.run);
  return NextResponse.json({ answers: out }, { headers: { "Cache-Control": "no-store" } });
}
