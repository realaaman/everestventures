import { type NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { overDailyLimit, requester, researchThrottled } from "@/lib/scan/access";
import { readFacts } from "@/lib/scan/facts";
import { ResolveError, businessInput } from "@/lib/scan/resolve";

// Onboarding step 1b: read the business's website and say back what it sells,
// who buys it and where. Streams each page as it's read (one JSON per line),
// then the facts, for the owner to confirm. Free: nothing is researched yet.
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "Scans aren’t switched on yet." }, { status: 503 });
  const input = businessInput((await req.json().catch(() => ({}))) as Record<string, unknown>);
  if (!input.placeId && !input.website && !input.name) return NextResponse.json({ error: "Type your business name, or pick it from the list." }, { status: 400 });
  const r = await requester(req);
  const limited = await overDailyLimit(r);
  if (limited) return limited;
  if (researchThrottled(r, 20)) return NextResponse.json({ error: "Too many setups from this network in the last hour. Please try again later." }, { status: 429 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      const send = (o: unknown) => c.enqueue(enc.encode(`${JSON.stringify(o)}\n`));
      try {
        const facts = await readFacts(input, (path, title) => send({ type: "page", path, title: title.slice(0, 90) }));
        send({ type: "facts", facts });
      } catch (e) {
        if (!(e instanceof ResolveError)) console.error("reading facts failed", e);
        send({ type: "error", error: e instanceof ResolveError ? e.message : "We couldn't read your business just now. Please try again." });
      }
      c.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
