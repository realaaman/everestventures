"use client";

import { useState } from "react";
import { Code, CopyButton, Err, Field, Results, Run, SmallButton, Tone, area, field, post, save } from "./kit";

// One widget for every free AI writer: the form comes from the config below,
// and each writer's result has its own view.

type F = { name: string; label: string; placeholder?: string; hint?: string; long?: boolean; required?: boolean; options?: string[]; half?: boolean };
type Cfg = { fields: F[]; run: string; busy: string; title: string; sub: string };

const BIZ: F = { name: "business", label: "Business name", placeholder: "Northside Dental", required: true };
const CITY: F = { name: "city", label: "City or area", placeholder: "Austin, TX", hint: "Empty if you sell online.", half: true };
const FACTS: F = { name: "facts", label: "Key facts (optional)", long: true, placeholder: "Open Saturdays\nSame-day emergency appointments\nFamily-run since 2009", hint: "We only use facts you give us. Anything missing becomes a [placeholder]." };

export const WRITER_CONFIG: Record<string, Cfg> = {
  "review-reply": {
    fields: [
      BIZ,
      { name: "review", label: "The review", long: true, required: true, placeholder: "Paste the customer’s review here" },
      { name: "rating", label: "Star rating", options: ["5", "4", "3", "2", "1"], half: true },
      { name: "reviewer", label: "Reviewer’s first name", placeholder: "Sam", half: true },
      { name: "tone", label: "Tone", options: ["Warm and friendly", "Professional", "Short and simple"] },
      { ...FACTS, label: "Anything to mention (optional)", placeholder: "We’ve since added weekend hours", hint: "Only what’s true. Never compensation unless you mean it." },
    ],
    run: "Write my replies",
    busy: "Writing replies…",
    title: "3 replies to choose from",
    sub: "Edit before posting, and reply within a day or two if you can.",
  },
  "gbp-description": {
    fields: [BIZ, { name: "category", label: "What you do", placeholder: "family and emergency dentist", required: true }, CITY, { name: "audience", label: "Who you serve", placeholder: "families, nervous patients", half: true }, { name: "services", label: "Main services", long: true, placeholder: "Check-ups, whitening, Invisalign, emergency care" }, FACTS],
    run: "Write my description",
    busy: "Writing…",
    title: "3 Google Business Profile descriptions",
    sub: "Each fits Google’s 750-character limit and avoids links, phone numbers and offers, which Google doesn’t allow.",
  },
  "about-us": {
    fields: [BIZ, { name: "category", label: "What you do", placeholder: "family and emergency dentist", required: true }, CITY, { name: "founded", label: "Year founded", placeholder: "2009", half: true }, { name: "people", label: "Founder or key people", placeholder: "Dr. Ana Ruiz, DDS" }, { name: "services", label: "Main services", long: true }, { name: "audience", label: "Who you serve" }, FACTS],
    run: "Write my About copy",
    busy: "Writing…",
    title: "Your About copy",
    sub: "A one-sentence definition for AI to repeat, a short bio and a full About page.",
  },
  "meta-tags": {
    fields: [{ name: "topic", label: "What the page is about", placeholder: "Emergency dentist, same-day appointments", required: true }, { name: "keyword", label: "Main keyword", placeholder: "emergency dentist austin", half: true }, { ...CITY, half: true }, { name: "business", label: "Brand name (optional)", placeholder: "Northside Dental" }, { name: "url", label: "Page URL (optional)", placeholder: "yoursite.com/emergency", hint: "We’ll read the page to stay accurate." }],
    run: "Write my title tags",
    busy: "Writing…",
    title: "5 title and description pairs",
    sub: "Character counts show what fits in Google’s results. The preview is approximate.",
  },
  "prompt-ideas": {
    fields: [{ name: "category", label: "What you sell or do", placeholder: "family dentist", required: true }, CITY, { name: "audience", label: "Your customers (optional)", placeholder: "parents of young kids", half: true }],
    run: "Find customer prompts",
    busy: "Thinking like your customers…",
    title: "24 prompts customers ask AI",
    sub: "Ideas, not measured search volumes. Check any of them in the GEO rank tracker to see who AI recommends.",
  },
  comparison: {
    fields: [BIZ, { name: "rival", label: "Competitor or alternative", placeholder: "Lone Oak Dental", required: true, half: true }, { name: "category", label: "What you both do", placeholder: "dentist", half: true }, CITY, { name: "strengths", label: "Your genuine strengths", long: true, placeholder: "Saturday hours, in-house specialist" }, { ...FACTS, label: "Facts about the competitor (optional)", hint: "Only what you can verify. Everything else becomes [verify: …]." }],
    run: "Outline my comparison page",
    busy: "Outlining…",
    title: "Your comparison page outline",
    sub: "Fill every [placeholder] and [verify] with checked facts before publishing.",
  },
  "landing-page": {
    fields: [BIZ, { name: "service", label: "Service", placeholder: "emergency plumbing", required: true, half: true }, { name: "area", label: "Area", placeholder: "Round Rock, TX", required: true, half: true }, { name: "audience", label: "Who it’s for (optional)", placeholder: "homeowners and landlords" }, FACTS],
    run: "Draft my landing page",
    busy: "Drafting… (about 30 seconds)",
    title: "Your local landing page draft",
    sub: "Make it genuinely local: replace every [placeholder] with real details, jobs and reviews from that area.",
  },
};

const count = (s: string) => [...s].length;

function Variants({ items, limit }: { items: { label: string; text: string }[]; limit?: number }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {items.map((v, i) => (
        <div key={i} className="flex flex-col rounded-[20px] border border-black/5 bg-white p-5 shadow-[0_8px_30px_-20px_rgba(21,19,15,.3)]">
          <div className="flex items-center justify-between gap-2">
            <Tone tone="neutral">{v.label}</Tone>
            <span className={`text-xs tabular-nums ${limit && count(v.text) > limit ? "font-bold text-bad" : "text-muted"}`}>
              {count(v.text)}
              {limit ? `/${limit}` : ""} characters
            </span>
          </div>
          <p className="mt-3 flex-1 text-[15px] leading-relaxed whitespace-pre-wrap text-ink/85">{v.text}</p>
          <div className="mt-4">
            <CopyButton text={v.text} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Doc({ label, text, file }: { label: string; text: string; file: string }) {
  return (
    <div>
      <p className="mb-2 font-display text-lg font-bold">{label}</p>
      <Code code={text} file={file} />
    </div>
  );
}

function Output({ id, d }: { id: string; d: Record<string, unknown> }) {
  if (id === "review-reply") return <Variants items={d.replies as { label: string; text: string }[]} />;
  if (id === "gbp-description") return <Variants items={d.descriptions as { label: string; text: string }[]} limit={750} />;
  if (id === "about-us")
    return (
      <div className="grid gap-6">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-[20px] bg-cream2 p-5">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">The sentence you want AI to repeat</p>
            <p className="mt-2 text-[17px] leading-relaxed font-semibold">{d.entity as string}</p>
            <div className="mt-3">
              <CopyButton text={d.entity as string} />
            </div>
          </div>
          <div className="rounded-[20px] bg-cream2 p-5">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">Short bio · {count(d.short as string)} characters</p>
            <p className="mt-2 text-[15px] leading-relaxed">{d.short as string}</p>
            <div className="mt-3">
              <CopyButton text={d.short as string} />
            </div>
          </div>
        </div>
        <Doc label="About page" text={d.page as string} file="about-us.md" />
      </div>
    );
  if (id === "meta-tags") {
    const tags = d.tags as { title: string; description: string; angle: string }[];
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        {tags.map((t, i) => (
          <div key={i} className="rounded-[20px] border border-black/5 bg-white p-5 shadow-[0_8px_30px_-20px_rgba(21,19,15,.3)]">
            <div className="flex items-center justify-between">
              <Tone tone="neutral">{t.angle}</Tone>
              <CopyButton text={`<title>${t.title}</title>\n<meta name="description" content="${t.description.replace(/"/g, "&quot;")}">`}>Copy HTML</CopyButton>
            </div>
            <div className="mt-4 rounded-xl bg-cream2 p-4">
              <p className="truncate text-[18px] leading-snug text-[#1a0dab]">{t.title}</p>
              <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-[#4d5156]">{t.description}</p>
            </div>
            <p className="mt-2 text-xs text-muted">
              Title <span className={count(t.title) > 60 ? "font-bold text-bad" : ""}>{count(t.title)}/60</span> · Description <span className={count(t.description) > 160 ? "font-bold text-bad" : ""}>{count(t.description)}/160</span>
            </p>
          </div>
        ))}
      </div>
    );
  }
  if (id === "prompt-ideas") {
    const ps = d.prompts as { text: string; intent: string; note: string }[];
    const intents = [...new Set(ps.map((p) => p.intent))];
    return (
      <div>
        <div className="mb-4 flex flex-wrap gap-2">
          <CopyButton text={ps.map((p) => p.text).join("\n")}>Copy all prompts</CopyButton>
          <SmallButton onClick={() => save("customer-prompts.csv", "﻿prompt,intent,why\n" + ps.map((p) => [p.text, p.intent, p.note].map((x) => `"${x.replace(/"/g, '""')}"`).join(",")).join("\n"), "text/csv;charset=utf-8")}>Download CSV</SmallButton>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {intents.map((g) => (
            <div key={g}>
              <p className="font-display text-lg font-bold">{g}</p>
              <ul className="mt-2 grid gap-2">
                {ps
                  .filter((p) => p.intent === g)
                  .map((p, i) => (
                    <li key={i} className="rounded-2xl bg-cream2 p-3">
                      <p className="text-[15px] font-semibold">“{p.text}”</p>
                      <p className="mt-1 text-xs text-muted">{p.note}</p>
                      <a href={`/geo-rank-tracker?prompt=${encodeURIComponent(p.text)}#check`} className="mt-1 inline-block text-xs font-semibold text-accent hover:underline">
                        See who AI recommends →
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (id === "comparison") return <Doc label={d.title as string} text={d.outline as string} file="comparison-outline.md" />;
  if (id === "landing-page")
    return (
      <div className="grid gap-4">
        <div className="rounded-[20px] bg-cream2 p-5">
          <p className="text-[18px] text-[#1a0dab]">{d.title as string}</p>
          <p className="mt-1 text-[13px] text-[#4d5156]">{d.description as string}</p>
        </div>
        <Doc label="Page draft" text={d.page as string} file="landing-page.md" />
      </div>
    );
  return null;
}

export function Writer({ id }: { id: string }) {
  const cfg = WRITER_CONFIG[id];
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(cfg.fields.map((f) => [f.name, f.options?.[0] ?? ""])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      setData(await post<Record<string, unknown>>(`/api/tools/write/${id}`, v));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const input = (f: F) => {
    const props = { value: v[f.name] ?? "", onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((x) => ({ ...x, [f.name]: e.target.value })), placeholder: f.placeholder, required: f.required };
    if (f.options)
      return (
        <select className={field} {...props}>
          {f.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    return f.long ? <textarea className={area} rows={f.name === "review" ? 5 : 3} {...props} /> : <input className={field} {...props} />;
  };

  // Pair up "half" fields into two-column rows.
  const rows: F[][] = [];
  for (const f of cfg.fields) {
    const last = rows[rows.length - 1];
    if (f.half && last?.length === 1 && last[0].half) last.push(f);
    else rows.push([f]);
  }

  return (
    <form onSubmit={run} className="mt-5 grid gap-4">
      {rows.map((r) => (
        <div key={r[0].name} className={r.length === 2 ? "grid grid-cols-2 gap-3" : ""}>
          {r.map((f) => (
            <Field key={f.name} name={f.label} hint={f.hint}>
              {input(f)}
            </Field>
          ))}
        </div>
      ))}
      <Run busy={busy} busyText={cfg.busy}>
        {cfg.run}
      </Run>
      <Err>{error}</Err>
      {data && (
        <Results title={cfg.title} sub={cfg.sub}>
          <Output id={id} d={data} />
        </Results>
      )}
    </form>
  );
}
