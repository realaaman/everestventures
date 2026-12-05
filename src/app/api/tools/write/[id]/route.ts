import { NextResponse, type NextRequest } from "next/server";
import { isSafeHost } from "@/lib/geo/safe-url";
import { parsePage, USER_AGENT } from "@/lib/scan/website";
import { aiConfigured, structured } from "@/lib/sites/ai";
import { body, text, throttle } from "@/lib/tools/server/gate";
import { LIMITS, WRITERS } from "@/lib/tools/server/writers";

// One endpoint for every free AI writer. The body holds the writer's fields;
// "url" (meta tags only) is read and its text passed along as "page".

async function readPage(raw: string) {
  try {
    const url = new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`);
    if (!(await isSafeHost(url.hostname))) return "";
    const r = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(8000) });
    if (!r.ok || !(r.headers.get("content-type") ?? "").includes("html")) return "";
    if (!(await isSafeHost(new URL(r.url).hostname))) return "";
    const { page } = parsePage(r.url, (await r.text()).slice(0, 800_000));
    return `Current title: ${page.title}\nCurrent description: ${page.description}\nMain heading: ${page.h1.join(" / ")}\nText: ${page.text.slice(0, 4000)}`;
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const w = WRITERS[(await params).id];
  if (!w) return NextResponse.json({ error: "Unknown tool." }, { status: 404 });
  const limited = await throttle(req, 8);
  if (limited) return limited;
  if (!aiConfigured()) return NextResponse.json({ error: "This tool isn’t available right now. Please try again later." }, { status: 503 });

  const b = await body(req);
  const v: Record<string, string> = {};
  for (const f of w.fields) v[f] = text(b[f], LIMITS[f] ?? 200);
  if (w.fields.includes("page") && !v.page && typeof b.url === "string" && b.url.trim()) v.page = await readPage(text(b.url, 300));
  const missing = w.required.filter((f) => !v[f]);
  if (missing.length) return NextResponse.json({ error: "Please fill in the required fields." }, { status: 400 });

  const brief = Object.entries(v)
    .filter(([, x]) => x)
    .map(([k, x]) => `${k}: ${x}`)
    .join("\n");
  try {
    return NextResponse.json(await structured(w.system, brief, w.schema, "low"));
  } catch {
    return NextResponse.json({ error: "We couldn’t write that just now. Please try again in a minute." }, { status: 502 });
  }
}
