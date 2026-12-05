"use client";

import { useState } from "react";
import { Err, Field, Results, Run, Tone, field } from "./kit";

// How many new reviews a business needs to reach a target star rating.
// Google shows one decimal place, so a shown 4.3 can be any average from
// 4.25 to just under 4.35; without the star breakdown we give a range.

const shown = (avg: number) => (Math.round(avg * 10 + 1e-9) / 10).toFixed(1);

/** Reviews averaging `add` needed to lift total stars `sum` over `n` reviews to at least `goal`. */
export function needed(sum: number, n: number, goal: number, add: number) {
  if (n > 0 && sum / n >= goal) return 0;
  if (add <= goal) return Infinity;
  return Math.max(0, Math.ceil((goal * n - sum) / (add - goal) - 1e-9));
}

type Out = { lo: number; hi: number; exact: boolean; n: number; target: number; add: number; avgLo: number; avgHi: number };

export function RatingCalc() {
  const [rating, setRating] = useState("4.3");
  const [count, setCount] = useState("57");
  const [target, setTarget] = useState("4.6");
  const [add, setAdd] = useState("5");
  const [split, setSplit] = useState(false);
  const [stars, setStars] = useState(["", "", "", "", ""]); // 5★ … 1★
  const [err, setErr] = useState("");
  const [out, setOut] = useState<Out | null>(null);

  function run() {
    setErr("");
    const t = Number(target);
    const a = Number(add);
    if (!(t >= 1 && t <= 5)) return setErr("Target rating must be between 1.0 and 5.0.");
    if (!(a >= 1 && a <= 5)) return setErr("New reviews must average between 1 and 5 stars.");
    const goal = t - 0.05; // the lowest average that Google would show as the target
    if (split) {
      const c = stars.map((s) => Math.max(0, Math.floor(Number(s) || 0)));
      const n = c.reduce((x, y) => x + y, 0);
      if (!n) return setErr("Enter how many reviews you have at each star level.");
      const sum = c.reduce((x, y, i) => x + y * (5 - i), 0);
      const k = needed(sum, n, goal, a);
      return setOut({ lo: k, hi: k, exact: true, n, target: t, add: a, avgLo: sum / n, avgHi: sum / n });
    }
    const r = Number(rating);
    const n = Math.floor(Number(count));
    if (!(r >= 1 && r <= 5)) return setErr("Current rating must be between 1.0 and 5.0.");
    if (!(n >= 0 && n <= 1_000_000)) return setErr("Enter how many reviews you have.");
    const avgLo = Math.max(1, r - 0.05);
    const avgHi = Math.min(5, r + 0.0499);
    setOut({ lo: needed(avgHi * n, n, goal, a), hi: needed(avgLo * n, n, goal, a), exact: false, n, target: t, add: a, avgLo, avgHi });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run();
      }}
      className="mt-5 grid gap-4"
    >
      {!split ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="Current rating">
            <input className={field} inputMode="decimal" value={rating} onChange={(e) => setRating(e.target.value)} placeholder="4.3" />
          </Field>
          <Field name="Number of reviews">
            <input className={field} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} placeholder="57" />
          </Field>
        </div>
      ) : (
        <div>
          <p className="text-sm font-semibold">Reviews at each star level</p>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {stars.map((v, i) => (
              <label key={i} className="block text-center">
                <span className="text-xs font-semibold text-muted">{5 - i}★</span>
                <input
                  className={`${field} px-2 text-center`}
                  inputMode="numeric"
                  value={v}
                  onChange={(e) => setStars(stars.map((s, j) => (j === i ? e.target.value : s)))}
                  placeholder="0"
                />
              </label>
            ))}
          </div>
        </div>
      )}
      <button type="button" onClick={() => setSplit(!split)} className="justify-self-start text-sm font-semibold text-accent hover:underline">
        {split ? "Use my rating and review count instead" : "Know your star breakdown? Get an exact answer"}
      </button>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="Target rating">
          <input className={field} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="4.6" />
        </Field>
        <Field name="New reviews average" hint="5 = every new review is 5 stars">
          <input className={field} inputMode="decimal" value={add} onChange={(e) => setAdd(e.target.value)} placeholder="5" />
        </Field>
      </div>
      <Err>{err}</Err>
      <Run>Calculate</Run>
      <p className="text-center text-xs text-muted">Runs in your browser. Nothing is sent to us.</p>
      {out && <RatingResults o={out} />}
    </form>
  );
}

function RatingResults({ o }: { o: Out }) {
  const many = (k: number) => (k === Infinity ? "not reachable" : k.toLocaleString());
  const answer = o.lo === o.hi ? many(o.hi) : `${many(o.lo)}–${many(o.hi)}`;
  const avg = (o.avgLo + o.avgHi) / 2;
  const sum = avg * o.n;
  const unreachable = o.hi === Infinity;
  const targets: number[] = [];
  for (let t = Math.round(avg * 10) / 10 + 0.1; t <= 5.0001 && targets.length < 8; t += 0.1) targets.push(Math.round(t * 10) / 10);
  const adds = [5, 4.8, 4.5];

  return (
    <Results
      title={unreachable ? `${o.target.toFixed(1)} isn’t reachable with reviews averaging ${o.add}` : o.hi === 0 ? `You’re already at ${o.target.toFixed(1)}` : `You need ${answer} more ${o.add === 5 ? "5-star " : ""}reviews to reach ${o.target.toFixed(1)}`}
      sub={
        o.exact
          ? `Based on your exact star breakdown: ${o.n.toLocaleString()} reviews averaging ${o.avgLo.toFixed(2)}.`
          : `Google shows one decimal place, so your exact average is somewhere between ${o.avgLo.toFixed(2)} and ${Math.min(5, o.avgHi).toFixed(2)}. That’s why the answer is a range. Enter your star breakdown for an exact number.`
      }
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="New reviews needed" value={answer} tone={unreachable ? "bad" : "good"} />
        <Stat label="One new 1★ review" value={`→ ${shown((sum + 1) / (o.n + 1))}`} note={`from about ${shown(avg)}`} tone="warn" />
        <Stat label="One new 5★ review" value={`→ ${shown((sum + 5) / (o.n + 1))}`} note={`from about ${shown(avg)}`} tone="neutral" />
      </div>
      {targets.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-[20px] border border-black/10">
          <table className="w-full text-left text-[15px]">
            <thead className="bg-cream2 text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="px-4 py-3">Target</th>
                {adds.map((a) => (
                  <th key={a} className="px-4 py-3">New reviews avg {a}★</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {targets.map((t) => (
                <tr key={t} className="border-t border-black/5">
                  <td className="px-4 py-3 font-semibold">{t.toFixed(1)}★</td>
                  {adds.map((a) => {
                    const lo = needed(o.avgHi * o.n, o.n, t - 0.05, a);
                    const hi = needed(o.avgLo * o.n, o.n, t - 0.05, a);
                    return (
                      <td key={a} className="px-4 py-3">
                        {hi === Infinity ? <Tone tone="bad">Not reachable</Tone> : lo === hi ? many(hi) : `${many(lo)}–${many(hi)}`}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-6 text-sm text-muted">
        These numbers assume no reviews are removed and that the shown rating is rounded to the nearest tenth (Google doesn’t document its exact rounding, and it may filter some reviews), so treat them as a guide. Get more reviews the right way with the{" "}
        <a href="/review-request-generator" className="font-semibold text-accent hover:underline">
          free review request kit
        </a>
        .
      </p>
    </Results>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone: "good" | "warn" | "bad" | "neutral" }) {
  const color = { good: "text-good", warn: "text-warn", bad: "text-bad", neutral: "text-ink" }[tone];
  return (
    <div className="rounded-[20px] bg-cream2 p-5">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={`mt-1 font-display text-[34px] leading-none font-bold ${color}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}
