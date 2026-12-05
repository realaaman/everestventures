"use client";

import { useMemo, useState } from "react";
import { Code, Err, Field, Results, Run, area, field, post } from "./kit";

type Page = { url: string; title: string; summary: string; group: string; words: number };
type Data = { origin: string; name: string; description: string; facts: { category: string | null; phone: string | null; address: string | null; services: string[] }; pages: Page[]; existing: string | null };

const ORDER = ["Services", "About", "Locations", "Help", "Contact", "Pages", "Articles"];

function build(name: string, description: string, details: string, pages: Page[], on: Set<string>, origin: string) {
  const out = [`# ${name.trim() || "Your business"}`, ""];
  if (description.trim()) out.push(`> ${description.trim().replace(/\n+/g, " ")}`, "");
  if (details.trim()) out.push(details.trim(), "");
  const chosen = pages.filter((p) => on.has(p.url));
  const groups = ORDER.filter((g) => chosen.some((p) => p.group === g));
  const line = (p: Page) => `- [${p.title}](${p.url})${p.summary ? `: ${p.summary}` : ""}`;
  out.push("## Main pages", "", `- [Home](${origin}/)${description.trim() ? `: ${description.trim().slice(0, 160)}` : ""}`, ...chosen.filter((p) => p.group === "Pages").map(line), "");
  for (const g of groups.filter((g) => g !== "Pages" && g !== "Articles")) out.push(`## ${g}`, "", ...chosen.filter((p) => p.group === g).map(line), "");
  if (groups.includes("Articles")) out.push("## Optional", "", ...chosen.filter((p) => p.group === "Articles").map(line), "");
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

export function LlmsGenerator() {
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [details, setDetails] = useState("");
  const [on, setOn] = useState<Set<string>>(new Set());

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await post<Data>("/api/tools/llms-txt", { domain });
      setData(d);
      setName(d.name);
      setDescription(d.description);
      setDetails(
        [d.facts.category && `${d.name} is a ${d.facts.category.toLowerCase()}.`, d.facts.address && `Address: ${d.facts.address}.`, d.facts.phone && `Phone: ${d.facts.phone}.`, d.facts.services.length ? `Services include ${d.facts.services.join(", ")}.` : ""]
          .filter(Boolean)
          .join("\n"),
      );
      // Pre-select pages with substance; skip near-empty ones.
      setOn(new Set(d.pages.filter((p) => p.words >= 60).slice(0, 25).map((p) => p.url)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const text = useMemo(() => (data ? build(name, description, details, data.pages, on, data.origin) : ""), [data, name, description, details, on]);
  const toggle = (u: string) => setOn((s) => (s.has(u) ? (s.delete(u), new Set(s)) : new Set(s.add(u))));

  return (
    <form onSubmit={run} className="mt-5">
      <Field name="Your website" hint="We read up to 30 pages and build your llms.txt from them.">
        <input className={field} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="yourbusiness.com" inputMode="url" autoComplete="url" required />
      </Field>
      <Run busy={busy} busyText="Reading your pages…">
        Generate my llms.txt
      </Run>
      <Err>{error}</Err>

      {data && (
        <Results
          title={
            <>
              Your llms.txt for <span className="text-accent">{new URL(data.origin).hostname}</span>
            </>
          }
          sub={
            data.existing
              ? "You already have an llms.txt. Compare it with the new version below and keep whichever describes you better."
              : `We read ${data.pages.length + 1} pages. Edit anything below; the file updates as you type. Then upload it to ${data.origin}/llms.txt.`
          }
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="grid content-start gap-4">
              <Field name="Business name">
                <input className={field} value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field name="One-sentence summary" hint="Who you are, what you do, where. This is the line AI reads first.">
                <textarea className={area} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
              </Field>
              <Field name="Key facts" hint="Address, phone, hours, service areas, what makes you different.">
                <textarea className={area} rows={4} value={details} onChange={(e) => setDetails(e.target.value)} />
              </Field>
              <div>
                <p className="text-sm font-semibold">
                  Pages to include <span className="font-normal text-muted">({on.size} of {data.pages.length})</span>
                </p>
                <div className="mt-2 max-h-[360px] overflow-y-auto rounded-2xl border border-black/5">
                  {data.pages.length === 0 && <p className="p-4 text-sm text-muted">We only found your homepage.</p>}
                  {ORDER.filter((g) => data.pages.some((p) => p.group === g)).map((g) => (
                    <div key={g}>
                      <p className="sticky top-0 bg-cream2 px-4 py-1.5 text-xs font-bold tracking-wide text-muted uppercase">{g}</p>
                      {data.pages
                        .filter((p) => p.group === g)
                        .map((p) => (
                          <label key={p.url} className="flex cursor-pointer gap-3 border-t border-black/5 px-4 py-2.5 hover:bg-cream2/50">
                            <input type="checkbox" className="mt-1 accent-[#F2641E]" checked={on.has(p.url)} onChange={() => toggle(p.url)} />
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold">{p.title}</span>
                              <span className="block truncate text-xs text-muted">{new URL(p.url).pathname}</span>
                            </span>
                          </label>
                        ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid content-start gap-4">
              <Code code={text} file="llms.txt" />
              {data.existing && (
                <details className="rounded-[20px] bg-cream2 p-5">
                  <summary className="cursor-pointer font-semibold">Your current llms.txt</summary>
                  <pre className="mt-3 max-h-[360px] overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink/80">{data.existing}</pre>
                </details>
              )}
              <div className="rounded-[20px] bg-cream2 p-5 text-[15px] leading-relaxed">
                <p className="font-semibold">How to publish it</p>
                <ol className="mt-2 grid list-decimal gap-1 pl-5 text-ink/80">
                  <li>Download the file and keep the name llms.txt.</li>
                  <li>Upload it to the root of your site, so it opens at {data.origin}/llms.txt.</li>
                  <li>WordPress: upload with your host’s file manager or an SFTP app. Hosted builders such as Shopify, Wix and Squarespace don’t always allow files at the root; check your platform’s help pages.</li>
                </ol>
              </div>
            </div>
          </div>
        </Results>
      )}
    </form>
  );
}
