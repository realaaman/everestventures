"use client";

import { useMemo, useState } from "react";
import { Results } from "./kit";

// Self-check of local search basics. Each question has a weight; runs in the browser.

const QUESTIONS: { area: string; q: string; w: number; fix: string }[] = [
  { area: "Google profile", q: "Is your Google Business Profile claimed and verified?", w: 12, fix: "Claim and verify your Google profile. Nothing else works without it." },
  { area: "Google profile", q: "Is your primary category the service most customers search for?", w: 8, fix: "Set the primary category to your main service." },
  { area: "Google profile", q: "Are your hours correct, including holidays?", w: 6, fix: "Update your hours, including holiday hours." },
  { area: "Google profile", q: "Do you have 10 or more photos of real work or the business?", w: 6, fix: "Add at least 10 real photos with captions." },
  { area: "Reviews", q: "Do you have 25 or more Google reviews?", w: 10, fix: "Ask recent happy customers for reviews, at the moment they're satisfied." },
  { area: "Reviews", q: "Do you reply to most reviews, good and bad?", w: 8, fix: "Reply to every review within a few days." },
  { area: "Listings", q: "Is your name, address and phone the same on your website and main directories?", w: 12, fix: "Match name, address and phone exactly across listings and your site." },
  { area: "Listings", q: "Are you listed on at least five major directories?", w: 8, fix: "Add listings on the main directories for your industry and region." },
  { area: "Website", q: "Does your homepage name your city and main service in plain text?", w: 10, fix: "Name your city and main service in the first screen of text." },
  { area: "Website", q: "Does your site have a page for each main service?", w: 8, fix: "Create one page per main service with real detail." },
  { area: "Website", q: "Is your phone number clickable on mobile?", w: 5, fix: "Make the phone number a tap-to-call link." },
  { area: "Website", q: "Does your site include LocalBusiness structured data?", w: 7, fix: "Add LocalBusiness schema with your name, address, phone and hours." },
];
const TOTAL = QUESTIONS.reduce((a, q) => a + q.w, 0);

export function LocalScore() {
  const [answers, setAnswers] = useState<Record<number, boolean | undefined>>({});
  const answered = Object.values(answers).filter((v) => v !== undefined).length;

  const out = useMemo(() => {
    const got = QUESTIONS.reduce((a, q, i) => a + (answers[i] ? q.w : 0), 0);
    const fixes = QUESTIONS.filter((_, i) => answers[i] === false).sort((a, b) => b.w - a.w);
    return { score: Math.round((got / TOTAL) * 100), fixes };
  }, [answers]);

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-4">
      {QUESTIONS.map((q, i) => (
        <fieldset key={q.q} className="rounded-[20px] bg-white p-5 shadow-sm">
          <legend className="px-1 text-xs font-bold tracking-[.12em] text-accent uppercase">{q.area}</legend>
          <p className="mt-1 font-semibold">{q.q}</p>
          <div className="mt-3 flex gap-2">
            {[
              [true, "Yes"],
              [false, "No"],
            ].map(([v, label]) => (
              <label key={String(label)} className={`inline-flex h-10 cursor-pointer items-center rounded-full px-5 text-sm font-semibold transition ${answers[i] === v ? "bg-black text-white" : "bg-cream2 hover:bg-cream"}`}>
                <input type="radio" className="sr-only" name={`q${i}`} checked={answers[i] === v} onChange={() => setAnswers({ ...answers, [i]: v as boolean })} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <div id="tool-results" />
      {answered > 0 && (
        <Results title={`Local SEO score: ${out.score} out of 100`} sub={`${answered} of ${QUESTIONS.length} questions answered. Unanswered questions count as no.`}>
          {out.fixes.length === 0 ? (
            <p className="text-[15px]">No gaps among the questions you answered. Keep the profile current and the reviews coming.</p>
          ) : (
            <>
              <p className="text-sm font-semibold">Fix these first, biggest impact at the top:</p>
              <ol className="mt-3 grid list-decimal gap-2 pl-5 text-[15px]">
                {out.fixes.map((f) => (
                  <li key={f.q}>
                    <span className="font-semibold">{f.area}:</span> {f.fix}
                  </li>
                ))}
              </ol>
            </>
          )}
        </Results>
      )}
    </form>
  );
}
