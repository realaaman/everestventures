"use client";

import { useState } from "react";
import { Code, Err, Field, Results, Run, Tone, field, post } from "./kit";

type Row = { bot: string; owner: string; purpose: "search" | "user" | "training"; robots: boolean; status: number | null; firewall: boolean; tested: boolean };
type Data = { domain: string; robotsFound: boolean; robotsText: string; browserStatus: number | null; results: Row[] };

const PURPOSE = { search: "AI search", user: "Live user visits", training: "Model training" } as const;
const WHY = {
  search: "Fetches pages for AI search answers. Blocking it can keep you out of answers.",
  user: "Visits a page when someone asks the assistant about it.",
  training: "Collects pages to train future models. Blocking it is a business choice; it doesn't affect search answers directly.",
} as const;

function verdict(r: Row): { tone: "good" | "warn" | "bad"; text: string } {
  if (!r.robots) return r.purpose === "training" ? { tone: "warn", text: "Blocked in robots.txt" } : { tone: "bad", text: "Blocked in robots.txt" };
  if (r.firewall) return { tone: "bad", text: `Refused by server (${r.status})` };
  return { tone: "good", text: "Allowed" };
}

/** A robots.txt block that lets the AI search and user bots in, keeping the site's own choices on training bots. */
function suggestion(rows: Row[]) {
  const open = rows.filter((r) => r.purpose !== "training").map((r) => r.bot);
  return `# Let AI search and assistant bots read the site\n${open.map((b) => `User-agent: ${b}\nAllow: /`).join("\n\n")}\n`;
}

export function CrawlerChecker() {
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      setData(await post<Data>("/api/tools/crawlers", { domain }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const blockedSearch = data?.results.filter((r) => r.purpose !== "training" && (!r.robots || r.firewall)) ?? [];
  const firewall = data?.results.filter((r) => r.firewall) ?? [];

  return (
    <form onSubmit={run} className="mt-5">
      <Field name="Your website" hint="We read your robots.txt and request your homepage as each AI bot.">
        <input className={field} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="yourbusiness.com" inputMode="url" autoComplete="url" required />
      </Field>
      <Run busy={busy} busyText="Testing 15 AI bots…">
        Check AI crawler access
      </Run>
      <Err>{error}</Err>

      {data && (
        <Results
          title={
            blockedSearch.length ? (
              <>
                {blockedSearch.length} AI search {blockedSearch.length === 1 ? "bot is" : "bots are"} <span className="text-bad">blocked</span> on {data.domain}
              </>
            ) : (
              <>
                AI search bots <span className="text-good">can read</span> {data.domain}
              </>
            )
          }
          sub={
            <>
              {data.robotsFound ? "We found your robots.txt and checked every rule." : "No robots.txt found, so no bot is blocked by rules."} We also requested your homepage as each bot{data.browserStatus ? ` (a normal browser got ${data.browserStatus})` : ""}, because firewalls and CDNs often block AI bots even when robots.txt allows them.
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["AI search & assistants", data.results.filter((r) => r.purpose !== "training")],
              ["Training crawlers", data.results.filter((r) => r.purpose === "training")],
            ].map(([name, rows]) => {
              const list = rows as Row[];
              const ok = list.filter((r) => verdict(r).tone === "good").length;
              return (
                <div key={name as string} className="rounded-[20px] bg-cream2 p-5">
                  <p className="text-sm font-semibold text-muted">{name as string}</p>
                  <p className="mt-1 font-display text-4xl font-bold">
                    {ok}
                    <span className="text-xl text-muted">/{list.length} allowed</span>
                  </p>
                </div>
              );
            })}
            <div className="rounded-[20px] bg-cream2 p-5">
              <p className="text-sm font-semibold text-muted">Firewall / CDN blocks</p>
              <p className={`mt-1 font-display text-4xl font-bold ${firewall.length ? "text-bad" : ""}`}>{firewall.length}</p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto rounded-[20px] border border-black/5">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-cream2 text-xs font-bold tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Bot</th>
                  <th className="px-4 py-3">Used for</th>
                  <th className="px-4 py-3">robots.txt</th>
                  <th className="px-4 py-3">Server response</th>
                  <th className="px-4 py-3">Verdict</th>
                </tr>
              </thead>
              <tbody>
                {data.results.map((r) => {
                  const v = verdict(r);
                  return (
                    <tr key={r.bot} className="border-t border-black/5 align-top">
                      <td className="px-4 py-3">
                        <span className="font-semibold">{r.bot}</span>
                        <span className="block text-xs text-muted">{r.owner}</span>
                      </td>
                      <td className="max-w-[300px] px-4 py-3">
                        <span className="font-semibold">{PURPOSE[r.purpose]}</span>
                        <span className="block text-xs text-muted">{WHY[r.purpose]}</span>
                      </td>
                      <td className="px-4 py-3">{r.robots ? <Tone tone="good">Allowed</Tone> : <Tone tone="bad">Disallowed</Tone>}</td>
                      <td className="px-4 py-3 tabular-nums">{r.tested ? (r.status ?? "No answer") : <span className="text-xs text-muted">Token only, no visits</span>}</td>
                      <td className="px-4 py-3">
                        <Tone tone={v.tone}>{v.text}</Tone>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {(blockedSearch.length > 0 || firewall.length > 0) && (
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="font-display text-xl font-bold">How to fix it</h3>
                <ol className="mt-3 grid list-decimal gap-2 pl-5 text-[15px] leading-relaxed text-ink/85">
                  {blockedSearch.some((r) => !r.robots) && <li>Add the rules on the right to your robots.txt, above any rule that blocks all bots. Keep or remove training bots as you prefer.</li>}
                  {firewall.length > 0 && <li>Your server or CDN refuses {firewall.map((r) => r.bot).join(", ")}. In Cloudflare, check Security → Bots (“Block AI bots” and “AI Labyrinth”); on other hosts, check the firewall or bot-protection settings.</li>}
                  <li>Run this check again to confirm. Changes to robots.txt are read by most bots within a day.</li>
                </ol>
              </div>
              <Code code={suggestion(data.results)} file="robots.txt" />
            </div>
          )}

          {data.robotsFound && (
            <details className="mt-6 rounded-[20px] bg-cream2 p-5">
              <summary className="cursor-pointer font-semibold">Your current robots.txt</summary>
              <pre className="mt-3 max-h-[360px] overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink/80">{data.robotsText || "(empty)"}</pre>
            </details>
          )}
        </Results>
      )}
    </form>
  );
}
