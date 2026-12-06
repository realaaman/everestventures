"use client";

import { useMemo, useState } from "react";
import { Results, area, field } from "./kit";

// On-page check of pasted text against one keyword. No AI calls; runs in the browser.

const words = (t: string) => (t.toLowerCase().match(/[a-z0-9’']+/g) ?? []);

function syllables(w: string) {
  const s = w.toLowerCase().replace(/[^a-z]/g, "");
  if (!s) return 0;
  if (s.length <= 3) return 1;
  const m = s.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}

export function ContentScore() {
  const [title, setTitle] = useState("Roof Repair in Austin | Example Roofing");
  const [keyword, setKeyword] = useState("roof repair austin");
  const [text, setText] = useState("");

  const out = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const body = text.trim();
    const all = words(body);
    const n = all.length;
    const kwWords = kw ? kw.split(/\s+/) : [];
    const count = (hay: string) => {
      if (!kwWords.length) return 0;
      const h = words(hay).join(" ");
      const phrase = kwWords.join(" ");
      return h ? h.split(phrase).length - 1 : 0;
    };
    const opening = all.slice(0, 100).join(" ");
    const occurrences = count(body);
    const density = n ? (occurrences * kwWords.length / n) * 100 : 0;
    const sentences = body.split(/[.!?]+\s/).filter((s) => s.trim()).length || 1;
    const syl = all.reduce((a, w) => a + syllables(w), 0);
    const flesch = n ? 206.835 - 1.015 * (n / sentences) - 84.6 * (syl / n) : 0;
    const paragraphs = body.split(/\n\s*\n/).filter((p) => p.trim()).length;
    const titleLen = title.trim().length;

    const checks: { label: string; pass: boolean; detail: string }[] = [
      { label: "Title length", pass: titleLen >= 30 && titleLen <= 60, detail: `${titleLen} characters (aim for 30–60)` },
      { label: "Keyword in title", pass: !!kw && count(title) > 0, detail: kw ? (count(title) > 0 ? "Found" : "Missing") : "Enter a keyword" },
      { label: "Keyword in opening", pass: !!kw && count(opening) > 0, detail: "Found in the first 100 words" },
      { label: "Keyword density", pass: density >= 0.5 && density <= 2.5, detail: `${density.toFixed(1)}% (aim for 0.5–2.5%)` },
      { label: "Length", pass: n >= 300, detail: `${n} words (aim for 300+)` },
      { label: "Paragraphs", pass: paragraphs >= 3, detail: `${paragraphs} paragraph${paragraphs === 1 ? "" : "s"} (aim for 3+)` },
      { label: "Readability", pass: flesch >= 50, detail: `Flesch reading ease ${flesch.toFixed(0)} (aim for 50+)` },
    ];
    const passed = checks.filter((c) => c.pass).length;
    return { n, checks, score: Math.round((passed / checks.length) * 100), ready: n > 0 };
  }, [title, keyword, text]);

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="block text-sm font-semibold">Page title</span>
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block">
          <span className="block text-sm font-semibold">Target keyword</span>
          <input className={field} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="e.g. roof repair austin" />
        </label>
      </div>
      <label className="block">
        <span className="block text-sm font-semibold">Page text</span>
        <textarea className={area} rows={12} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the page copy here. Separate paragraphs with a blank line." />
      </label>

      <div id="tool-results" />
      {out.ready && (
        <Results title={`Content score: ${out.score} out of 100`} sub="Each check passes or fails. Fix the failing ones, then run it again.">
          <ul className="grid gap-3">
            {out.checks.map((c) => (
              <li key={c.label} className="flex items-start justify-between gap-4 rounded-[20px] bg-cream2 p-5">
                <div>
                  <p className="font-semibold">{c.label}</p>
                  <p className="mt-1 text-sm text-muted">{c.detail}</p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${c.pass ? "bg-[#E4F4EA] text-good" : "bg-[#FBE7E4] text-bad"}`}>{c.pass ? "Pass" : "Fix"}</span>
              </li>
            ))}
          </ul>
        </Results>
      )}
    </form>
  );
}
