"use client";

import { useMemo, useState } from "react";
import { Code, Field, Results, Tone, area, field } from "./kit";

// robots.txt builder with every major AI bot switchable. Runs in the browser.

type Purpose = "search" | "user" | "training";
const BOTS: { bot: string; owner: string; purpose: Purpose }[] = [
  { bot: "OAI-SearchBot", owner: "OpenAI", purpose: "search" },
  { bot: "ChatGPT-User", owner: "OpenAI", purpose: "user" },
  { bot: "GPTBot", owner: "OpenAI", purpose: "training" },
  { bot: "PerplexityBot", owner: "Perplexity", purpose: "search" },
  { bot: "Perplexity-User", owner: "Perplexity", purpose: "user" },
  { bot: "Claude-SearchBot", owner: "Anthropic", purpose: "search" },
  { bot: "Claude-User", owner: "Anthropic", purpose: "user" },
  { bot: "ClaudeBot", owner: "Anthropic", purpose: "training" },
  { bot: "Googlebot", owner: "Google", purpose: "search" },
  { bot: "Google-Extended", owner: "Google", purpose: "training" },
  { bot: "Bingbot", owner: "Microsoft", purpose: "search" },
  { bot: "Applebot", owner: "Apple", purpose: "search" },
  { bot: "Applebot-Extended", owner: "Apple", purpose: "training" },
  { bot: "DuckAssistBot", owner: "DuckDuckGo", purpose: "user" },
  { bot: "meta-externalagent", owner: "Meta", purpose: "training" },
  { bot: "Bytespider", owner: "ByteDance", purpose: "training" },
  { bot: "Amazonbot", owner: "Amazon", purpose: "training" },
  { bot: "CCBot", owner: "Common Crawl", purpose: "training" },
];
// Regular search engines: blocking them removes the site from search itself, so no preset does.
const CORE = new Set(["Googlebot", "Bingbot", "Applebot"]);
const PRESETS: [string, string, (p: Purpose) => boolean][] = [
  ["Recommended", "AI search and assistants in, training bots out", (p) => p !== "training"],
  ["Allow everything", "Every AI bot can read the site", () => true],
  ["Search only", "Only search crawlers; no live user fetches or training", (p) => p === "search"],
  ["Block all AI", "Keeps out AI-only bots; Google, Bing and Apple search stay open", () => false],
];
const LABEL = { search: "Search", user: "User visits", training: "Training" } as const;

export function RobotsGenerator() {
  const [allow, setAllow] = useState<Record<string, boolean>>(() => Object.fromEntries(BOTS.map((b) => [b.bot, b.purpose !== "training"])));
  const [sitemap, setSitemap] = useState("");
  const [privatePaths, setPrivatePaths] = useState("/wp-admin/\n/cart/\n/checkout/\n/account/");
  const [shown, setShown] = useState(false);
  const pick = (f: (p: Purpose) => boolean, b: (typeof BOTS)[number]) => CORE.has(b.bot) || f(b.purpose);
  const applyPreset = (f: (p: Purpose) => boolean) => setAllow(Object.fromEntries(BOTS.map((b) => [b.bot, pick(f, b)])));

  const code = useMemo(() => {
    const paths = privatePaths.split("\n").map((x) => x.trim()).filter((x) => x.startsWith("/"));
    const out = ["# robots.txt built with Visibloom’s free generator: visibloom.ai/robots-txt-generator", "", "User-agent: *", ...(paths.length ? paths.map((p) => `Disallow: ${p}`) : ["Disallow:"]), ""];
    const yes = BOTS.filter((b) => allow[b.bot]);
    const no = BOTS.filter((b) => !allow[b.bot]);
    if (yes.length) out.push("# AI bots allowed", ...yes.flatMap((b) => [`User-agent: ${b.bot}`]), ...(paths.length ? paths.map((p) => `Disallow: ${p}`) : []), "Allow: /", "");
    if (no.length) out.push("# AI bots blocked", ...no.map((b) => `User-agent: ${b.bot}`), "Disallow: /", "");
    let sm = sitemap.trim();
    if (sm && !/^https?:\/\//.test(sm)) sm = `https://${sm}`;
    if (sm) out.push(`Sitemap: ${sm}`);
    return out.join("\n").trim() + "\n";
  }, [allow, sitemap, privatePaths]);

  const blockedSearch = BOTS.filter((b) => !allow[b.bot] && b.purpose !== "training" && !CORE.has(b.bot));
  const blockedCore = BOTS.filter((b) => !allow[b.bot] && CORE.has(b.bot));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setShown(true);
      }}
      className="mt-5 grid gap-4"
    >
      <div>
        <p className="text-sm font-semibold">Start from a preset</p>
        <div className="mt-2 grid gap-2">
          {PRESETS.map(([name, sub, f]) => {
            const active = BOTS.every((b) => allow[b.bot] === pick(f, b));
            return (
              <button key={name} type="button" onClick={() => applyPreset(f)} className={`rounded-2xl border px-4 py-3 text-left transition ${active ? "border-accent bg-accent/5" : "border-black/10 bg-cream2 hover:border-accent"}`}>
                <span className="block text-sm font-semibold">{name}</span>
                <span className="block text-xs text-muted">{sub}</span>
              </button>
            );
          })}
        </div>
      </div>
      <Field name="Sitemap URL (optional)">
        <input className={field} value={sitemap} onChange={(e) => setSitemap(e.target.value)} placeholder="https://yourbusiness.com/sitemap.xml" />
      </Field>
      <button type="submit" className="inline-flex h-12 w-full items-center justify-center rounded-full bg-accent px-7 text-[15px] font-semibold text-white hover:bg-accent2">
        Build my robots.txt
      </button>

      {shown && (
        <Results title="Your robots.txt" sub="Switch any bot on or off; the file updates as you go. Upload it to the root of your site so it opens at yourdomain.com/robots.txt, replacing the old one.">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="grid content-start gap-4">
              <div className="flex flex-wrap gap-2">
                {PRESETS.map(([name, , f]) => (
                  <button key={name} type="button" onClick={() => applyPreset(f)} className="h-9 rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
                    {name}
                  </button>
                ))}
              </div>
              <div className="overflow-hidden rounded-[20px] border border-black/5">
                {BOTS.map((b) => (
                  <label key={b.bot} className="flex cursor-pointer items-center justify-between gap-3 border-b border-black/5 px-4 py-2.5 last:border-0 hover:bg-cream2/50">
                    <span>
                      <span className="text-sm font-semibold">{b.bot}</span> <span className="text-xs text-muted">· {b.owner}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <Tone tone={b.purpose === "training" ? "neutral" : "good"}>{LABEL[b.purpose]}</Tone>
                      <input type="checkbox" role="switch" className="size-5 accent-[#F2641E]" checked={allow[b.bot]} onChange={(e) => setAllow((a) => ({ ...a, [b.bot]: e.target.checked }))} aria-label={`Allow ${b.bot}`} />
                    </span>
                  </label>
                ))}
              </div>
              <Field name="Private paths to keep out of every crawler" hint="One per line, starting with /. Leave empty to allow everything.">
                <textarea className={area} rows={4} value={privatePaths} onChange={(e) => setPrivatePaths(e.target.value)} />
              </Field>
            </div>
            <div className="grid content-start gap-4 lg:sticky lg:top-4 lg:self-start">
              {blockedCore.length > 0 && (
                <p className="rounded-2xl bg-[#FBE7E4] px-4 py-3 text-sm text-bad">
                  Careful: blocking {blockedCore.map((b) => b.bot).join(", ")} removes your site from {blockedCore.map((b) => b.bot.replace("bot", "")).join(", ")} search results entirely, not just from AI answers.
                </p>
              )}
              {blockedSearch.length > 0 && (
                <p className="rounded-2xl bg-[#FFF1DC] px-4 py-3 text-sm text-warn">
                  You’re blocking {blockedSearch.map((b) => b.bot).join(", ")}. Those bots fetch pages for AI answers, so blocking them can keep you out of {blockedSearch.length > 1 ? "those platforms’" : "that platform’s"} recommendations.
                </p>
              )}
              <Code code={code} file="robots.txt" />
              <p className="text-sm text-muted">
                robots.txt is a request, not a lock: firewalls and CDNs can still block bots you allow. After uploading, test it with the{" "}
                <a href="/ai-crawler-checker" className="font-semibold text-accent hover:underline">
                  AI crawler checker
                </a>
                .
              </p>
            </div>
          </div>
        </Results>
      )}
    </form>
  );
}
