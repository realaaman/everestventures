import { llmsTxt } from "@/lib/sites/view";
import { loadSite } from "../load";

export async function GET(_: Request, { params }: { params: Promise<{ site: string }> }) {
  const live = await loadSite((await params).site);
  if (!live) return new Response("Not found", { status: 404 });
  return new Response(llmsTxt(live.site, live.url), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600" } });
}
