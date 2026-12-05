"use client";

import { useState } from "react";
import { COUNTRY_CODES } from "@/lib/geo/config";
import { CopyButton, Err, Field, Results, Run, Tone, field, post, save } from "./kit";

// Which websites do ChatGPT and Google's AI Overviews cite for "best X in city"?

type Source = { domain: string; count: number; engines: string[]; urls: string[]; kind: string; yours: boolean };
type Data = { category: string; city: string; answers: number; asked: number; engines: string[]; prompts: string[]; sources: Source[]; yoursCited: boolean };

export function SourcesFinder() {
  const [f, setF] = useState({ category: "", city: "", country: "United States", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
          setData(await post<Data>("/api/tools/sources", f));
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="mt-5 grid gap-4"
    >
      <Field name="What you do" hint="As a customer would say it.">
        <input className={field} value={f.category} onChange={set("category")} placeholder="family dentist" required maxLength={80} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field name="City" hint="Empty if you sell online.">
          <input className={field} value={f.city} onChange={set("city")} placeholder="Austin, TX" maxLength={80} />
        </Field>
        <Field name="Country">
          <select className={field} value={f.country} onChange={set("country")}>
            {Object.keys(COUNTRY_CODES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field name="Your website (optional)" hint="To see if AI cites you.">
        <input className={field} value={f.website} onChange={set("website")} placeholder="northsidedental.com" inputMode="url" maxLength={200} />
      </Field>
      <Run busy={busy} busyText="Asking the AI platforms… (about 40 seconds)">
        Find the sources AI cites
      </Run>
      <Err>{error}</Err>
      {data && <SourcesResults d={data} />}
    </form>
  );
}

function SourcesResults({ d }: { d: Data }) {
  const kinds = [...new Set(d.sources.map((s) => s.kind))];
  const csv = ["domain,times_cited,platforms,type", ...d.sources.map((s) => `${s.domain},${s.count},"${s.engines.join(" + ")}",${s.kind}`)].join("\n");
  const max = Math.max(1, ...d.sources.map((s) => s.count));
  return (
    <Results
      title={d.sources.length ? `The ${Math.min(d.sources.length, 30)} sites AI cites for ${d.category}${d.city ? ` in ${d.city}` : ""}` : "AI didn’t cite any sources this time"}
      sub={`From ${d.answers} answer${d.answers === 1 ? "" : "s"} by ${d.engines.join(" and ")} to ${d.prompts.length} questions, such as “${d.prompts[0]}”. Being listed, reviewed or mentioned on these sites gives AI more reasons to name you.`}
      actions={
        d.sources.length > 0 && (
          <>
            <CopyButton text={d.sources.map((s) => s.domain).join("\n")}>Copy list</CopyButton>
            <button type="button" onClick={() => save("ai-cited-sources.csv", csv, "text/csv;charset=utf-8")} className="inline-flex h-10 items-center rounded-full bg-accent px-4 text-sm font-semibold text-white hover:bg-accent2">
              Download CSV
            </button>
          </>
        )
      }
    >
      {d.sources.length > 0 && (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            {kinds.map((k) => (
              <Tone key={k} tone="neutral">
                {k}: {d.sources.filter((s) => s.kind === k).length}
              </Tone>
            ))}
            {d.yoursCited ? <Tone tone="good">Your site is cited</Tone> : <Tone tone="warn">Your site isn’t cited</Tone>}
          </div>
          <div className="overflow-x-auto rounded-[20px] border border-black/10">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="bg-cream2 text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Website</th>
                  <th className="px-4 py-3">Cited in</th>
                  <th className="px-4 py-3">Platforms</th>
                  <th className="px-4 py-3">Type</th>
                </tr>
              </thead>
              <tbody>
                {d.sources.map((s) => (
                  <tr key={s.domain} className={`border-t border-black/5 ${s.yours ? "bg-[#E6F4EC]" : ""}`}>
                    <td className="px-4 py-3">
                      <a href={s.urls[0] ?? `https://${s.domain}`} target="_blank" rel="noopener nofollow" className="font-semibold hover:text-accent">
                        {s.domain}
                      </a>
                      {s.yours && <span className="ml-2 text-xs font-bold text-good">You</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2 rounded-full bg-accent" style={{ width: `${(s.count / max) * 80}px` }} />
                        <span className="text-sm">
                          {s.count} of {d.answers}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted">{s.engines.join(", ")}</td>
                    <td className="px-4 py-3 text-sm text-muted">{s.kind}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <div className="mt-6 rounded-[24px] bg-cream2 p-6">
        <p className="font-display text-xl font-bold">What to do with this list</p>
        <ol className="mt-3 grid list-decimal gap-2 pl-5 text-[15px]">
          <li>Claim and complete your profile on every directory and review site in the list.</li>
          <li>Ask customers for reviews on the ones that matter most in your industry.</li>
          <li>For news, blogs and “best of” lists, see who wrote them and whether you can be considered next time.</li>
          <li>Make sure your name, address and phone match everywhere.</li>
        </ol>
      </div>
      <p className="mt-4 text-sm text-muted">AI answers and sources vary between runs; this is one snapshot. Site types are assigned automatically and may not be perfect.</p>
    </Results>
  );
}
