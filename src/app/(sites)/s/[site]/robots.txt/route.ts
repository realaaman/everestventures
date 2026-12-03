import { loadSite } from "../load";

// Every crawler is welcome, AI assistants included: being read is the point.
export async function GET(_: Request, { params }: { params: Promise<{ site: string }> }) {
  const live = await loadSite((await params).site);
  if (!live) return new Response("User-agent: *\nDisallow: /\n", { status: 404, headers: { "Content-Type": "text/plain" } });
  const bots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Googlebot", "Bingbot", "Applebot", "Applebot-Extended", "meta-externalagent", "CCBot"];
  const body = [...bots.map((b) => `User-agent: ${b}\nAllow: /\n`), "User-agent: *\nAllow: /\n", `Sitemap: ${live.url}/sitemap.xml`, ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600" } });
}
