"use client";

import { useState } from "react";
import { CopyButton, Err, Field, Results, Run, SmallButton, field } from "./kit";

// AI share of voice: from counts the visitor gathered (how many AI answers named
// each brand), the share of mentions and the mention rate. Runs in the browser.

type Row = { name: string; count: string };

export function SovCalc() {
  const [answers, setAnswers] = useState("20");
  const [rows, setRows] = useState<Row[]>([
    { name: "", count: "" },
    { name: "", count: "" },
    { name: "", count: "" },
  ]);
  const [err, setErr] = useState("");
  const [out, setOut] = useState<null | { answers: number; list: { name: string; n: number }[] }>(null);
  const upd = (i: number, k: keyof Row, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setErr("");
        const a = Math.floor(Number(answers));
        const list = rows.filter((r) => r.name.trim()).map((r) => ({ name: r.name.trim(), n: Math.max(0, Math.floor(Number(r.count) || 0)) }));
        if (!(a >= 1 && a <= 100_000)) return setErr("Enter how many AI answers you checked.");
        if (list.length < 1) return setErr("Add your business and at least one competitor.");
        if (list.some((r) => r.n > a)) return setErr("A business can’t be named in more answers than you checked.");
        setOut({ answers: a, list });
      }}
      className="mt-5 grid gap-4"
    >
      <Field name="AI answers checked" hint="How many answers you read, e.g. 10 questions × 2 platforms = 20.">
        <input className={field} inputMode="numeric" value={answers} onChange={(e) => setAnswers(e.target.value)} />
      </Field>
      <div>
        <div className="grid grid-cols-[1fr_110px] gap-2 text-sm font-semibold">
          <span>Business (yours first)</span>
          <span>Named in</span>
        </div>
        <div className="mt-1.5 grid gap-2">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_110px] gap-2">
              <input className={`${field} mt-0`} value={r.name} onChange={(e) => upd(i, "name", e.target.value)} placeholder={i === 0 ? "Your business" : `Competitor ${i}`} maxLength={80} />
              <input className={`${field} mt-0 text-center`} inputMode="numeric" value={r.count} onChange={(e) => upd(i, "count", e.target.value)} placeholder="0" />
            </div>
          ))}
        </div>
        {rows.length < 10 && (
          <button type="button" onClick={() => setRows([...rows, { name: "", count: "" }])} className="mt-2 text-sm font-semibold text-accent hover:underline">
            + Add a competitor
          </button>
        )}
      </div>
      <Err>{err}</Err>
      <Run>Calculate share of voice</Run>
      <p className="text-center text-xs text-muted">
        No counts yet? Get them free with the{" "}
        <a href="/geo-rank-tracker" className="font-semibold text-accent hover:underline">
          GEO rank tracker
        </a>
        .
      </p>
      {out && <SovResults {...out} />}
    </form>
  );
}

function SovResults({ answers, list }: { answers: number; list: { name: string; n: number }[] }) {
  const total = list.reduce((s, r) => s + r.n, 0);
  const rows = list.map((r, i) => ({ ...r, you: i === 0, share: total ? (r.n / total) * 100 : 0, rate: (r.n / answers) * 100 }));
  const sorted = [...rows].sort((a, b) => b.share - a.share);
  const you = rows[0];
  const rank = sorted.findIndex((r) => r.you) + 1;
  const leader = sorted[0];
  const pct = (x: number) => `${x.toFixed(x < 10 && x > 0 ? 1 : 0)}%`;
  const text = sorted.map((r) => `${r.name}: ${pct(r.share)} share of voice, named in ${r.n}/${answers} answers (${pct(r.rate)})`).join("\n");

  return (
    <Results
      title={`${you.name} has ${pct(you.share)} AI share of voice`}
      sub={`Named in ${you.n} of ${answers} AI answers (${pct(you.rate)}). ${rank === 1 ? "You lead this group." : `${leader.name} leads with ${pct(leader.share)}.`}`}
      actions={<CopyButton text={text}>Copy results</CopyButton>}
    >
      <div className="grid gap-3">
        {sorted.map((r) => (
          <div key={r.name} className={`rounded-2xl border px-4 py-3 ${r.you ? "border-accent bg-accent/5" : "border-black/10 bg-white"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">
                {r.name}
                {r.you && <span className="ml-2 text-xs font-bold text-accent">You</span>}
              </span>
              <span className="text-sm text-muted">
                <strong className="text-ink">{pct(r.share)}</strong> share · named in {r.n}/{answers} ({pct(r.rate)})
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/5">
              <div className={`h-full rounded-full ${r.you ? "bg-accent" : "bg-ink/40"}`} style={{ width: `${r.share}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-[20px] bg-cream2 p-5 text-[15px] leading-relaxed">
          <p className="font-semibold">Share of voice</p>
          <p className="mt-1 text-muted">Your mentions ÷ all mentions of the businesses listed. It only compares the businesses you entered.</p>
        </div>
        <div className="rounded-[20px] bg-cream2 p-5 text-[15px] leading-relaxed">
          <p className="font-semibold">Mention rate</p>
          <p className="mt-1 text-muted">The share of AI answers that named each business. Better for tracking yourself over time.</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <SmallButton primary onClick={() => (window.location.href = "/ai-competitor-analysis")}>
          See who AI recommends instead
        </SmallButton>
      </div>
    </Results>
  );
}
