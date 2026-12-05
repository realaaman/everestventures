"use client";

import { useState } from "react";
import { COUNTRY_CODES } from "@/lib/geo/config";
import { Answer } from "./brand-checker";
import { Err, Field, Results, Run, Tone, area, field, post } from "./kit";

// What ChatGPT says about a business: is it accurate (hallucination check) and
// how does it sound (sentiment). One engine; each page leads with its own view.

type Cite = { url: string; title?: string; domain: string };
type Claim = { claim: string; status: "matches" | "conflicts" | "unverified"; evidence: string };
type Data = {
  name: string;
  prompt: string;
  answer: string;
  citations: Cite[];
  readSite: boolean;
  known: boolean;
  sentiment: "positive" | "mixed" | "neutral" | "negative" | "unknown";
  summary: string;
  descriptors: string[];
  claims: Claim[];
  counts: { matches: number; conflicts: number; unverified: number };
  fixes: string[];
};

const SENT = {
  positive: ["good", "Positive"],
  mixed: ["warn", "Mixed"],
  neutral: ["neutral", "Neutral"],
  negative: ["bad", "Negative"],
  unknown: ["neutral", "Not known"],
} as const;
const STATUS = { matches: ["good", "Matches your site"], conflicts: ["bad", "Conflicts"], unverified: ["neutral", "Can’t verify"] } as const;

export function AiAccuracy({ mode = "accuracy" }: { mode?: "accuracy" | "sentiment" }) {
  const [f, setF] = useState({ name: "", category: "", city: "", country: "United States", website: "", facts: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
          setData(await post<Data>("/api/tools/ai-accuracy", f));
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="mt-5 grid gap-4"
    >
      <Field name="Business name">
        <input className={field} value={f.name} onChange={set("name")} placeholder="Northside Dental" required maxLength={120} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field name="What you do">
          <input className={field} value={f.category} onChange={set("category")} placeholder="family dentist" maxLength={80} />
        </Field>
        <Field name="City" hint="Empty if you sell online.">
          <input className={field} value={f.city} onChange={set("city")} placeholder="Austin, TX" maxLength={80} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field name="Website" hint="We check ChatGPT’s answer against it.">
          <input className={field} value={f.website} onChange={set("website")} placeholder="northsidedental.com" inputMode="url" maxLength={200} />
        </Field>
        <Field name="Country">
          <select className={field} value={f.country} onChange={set("country")}>
            {Object.keys(COUNTRY_CODES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field name="Key facts (optional)" hint="Hours, services, prices, years in business: anything AI should get right.">
        <textarea className={area} rows={3} value={f.facts} onChange={set("facts")} placeholder="Open Mon–Sat 8–6. Same-day emergency appointments. Founded 2009." maxLength={1500} />
      </Field>
      <Run busy={busy} busyText="Asking ChatGPT and checking… (about 40 seconds)">
        {mode === "sentiment" ? "See how ChatGPT describes me" : "Check what ChatGPT gets wrong"}
      </Run>
      <Err>{error}</Err>
      {data && <AccuracyResults d={data} mode={mode} />}
    </form>
  );
}

function AccuracyResults({ d, mode }: { d: Data; mode: "accuracy" | "sentiment" }) {
  const [tone, label] = SENT[d.sentiment];
  const title = !d.known
    ? `ChatGPT doesn’t seem to know ${d.name} yet`
    : mode === "sentiment"
      ? `ChatGPT’s tone about ${d.name}: ${label.toLowerCase()}`
      : d.counts.conflicts
        ? `ChatGPT gets ${d.counts.conflicts} thing${d.counts.conflicts === 1 ? "" : "s"} wrong about ${d.name}`
        : `No clear errors in what ChatGPT says about ${d.name}`;

  const sentimentBlock = (
    <div className="rounded-[24px] bg-cream2 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-display text-xl font-bold">How ChatGPT describes you</p>
        <Tone tone={tone}>{label}</Tone>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed">{d.summary}</p>
      {d.descriptors.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {d.descriptors.map((w) => (
            <span key={w} className="rounded-full bg-white px-3 py-1 text-sm font-semibold">
              “{w}”
            </span>
          ))}
        </div>
      )}
    </div>
  );

  const claimsBlock = d.claims.length > 0 && (
    <div className="overflow-hidden rounded-[24px] border border-black/10 bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-black/5 px-5 py-4">
        <p className="mr-auto font-display text-xl font-bold">Fact check</p>
        <Tone tone="good">{d.counts.matches} match</Tone>
        <Tone tone="bad">{d.counts.conflicts} conflict</Tone>
        <Tone tone="neutral">{d.counts.unverified} can’t verify</Tone>
      </div>
      <ul>
        {[...d.claims].sort((a, b) => order(a.status) - order(b.status)).map((c, i) => (
          <li key={i} className="grid gap-1 border-t border-black/5 px-5 py-3 first:border-t-0 sm:grid-cols-[1fr_150px]">
            <span>
              <span className="block font-semibold">{c.claim}</span>
              {c.evidence && <span className="block text-sm text-muted">{c.evidence}</span>}
            </span>
            <span className="sm:text-right">
              <Tone tone={STATUS[c.status][0]}>{STATUS[c.status][1]}</Tone>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <Results
      title={title}
      sub={
        d.readSite
          ? "We asked ChatGPT (with web search) about your business, then checked each claim against your website and the facts you gave."
          : "We asked ChatGPT (with web search) about your business, then checked each claim against the facts you gave. We couldn’t read your website."
      }
    >
      {!d.known ? (
        <div className="rounded-[24px] bg-cream2 p-6 text-[15px] leading-relaxed">
          ChatGPT didn’t give a clear description of your business, so there’s nothing to fact-check. That usually means AI can’t find enough consistent information about you. Start with the{" "}
          <a href="/ai-readiness-checker" className="font-semibold text-accent hover:underline">
            AI readiness checker
          </a>{" "}
          and make sure your Google listing is complete.
        </div>
      ) : mode === "sentiment" ? (
        <div className="grid gap-6">
          {sentimentBlock}
          {claimsBlock}
        </div>
      ) : (
        <div className="grid gap-6">
          {claimsBlock}
          {sentimentBlock}
        </div>
      )}
      {d.fixes.length > 0 && (
        <div className="mt-6 rounded-[24px] border border-black/10 bg-white p-6">
          <p className="font-display text-xl font-bold">What to do</p>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-[15px]">
            {d.fixes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </div>
      )}
      <Answer prompt={d.prompt} text={d.answer} citations={d.citations} />
      <p className="mt-4 text-sm text-muted">AI answers change from one run to the next, so this is one snapshot. “Can’t verify” means your site and facts don’t say either way, not that ChatGPT is wrong.</p>
    </Results>
  );
}

const order = (s: Claim["status"]) => ({ conflicts: 0, unverified: 1, matches: 2 })[s];
