"use client";

import { useMemo, useState } from "react";
import { Results, area } from "./kit";

// Builds sitemap.xml from pasted URLs. Runs in the browser.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function SitemapGenerator() {
  const [text, setText] = useState("https://example.com/\nhttps://example.com/services\nhttps://example.com/contact");
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const seen = new Set<string>();
    const good: string[] = [];
    const bad: string[] = [];
    let dupes = 0;
    for (const raw of lines) {
      let url = raw;
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
      try {
        const u = new URL(url);
        if (!u.hostname.includes(".")) throw new Error("no domain");
        const clean = u.href;
        if (seen.has(clean)) {
          dupes++;
          continue;
        }
        seen.add(clean);
        good.push(clean);
      } catch {
        bad.push(raw);
      }
    }
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...good.map((u) => `  <url>\n    <loc>${esc(u)}</loc>\n  </url>`),
      "</urlset>",
    ].join("\n");
    return { good, bad, dupes, xml };
  }, [text]);

  const copy = async () => {
    await navigator.clipboard.writeText(result.xml);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-5">
      <label className="block">
        <span className="block text-sm font-semibold">Your page URLs, one per line</span>
        <textarea className={area} rows={10} value={text} onChange={(e) => setText(e.target.value)} />
        <span className="mt-1 block text-xs text-muted">Full addresses work best. Duplicates are removed automatically.</span>
      </label>

      <div id="tool-results" />
      <Results title={`sitemap.xml with ${result.good.length} URL${result.good.length === 1 ? "" : "s"}`} sub="Upload this file to the root of your site, then submit it in Google Search Console.">
        {(result.bad.length > 0 || result.dupes > 0) && (
          <div className="mb-5 rounded-[20px] bg-[#FBE7E4] p-5 text-sm text-bad">
            {result.dupes > 0 && <p>Removed {result.dupes} duplicate URL{result.dupes === 1 ? "" : "s"}.</p>}
            {result.bad.length > 0 && (
              <>
                <p className="font-semibold">Skipped these lines because they don’t look like addresses:</p>
                <ul className="mt-1 list-disc pl-5">
                  {result.bad.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">sitemap.xml</p>
          <button type="button" onClick={copy} className="h-9 rounded-full bg-black px-4 text-xs font-semibold text-white hover:bg-accent">
            {copied ? "Copied" : "Copy XML"}
          </button>
        </div>
        <pre className="mt-3 max-h-[420px] overflow-auto rounded-[20px] bg-black p-5 text-[13px] leading-relaxed text-white">{result.xml}</pre>
      </Results>
    </form>
  );
}
