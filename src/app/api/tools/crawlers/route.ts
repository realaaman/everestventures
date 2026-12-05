import { NextResponse, type NextRequest } from "next/server";
import robotsParser from "robots-parser";
import { isSafeHost } from "@/lib/geo/safe-url";
import { body, publicDomain, throttle } from "@/lib/tools/server/gate";

// AI crawler checker: what robots.txt says to each AI bot, and whether the
// server actually lets a request with that bot's user agent through (firewalls
// and CDNs often block AI bots even when robots.txt allows them).

const BOTS = [
  { bot: "OAI-SearchBot", owner: "OpenAI", purpose: "search", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot" },
  { bot: "ChatGPT-User", owner: "OpenAI", purpose: "user", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot" },
  { bot: "GPTBot", owner: "OpenAI", purpose: "training", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot" },
  { bot: "PerplexityBot", owner: "Perplexity", purpose: "search", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)" },
  { bot: "Perplexity-User", owner: "Perplexity", purpose: "user", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)" },
  { bot: "Googlebot", owner: "Google", purpose: "search", ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
  { bot: "Google-Extended", owner: "Google", purpose: "training", ua: "" },
  { bot: "Bingbot", owner: "Microsoft", purpose: "search", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36" },
  { bot: "ClaudeBot", owner: "Anthropic", purpose: "training", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)" },
  { bot: "Claude-SearchBot", owner: "Anthropic", purpose: "search", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +searchbot@anthropic.com)" },
  { bot: "Claude-User", owner: "Anthropic", purpose: "user", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)" },
  { bot: "Applebot-Extended", owner: "Apple", purpose: "training", ua: "" },
  { bot: "meta-externalagent", owner: "Meta", purpose: "training", ua: "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)" },
  { bot: "Bytespider", owner: "ByteDance", purpose: "training", ua: "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)" },
  { bot: "CCBot", owner: "Common Crawl", purpose: "training", ua: "CCBot/2.0 (https://commoncrawl.org/faq/)" },
] as const;

async function fetchAs(url: string, ua: string) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": ua, Accept: "text/html,*/*" }, redirect: "manual", signal: AbortSignal.timeout(8000) });
    return r.status;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 20);
  if (limited) return limited;
  const d = await publicDomain((await body(req)).domain);
  if ("error" in d) return d.error;
  const origin = `https://${d.domain}`;
  // Follow the homepage redirect once (apex → www), as crawlers do.
  let base = origin;
  try {
    const r = await fetch(`${origin}/`, { redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 (compatible; VisibloomBot/1.0; +https://www.visibloom.ai/bot)" } });
    base = new URL(r.url || origin).origin;
  } catch {
    return NextResponse.json({ error: "We couldn’t reach that website. Is it online?" }, { status: 422 });
  }
  if (base !== origin && !(await isSafeHost(new URL(base).hostname))) return NextResponse.json({ error: "That website redirects somewhere we can’t check." }, { status: 400 });
  let robotsText = "";
  let robotsFound = false;
  try {
    const r = await fetch(`${base}/robots.txt`, { signal: AbortSignal.timeout(6000), redirect: "follow" });
    if (r.ok && !/html/i.test(r.headers.get("content-type") ?? "")) {
      robotsText = (await r.text()).slice(0, 100_000);
      robotsFound = true;
    }
  } catch {}
  const robots = robotsParser(`${base}/robots.txt`, robotsText);
  const browser = await fetchAs(`${base}/`, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36");
  const results = await Promise.all(
    BOTS.map(async (b) => {
      const allowed = robots.isAllowed(`${base}/`, b.bot) !== false;
      const status = b.ua ? await fetchAs(`${base}/`, b.ua) : null;
      const firewall = status !== null && browser !== null && browser < 400 && status >= 400;
      return { bot: b.bot, owner: b.owner, purpose: b.purpose, robots: allowed, status, firewall, tested: Boolean(b.ua) };
    }),
  );
  return NextResponse.json({ domain: base.replace(/^https?:\/\//, ""), robotsFound, robotsText: robotsText.slice(0, 4000), browserStatus: browser, results });
}
