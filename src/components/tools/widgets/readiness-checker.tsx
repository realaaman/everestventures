"use client";

import { useState } from "react";
import { Err, Field, Results, Run, Tone, field, post } from "./kit";

type Check = { id: string; ok: boolean; weight: number; title: string; detail: string; pages: string[] };
type Data = { origin: string; name: string | null; score: number; pagesRead: number; checks: Check[] };

const GROUP: Record<string, string> = {
  https: "Access", "ai-crawlers": "Access", "js-only": "Access", sitemap: "Access", "llms-txt": "Access", speed: "Access", viewport: "Access",
  titles: "Content", descriptions: "Content", h1: "Content", thin: "Content", "alt-text": "Content", faq: "Content", "service-pages": "Content", about: "Content",
  "schema-local": "Trust signals", "schema-complete": "Trust signals", "phone-visible": "Trust signals", nap: "Trust signals", "reviews-on-site": "Trust signals", og: "Trust signals",
};
const TOOL: Record<string, [string, string]> = {
  "ai-crawlers": ["/ai-crawler-checker", "Test each AI bot"],
  "llms-txt": ["/llms-txt-generator", "Generate llms.txt"],
  "schema-local": ["/schema-markup-generator", "Build schema markup"],
  "schema-complete": ["/schema-markup-generator", "Complete your schema"],
};
const grade = (s: number) => (s >= 85 ? ["Excellent", "good"] : s >= 70 ? ["Good", "good"] : s >= 50 ? ["Needs work", "warn"] : ["Poor", "bad"]) as [string, "good" | "warn" | "bad"];

function Ring({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = value >= 70 ? "#2E9E6B" : value >= 50 ? "#B26A00" : "#C0392B";
  return (
    <svg viewBox="0 0 120 120" className="size-36">
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(0,0,0,.07)" strokeWidth="10" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      <text x="60" y="58" textAnchor="middle" className="fill-ink font-display text-[30px] font-bold">
        {value}
      </text>
      <text x="60" y="78" textAnchor="middle" className="fill-muted text-[10px]">
        out of 100
      </text>
    </svg>
  );
}

export function ReadinessChecker() {
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      setData(await post<Data>("/api/tools/readiness", { domain }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const failed = data?.checks.filter((c) => !c.ok).sort((a, b) => b.weight - a.weight) ?? [];
  const groups = ["Access", "Content", "Trust signals"];

  return (
    <form onSubmit={run} className="mt-5">
      <Field name="Your website" hint="We read up to 12 pages and run 20+ checks.">
        <input className={field} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="yourbusiness.com" inputMode="url" autoComplete="url" required />
      </Field>
      <Run busy={busy} busyText="Reading your pages…">
        Check my AI readiness
      </Run>
      <Err>{error}</Err>

      {data && (
        <Results
          title={
            <>
              {data.name ?? new URL(data.origin).hostname} scores {data.score}: <span className={data.score >= 70 ? "text-good" : data.score >= 50 ? "text-warn" : "text-bad"}>{grade(data.score)[0].toLowerCase()}</span>
            </>
          }
          sub={`We read ${data.pagesRead} pages of ${data.origin} and ran ${data.checks.length} checks. ${failed.length ? `${failed.length} to fix, most important first.` : "Everything we check passed."}`}
        >
          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <div className="grid content-start gap-4">
              <div className="flex flex-col items-center rounded-[24px] bg-cream2 p-6 text-center">
                <Ring value={data.score} />
                <p className="mt-2 font-display text-lg font-bold">AI readiness score</p>
                <Tone tone={grade(data.score)[1]}>{grade(data.score)[0]}</Tone>
              </div>
              {groups.map((g) => {
                const list = data.checks.filter((c) => (GROUP[c.id] ?? "Content") === g);
                if (!list.length) return null;
                const ok = list.filter((c) => c.ok).length;
                return (
                  <div key={g} className="rounded-[20px] bg-cream2 p-4">
                    <div className="flex justify-between text-sm font-semibold">
                      <span>{g}</span>
                      <span className="tabular-nums">
                        {ok}/{list.length}
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-black/[.07]">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${(ok / list.length) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid content-start gap-3">
              {failed.map((c) => (
                <div key={c.id} className="rounded-[20px] border border-black/5 bg-white p-5 shadow-[0_8px_30px_-20px_rgba(21,19,15,.3)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="grid size-6 place-items-center rounded-full bg-[#FBE7E4] text-xs font-bold text-bad">!</span>
                    <p className="font-semibold">{c.title}</p>
                    <Tone tone={c.weight >= 7 ? "bad" : c.weight >= 4 ? "warn" : "neutral"}>{c.weight >= 7 ? "High impact" : c.weight >= 4 ? "Medium impact" : "Low impact"}</Tone>
                    <span className="text-xs text-muted">{GROUP[c.id] ?? "Content"}</span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{c.detail}</p>
                  {c.pages.length > 0 && <p className="mt-2 truncate text-xs text-muted">Pages: {c.pages.join(", ")}</p>}
                  {TOOL[c.id] && (
                    <a href={TOOL[c.id][0]} className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">
                      {TOOL[c.id][1]} →
                    </a>
                  )}
                </div>
              ))}
              <details className="rounded-[20px] bg-cream2 p-5" open={!failed.length}>
                <summary className="cursor-pointer font-semibold">Passed checks ({data.checks.length - failed.length})</summary>
                <ul className="mt-3 grid gap-2">
                  {data.checks
                    .filter((c) => c.ok)
                    .map((c) => (
                      <li key={c.id} className="flex gap-2 text-sm">
                        <span className="text-good">✓</span>
                        <span>
                          <span className="font-semibold">{c.title}.</span> <span className="text-muted">{c.detail}</span>
                        </span>
                      </li>
                    ))}
                </ul>
              </details>
            </div>
          </div>
        </Results>
      )}
    </form>
  );
}
