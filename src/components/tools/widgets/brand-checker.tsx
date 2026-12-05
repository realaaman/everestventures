"use client";

import { useState } from "react";
import { COUNTRY_CODES } from "@/lib/geo/config";
import { Err, Field, Results, Run, Tone, field, post } from "./kit";

type Cite = { url: string; title?: string; domain: string };
type Data = {
  name: string;
  awareness: { prompt: string; text: string; citations: Cite[]; known: boolean; citesSite: boolean } | null;
  recommend: { prompt: string; text: string; citations: Cite[]; named: boolean; position: number | null; competitors: string[]; citesSite: boolean } | null;
};

/** ChatGPT's markdown, as plain readable text. */
const plain = (s: string) =>
  s
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1")
    .replace(/\(\s*(https?:\/\/)?[\w.-]+\.[a-z]{2,}[^)]*\)/gi, "")
    .replace(/\*\*|__|^#+\s*/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export function Answer({ prompt, text, citations }: { prompt: string; text: string; citations: Cite[] }) {
  const [open, setOpen] = useState(false);
  const body = plain(text);
  return (
    <div className="mt-4 rounded-2xl bg-cream2 p-4">
      <p className="text-xs font-bold tracking-wide text-muted uppercase">We asked ChatGPT</p>
      <p className="mt-1 text-sm font-semibold">“{prompt}”</p>
      <p className={`mt-3 text-sm leading-relaxed whitespace-pre-wrap text-ink/80 ${open ? "" : "line-clamp-[10]"}`}>{body || "No answer."}</p>
      {body.length > 600 && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 text-sm font-semibold text-accent">
          {open ? "Show less" : "Read the full answer"}
        </button>
      )}
      {citations.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {citations.map((c, i) => (
            <a key={i} href={c.url} target="_blank" rel="noopener nofollow" className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink/70 hover:text-accent">
              {c.domain}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrandChecker() {
  const [f, setF] = useState({ name: "", category: "", city: "", country: "United States", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      setData(await post<Data>("/api/tools/brand", f));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const a = data?.awareness;
  const r = data?.recommend;
  const verdict = !data ? null : r?.named ? "recommends" : a?.known ? "knows" : "missing";

  return (
    <form onSubmit={run} className="mt-5 grid gap-4">
      <Field name="Business name">
        <input className={field} value={f.name} onChange={set("name")} placeholder="Northside Dental" required />
      </Field>
      <Field name="What you do" hint="As a customer would say it, e.g. “emergency dentist”, “wedding photographer”.">
        <input className={field} value={f.category} onChange={set("category")} placeholder="family dentist" required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field name="City" hint="Leave empty if you sell online.">
          <input className={field} value={f.city} onChange={set("city")} placeholder="Austin, TX" />
        </Field>
        <Field name="Country">
          <select className={field} value={f.country} onChange={set("country")}>
            {Object.keys(COUNTRY_CODES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field name="Website (optional)" hint="So we can tell if ChatGPT cites your site.">
        <input className={field} value={f.website} onChange={set("website")} placeholder="northsidedental.com" inputMode="url" />
      </Field>
      <Run busy={busy} busyText="Asking ChatGPT… (about 30 seconds)">
        Check if ChatGPT knows my business
      </Run>
      <Err>{error}</Err>

      {data && (
        <Results
          title={
            verdict === "recommends" ? (
              <>
                ChatGPT <span className="text-good">recommends</span> {data.name}
                {r?.position ? ` (#${r.position})` : ""}
              </>
            ) : verdict === "knows" ? (
              <>
                ChatGPT <span className="text-warn">knows</span> {data.name}, but didn’t recommend it
              </>
            ) : (
              <>
                ChatGPT <span className="text-bad">doesn’t seem to know</span> {data.name}
              </>
            )
          }
          sub="We asked ChatGPT two real questions with web search on, from your location. AI answers vary from chat to chat, so treat this as one snapshot; the GEO rank tracker asks many times for a reliable picture."
        >
          <div className="grid gap-5 lg:grid-cols-2">
            {a && (
              <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-[0_8px_30px_-20px_rgba(21,19,15,.3)]">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-xl font-bold">Does ChatGPT know you?</h3>
                  {a.known ? <Tone tone="good">Yes</Tone> : <Tone tone="bad">Not clearly</Tone>}
                  {a.citesSite && <Tone tone="good">Cites your site</Tone>}
                </div>
                <p className="mt-2 text-sm text-muted">{a.known ? "ChatGPT found and described your business when asked by name. Check the details below are right." : "When asked by name, ChatGPT couldn’t find or describe your business with confidence."}</p>
                <Answer prompt={a.prompt} text={a.text} citations={a.citations} />
              </div>
            )}
            {r && (
              <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-[0_8px_30px_-20px_rgba(21,19,15,.3)]">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-xl font-bold">Does ChatGPT recommend you?</h3>
                  {r.named ? <Tone tone="good">{r.position ? `Yes, #${r.position}` : "Mentioned"}</Tone> : <Tone tone="bad">No</Tone>}
                  {r.citesSite && <Tone tone="good">Cites your site</Tone>}
                </div>
                <p className="mt-2 text-sm text-muted">{r.named ? "When a customer asked for the best options without naming you, ChatGPT included you." : r.competitors.length ? `When a customer asked for the best options, ChatGPT named ${r.competitors.length} other ${r.competitors.length === 1 ? "business" : "businesses"} instead.` : "When a customer asked for the best options, you weren’t in the answer."}</p>
                {r.competitors.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.competitors.map((c) => (
                      <span key={c} className="rounded-full bg-black/[.06] px-2.5 py-1 text-xs font-semibold">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
                <Answer prompt={r.prompt} text={r.text} citations={r.citations} />
              </div>
            )}
          </div>
          <div className="mt-6 rounded-[20px] bg-cream2 p-5 text-[15px] leading-relaxed">
            <p className="font-semibold">What to do next</p>
            <ul className="mt-2 grid list-disc gap-1 pl-5 text-ink/80">
              {!a?.known && <li>Make your name, address, phone and services consistent on your website, Google Business Profile and the main directories, so ChatGPT can find one clear version of you.</li>}
              {!r?.named && <li>Create a page that answers “best {f.category}{f.city ? ` in ${f.city}` : ""}” questions directly: what you do, who for, prices, proof.</li>}
              <li>Look at the sites ChatGPT cited and get listed or mentioned on them.</li>
              <li>
                Check that AI crawlers can read your site with the{" "}
                <a href="/ai-crawler-checker" className="font-semibold text-accent hover:underline">
                  AI crawler checker
                </a>
                .
              </li>
            </ul>
          </div>
        </Results>
      )}
    </form>
  );
}
