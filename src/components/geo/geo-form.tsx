"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { COUNTRY_CODES, ENGINE_OPTIONS, GOALS, LANGUAGES } from "@/lib/geo/config";
import type { EngineId } from "@/lib/scan/types";

const field = "mt-1.5 h-12 w-full rounded-2xl border border-black/10 bg-cream2 px-4 text-[15px] outline-none transition focus:border-accent focus:bg-white";
const select = `${field} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236C695F%22 stroke-width=%223%22><path d=%22M6 9l6 6 6-6%22/></svg>')] bg-[right_16px_center] bg-no-repeat`;
const split = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

type Suggestion = { text: string; category: string };

export function GeoForm({ live, maxPrompts }: { live: EngineId[]; maxPrompts: number }) {
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [prompts, setPrompts] = useState<string[]>([""]);
  const [engine, setEngine] = useState<string>(live.includes("chatgpt") ? "chatgpt" : (live[0] ?? ""));
  const [country, setCountry] = useState("United States");
  const [language, setLanguage] = useState("English");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [brand, setBrand] = useState("");
  const [aliases, setAliases] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [industry, setIndustry] = useState("");
  const [goal, setGoal] = useState("all");
  const [ideas, setIdeas] = useState<Suggestion[] | null>(null);
  const [ideasBusy, setIdeasBusy] = useState(false);
  const [ideasError, setIdeasError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // "Check this prompt" links from a report pass the prompt in the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      const q = new URLSearchParams(window.location.search).get("prompt");
      if (q) setPrompts([q.slice(0, 200)]);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const filled = prompts.map((p) => p.trim()).filter(Boolean);
  const setPrompt = (i: number, v: string) => setPrompts((ps) => ps.map((p, j) => (j === i ? v : p)));
  const addPrompt = (v = "") =>
    setPrompts((ps) => {
      if (v && ps.some((p) => p.trim().toLowerCase() === v.toLowerCase())) return ps;
      const empty = ps.findIndex((p) => !p.trim());
      if (v && empty >= 0) return ps.map((p, j) => (j === empty ? v : p));
      return ps.length < maxPrompts ? [...ps, v] : ps;
    });

  const suggest = async () => {
    setIdeasError("");
    if (!domain.trim()) return setIdeasError("Enter your website first.");
    setIdeasBusy(true);
    try {
      const res = await fetch("/api/geo/suggest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ domain, country, language }) });
      const data = (await res.json().catch(() => ({}))) as { suggestions?: Suggestion[]; brand?: string | null; error?: string };
      if (!res.ok || !data.suggestions) throw new Error(data.error ?? "We couldn’t suggest prompts just now.");
      setIdeas(data.suggestions);
      if (data.brand && !brand) setBrand(data.brand);
    } catch (e) {
      setIdeasError(e instanceof Error ? e.message : "We couldn’t suggest prompts just now.");
    } finally {
      setIdeasBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!filled.length) return setError("Add at least one prompt to check.");
    setBusy(true);
    try {
      const res = await fetch("/api/geo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain, prompts: filled, engines: [engine], country, language, email, consent, brand, aliases: split(aliases), competitors: split(competitors), industry, goal }),
      });
      const data = (await res.json().catch(() => ({}))) as { next?: string; error?: string };
      if (!res.ok || !data.next) throw new Error(data.error ?? "Something went wrong. Please try again.");
      router.push(data.next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  };

  if (!live.length)
    return <p className="mt-6 rounded-2xl bg-cream2 p-5 text-sm leading-relaxed text-muted">The AI engines aren’t connected yet, so the tracker can’t measure real answers. Meanwhile, see the <a href="/geo-rank-tracker/sample" className="font-semibold text-accent underline">sample report</a>.</p>;

  return (
    <form onSubmit={submit} className="mt-6 grid gap-5">
      <label className="text-sm font-semibold">
        Your website
        <input value={domain} onChange={(e) => setDomain(e.target.value)} required inputMode="url" autoComplete="url" placeholder="yourbusiness.com" className={field} />
      </label>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold">Prompts to check</span>
          <button type="button" onClick={suggest} disabled={ideasBusy} className="text-xs font-semibold text-accent hover:underline disabled:opacity-60">
            {ideasBusy ? "Reading your site…" : "Suggest prompts from my site"}
          </button>
        </div>
        <div className="mt-1.5 grid gap-2">
          {prompts.map((p, i) => (
            <div key={i} className="flex gap-2">
              <input value={p} onChange={(e) => setPrompt(i, e.target.value)} maxLength={200} placeholder={i ? "Another question" : "e.g. best CRM for small agencies"} aria-label={`Prompt ${i + 1}`} className={`${field} mt-0`} />
              {prompts.length > 1 && (
                <button type="button" onClick={() => setPrompts((ps) => ps.filter((_, j) => j !== i))} aria-label={`Remove prompt ${i + 1}`} className="grid size-12 shrink-0 place-items-center rounded-2xl bg-cream2 text-muted hover:text-bad">
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
        {prompts.length < maxPrompts ? (
          <button type="button" onClick={() => addPrompt()} className="mt-2 text-sm font-semibold text-accent hover:underline">
            + Add another prompt
          </button>
        ) : (
          <p className="mt-2 text-xs text-muted">Up to {maxPrompts} prompts per free check.</p>
        )}
        {ideasError && <p className="mt-2 text-xs text-bad">{ideasError}</p>}
        {ideas && (
          <div className="mt-3 rounded-2xl bg-cream2 p-3">
            <p className="text-xs text-muted">Ideas based on your website. They aren’t measured search demand. Tap to add.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ideas.map((s) => (
                <button key={s.text} type="button" onClick={() => addPrompt(s.text)} title={s.category} className="rounded-full bg-white px-3 py-1.5 text-left text-xs font-medium hover:text-accent">
                  {s.text}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <label className="text-sm font-semibold">
          AI engine
          <select value={engine} onChange={(e) => setEngine(e.target.value)} className={select}>
            {ENGINE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id} disabled={!(live as string[]).includes(o.id)}>
                {o.label}
                {o.id === "copilot" ? " (not available yet)" : !(live as string[]).includes(o.id) ? " (not connected)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Country
          <select value={country} onChange={(e) => setCountry(e.target.value)} className={select}>
            {Object.keys(COUNTRY_CODES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Language
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={select}>
            {LANGUAGES.map((l) => (
              <option key={l.code}>{l.name}</option>
            ))}
          </select>
        </label>
      </div>

      <details className="group rounded-2xl bg-cream2 px-4 py-3">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
          More options (optional)
          <span className="text-lg text-accent transition group-open:rotate-45">+</span>
        </summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            Brand name
            <input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={80} placeholder="As customers know you" className={`${field} bg-white`} />
          </label>
          <label className="text-sm font-semibold">
            Other names
            <input value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="Short name, old name" className={`${field} bg-white`} />
          </label>
          <label className="text-sm font-semibold">
            Competitor websites
            <input value={competitors} onChange={(e) => setCompetitors(e.target.value)} placeholder="rival.com, other.com" className={`${field} bg-white`} />
          </label>
          <label className="text-sm font-semibold">
            Industry
            <input value={industry} onChange={(e) => setIndustry(e.target.value)} maxLength={80} placeholder="e.g. Accounting software" className={`${field} bg-white`} />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Your goal
            <select value={goal} onChange={(e) => setGoal(e.target.value)} className={`${select} bg-white`}>
              {GOALS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>

      <label className="text-sm font-semibold">
        Email for your report
        <input value={email} onChange={(e) => setEmail(e.target.value)} required type="email" autoComplete="email" placeholder="you@yourbusiness.com" className={field} />
      </label>
      <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[#D4500F]" />
        Also send me tips to improve my AI visibility. Unsubscribe anytime.
      </label>
      <button disabled={busy} className="rounded-full bg-accent py-3.5 text-[15px] font-semibold text-white transition hover:bg-accent2 disabled:opacity-60">
        {busy ? "Starting…" : "Check my AI rankings"}
      </button>
      {error && <p className="text-sm text-bad">{error}</p>}
      <p className="text-xs leading-relaxed text-muted">
        Free, no card. Each prompt is asked several times, in a few wordings, through each AI provider’s API. We email you the report link; tips only if you tick the box. See our{" "}
        <a href="/privacy" className="underline">
          privacy policy
        </a>
        .
      </p>
    </form>
  );
}
