"use client";

import { useState } from "react";
import { COUNTRY_CODES, LANGUAGES } from "@/lib/geo/config";
import { Err, Field, Results, Run, Tone, field, post } from "./kit";

type Source = { url: string; title?: string; domain: string; yours: boolean };
type Data = { keyword: string; country: string; language: string; shown: boolean; text: string; sources: Source[]; domains: string[]; cited: boolean; position: number | null; checkedAt: string };

export function AioChecker() {
  const [f, setF] = useState({ keyword: "", domain: "", country: "United States", language: "English" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      setData(await post<Data>("/api/tools/ai-overview", f));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={run} className="mt-5 grid gap-4">
      <Field name="Google search" hint="What a customer types, e.g. “emergency plumber austin”.">
        <input className={field} value={f.keyword} onChange={set("keyword")} placeholder="best family dentist in austin" required />
      </Field>
      <Field name="Your website (optional)" hint="We’ll tell you if the AI Overview links it.">
        <input className={field} value={f.domain} onChange={set("domain")} placeholder="yourbusiness.com" inputMode="url" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field name="Country">
          <select className={field} value={f.country} onChange={set("country")}>
            {Object.keys(COUNTRY_CODES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field name="Language">
          <select className={field} value={f.language} onChange={set("language")}>
            {LANGUAGES.map((l) => (
              <option key={l.code}>{l.name}</option>
            ))}
          </select>
        </Field>
      </div>
      <Run busy={busy} busyText="Searching Google…">
        Check the AI Overview
      </Run>
      <Err>{error}</Err>

      {data && (
        <Results
          title={
            !data.shown ? (
              <>
                No AI Overview for “{data.keyword}”
              </>
            ) : data.cited ? (
              <>
                Google’s AI Overview <span className="text-good">links your site</span>
              </>
            ) : (
              <>
                Google shows an AI Overview for “{data.keyword}”{f.domain ? <span className="text-bad">, without your site</span> : ""}
              </>
            )
          }
          sub={`Live Google search on mobile, ${data.country}, ${data.language}, checked ${new Date(data.checkedAt).toLocaleString()}. AI Overviews change often and vary by location and user, so this is one snapshot.`}
        >
          {!data.shown ? (
            <div className="rounded-[24px] bg-cream2 p-6 text-[15px] leading-relaxed">
              <p>Google didn’t show an AI Overview for this search right now. That’s common for short, navigational or highly commercial searches. Try a longer question your customers ask, such as “how much does … cost in …” or “what’s the best … for …”.</p>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-[0_8px_30px_-20px_rgba(21,19,15,.3)]">
                <p className="text-xs font-bold tracking-wide text-muted uppercase">AI Overview</p>
                <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap text-ink/85">{data.text}</p>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold">Linked sources ({data.domains.length})</h3>
                  {f.domain && (data.cited ? <Tone tone="good">You’re #{data.position}</Tone> : <Tone tone="bad">Not linked</Tone>)}
                </div>
                <ol className="mt-3 grid gap-2">
                  {data.sources.map((s, i) => (
                    <li key={i} className={`rounded-2xl p-3 text-sm ${s.yours ? "bg-[#E6F4EC]" : "bg-cream2"}`}>
                      <a href={s.url} target="_blank" rel="noopener nofollow" className="font-semibold hover:text-accent">
                        {s.title || s.domain}
                      </a>
                      <span className="block truncate text-xs text-muted">{s.domain}</span>
                    </li>
                  ))}
                  {!data.sources.length && <li className="text-sm text-muted">This AI Overview didn’t link any sources.</li>}
                </ol>
              </div>
            </div>
          )}
          {data.shown && !data.cited && (
            <div className="mt-6 rounded-[20px] bg-cream2 p-5 text-[15px] leading-relaxed">
              <p className="font-semibold">How to get linked in this AI Overview</p>
              <ul className="mt-2 grid list-disc gap-1 pl-5 text-ink/80">
                <li>Open the linked pages and note what they answer that your site doesn’t.</li>
                <li>Publish or improve a page that answers this exact search in its first paragraph, with specific facts.</li>
                <li>Make sure the page is indexed in Google and readable without JavaScript.</li>
                <li>
                  Track this and more searches over time with the{" "}
                  <a href="/google-ai-overviews-tracker" className="font-semibold text-accent hover:underline">
                    Google AI Overviews tracker
                  </a>
                  .
                </li>
              </ul>
            </div>
          )}
        </Results>
      )}
    </form>
  );
}
