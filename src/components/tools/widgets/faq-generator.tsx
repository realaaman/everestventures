"use client";

import { useMemo, useState } from "react";
import { Code, Err, Field, Results, Run, SmallButton, area, field, post } from "./kit";

type Faq = { question: string; answer: string; why: string };
type Data = { name: string; faqs: Faq[]; readSite: boolean };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function FaqGenerator() {
  const [f, setF] = useState({ name: "", category: "", city: "", website: "", audience: "", facts: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [faqs, setFaqs] = useState<Faq[] | null>(null);
  const [readSite, setReadSite] = useState(false);
  const [tab, setTab] = useState<"html" | "schema">("html");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await post<Data>("/api/tools/faq", f);
      setFaqs(d.faqs);
      setReadSite(d.readSite);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const list = faqs ?? [];
  const placeholders = list.filter((q) => /\[[^\]]+\]/.test(q.answer + q.question)).length;
  const html = useMemo(
    () => `<section id="faq">\n  <h2>Frequently asked questions</h2>\n${list.map((q) => `  <h3>${esc(q.question)}</h3>\n  <p>${esc(q.answer)}</p>`).join("\n")}\n</section>\n`,
    [list],
  );
  const schema = useMemo(
    () =>
      `<script type="application/ld+json">\n${JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: list.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })) }, null, 2).replace(/</g, "\\u003c")}\n</script>\n`,
    [list],
  );
  const edit = (i: number, k: "question" | "answer", v: string) => setFaqs((x) => x!.map((q, j) => (j === i ? { ...q, [k]: v } : q)));

  return (
    <form onSubmit={run} className="mt-5 grid gap-4">
      <Field name="Business name">
        <input className={field} value={f.name} onChange={set("name")} placeholder="Northside Dental" required />
      </Field>
      <Field name="What you do">
        <input className={field} value={f.category} onChange={set("category")} placeholder="family and emergency dentist" required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field name="City" hint="Empty if you sell online.">
          <input className={field} value={f.city} onChange={set("city")} placeholder="Austin, TX" />
        </Field>
        <Field name="Website (optional)" hint="We’ll use facts from it.">
          <input className={field} value={f.website} onChange={set("website")} placeholder="yoursite.com" inputMode="url" />
        </Field>
      </div>
      <Field name="Key facts (optional)" hint="Prices, hours, areas, guarantees, what makes you different. We never invent facts.">
        <textarea className={area} rows={3} value={f.facts} onChange={set("facts")} placeholder={"Open Saturdays 9–2\nNew patient exam $99\nSame-day emergency appointments"} />
      </Field>
      <Run busy={busy} busyText="Writing your FAQs… (about 30 seconds)">
        Generate my FAQs
      </Run>
      <Err>{error}</Err>

      {faqs && (
        <Results
          title={<>{list.length} FAQs your customers are asking</>}
          sub={`Edit any question or answer; the code updates as you type.${readSite ? " We used facts from your website." : ""} ${placeholders ? `${placeholders} answers have [placeholders] for facts we didn’t have: fill them in before publishing.` : ""}`}
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="grid content-start gap-3">
              {list.map((q, i) => (
                <div key={i} className="rounded-[20px] border border-black/5 bg-white p-4 shadow-[0_8px_30px_-20px_rgba(21,19,15,.3)]">
                  <input className="w-full rounded-xl bg-cream2 px-3 py-2 font-display text-[16px] font-bold outline-none focus:bg-white focus:ring-1 focus:ring-accent" value={q.question} onChange={(e) => edit(i, "question", e.target.value)} aria-label={`Question ${i + 1}`} />
                  <textarea className="mt-2 w-full rounded-xl bg-cream2 px-3 py-2 text-[15px] leading-relaxed outline-none focus:bg-white focus:ring-1 focus:ring-accent" rows={3} value={q.answer} onChange={(e) => edit(i, "answer", e.target.value)} aria-label={`Answer ${i + 1}`} />
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted">{q.why}</p>
                    <button type="button" onClick={() => setFaqs((x) => x!.filter((_, j) => j !== i))} className="shrink-0 text-xs font-semibold text-muted hover:text-bad">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              <div>
                <SmallButton onClick={() => setFaqs((x) => [...x!, { question: "New question", answer: "", why: "Your own question." }])}>+ Add a question</SmallButton>
              </div>
            </div>
            <div className="grid content-start gap-3 lg:sticky lg:top-4 lg:self-start">
              <div className="flex gap-2">
                <SmallButton primary={tab === "html"} onClick={() => setTab("html")}>
                  FAQ section (HTML)
                </SmallButton>
                <SmallButton primary={tab === "schema"} onClick={() => setTab("schema")}>
                  FAQ schema (JSON-LD)
                </SmallButton>
              </div>
              {tab === "html" ? <Code code={html} file="faq-section.html" /> : <Code code={schema} file="faq-schema.html" />}
              <p className="text-sm text-muted">Put the FAQ section on the page, and the schema in the same page’s &lt;head&gt;. Only mark up questions that are visible on that page.</p>
            </div>
          </div>
        </Results>
      )}
    </form>
  );
}
