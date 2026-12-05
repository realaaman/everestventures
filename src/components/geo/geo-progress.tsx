"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { STAGES, type GeoProgress } from "@/lib/geo/stages";

type State = { status: "queued" | "running" | "done" | "failed"; stage: number; progress: GeoProgress; error: string | null; brand: string | null };

const TIPS: [string, string][] = [
  ["AI answers change between asks", "Ask ChatGPT the same question twice and you can get a different shortlist. That’s why we ask every prompt several times."],
  ["Wording matters", "“Best X for Y” and “Who should I use for Y?” can surface different brands. We test a few same-intent wordings."],
  ["Mentioned isn’t recommended", "AI can name you as a footnote or as its top pick. Your report counts these separately."],
  ["Sources drive answers", "Answers lean on review sites, directories, articles and competitor pages. Your report shows which ones."],
  ["Blocking the wrong bot hurts", "GPTBot is for training; OAI-SearchBot is for ChatGPT search. Blocking the search one can keep you out of answers."],
  ["A focused page helps", "A page that answers the exact question is easier for AI to cite than a general homepage."],
  ["Consistency builds trust", "When your name, services and details match everywhere, AI is more confident naming you."],
  ["Track, don’t guess", "One check is a snapshot. Re-checking the same prompts shows whether your fixes worked."],
];

const PREVIEW: [string, string][] = [
  ["Visibility score", "How often you’re named, recommended and cited"],
  ["Competition", "How firmly other brands own each answer"],
  ["Entry difficulty", "Your personal odds of breaking in"],
  ["Leaderboard", "Every brand AI named, ranked"],
  ["Citations", "The sources AI trusts in your market"],
  ["Action plan", "What to fix now, in 30 and 90 days"],
];

function useElapsed() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setS((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Live progress: real stages and counts from the job, polled every few seconds. */
export function GeoProgressView({ token, initial }: { token: string; initial: State }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [tip, setTip] = useState(0);
  const elapsed = useElapsed();

  useEffect(() => {
    if (s.status === "done" || s.status === "failed") {
      if (s.status === "done") router.refresh();
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/geo/${token}`, { cache: "no-store" }).catch(() => null);
      if (res?.ok) setS(await res.json());
      else setS((x) => ({ ...x }));
    }, 3000);
    return () => clearTimeout(t);
  }, [s, token, router]);

  useEffect(() => {
    const t = setInterval(() => setTip((x) => (x + 1) % TIPS.length), 7000);
    return () => clearInterval(t);
  }, []);

  if (s.status === "failed")
    return (
      <div className="mx-auto max-w-[720px] px-5 py-12">
        <div className="rounded-[28px] bg-white p-8">
          <h2 className="font-display text-2xl font-bold">This check couldn’t finish</h2>
          <p className="mt-2 text-muted">{s.error ?? "Something went wrong."}</p>
          <Link href="/geo-rank-tracker#check" className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent2">
            Try again
          </Link>
        </div>
      </div>
    );

  const p = s.progress ?? {};
  const stage = Math.max(1, s.stage);
  // Overall progress: stages 1–3 are quick, asking (4) is most of the time.
  const askShare = p.total ? (p.asked ?? 0) / p.total : 0;
  const overall = stage < 4 ? stage * 5 : stage === 4 ? 15 + askShare * 65 : 80 + (stage - 4) * 4;

  return (
    <div className="mx-auto grid max-w-[1180px] gap-6 px-5 py-8 lg:grid-cols-[1.15fr_.85fr]">
      <div className="rounded-[28px] bg-white p-6 shadow-[0_30px_80px_-45px_rgba(21,19,15,.35)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
            </span>
            {s.brand ? `Checking ${s.brand}` : "Starting your check"}
          </p>
          <p className="text-xs text-muted tabular-nums">Elapsed {elapsed}</p>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-cream2">
          <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-all duration-700" style={{ width: `${Math.min(99, Math.round(overall))}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">Usually a few minutes. You can close this page: we’ll email you the link when it’s ready.</p>
        <ol className="mt-6 grid gap-1.5">
          {STAGES.map((label, i) => {
            const n = i + 1;
            const done = s.stage > n || s.status === "done";
            const now = stage === n && !done;
            return (
              <li key={label} className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition ${now ? "bg-accent/10" : ""}`}>
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? "bg-good text-white" : now ? "bg-accent text-white" : "bg-cream2 text-muted"}`}>{done ? "✓" : n}</span>
                <span className={`flex-1 text-sm ${now ? "font-semibold" : done ? "" : "text-muted"}`}>{label}</span>
                {n === 2 && p.pagesRead !== undefined && (done || now) && <span className="text-xs text-muted">{p.pagesRead} pages read</span>}
                {n === 4 && p.total ? (
                  <span className="text-xs text-muted tabular-nums">
                    {p.asked ?? 0} of {p.total} answers
                  </span>
                ) : null}
                {now && n !== 4 && <span className="size-4 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden />}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid content-start gap-6">
        <div className="relative overflow-hidden rounded-[28px] bg-accent p-6 text-white sm:p-7">
          <div aria-hidden className="absolute -top-16 -right-16 size-48 rounded-full bg-white/10" />
          <p className="text-xs font-bold tracking-[.18em] uppercase opacity-80">Did you know?</p>
          <p key={tip} className="mt-3 animate-[vb-rise_.6s_ease] font-display text-xl font-bold">
            {TIPS[tip][0]}
          </p>
          <p key={`b${tip}`} className="mt-2 animate-[vb-rise_.6s_ease] text-[15px] leading-relaxed text-white/90">
            {TIPS[tip][1]}
          </p>
          <div className="mt-5 flex gap-1.5">
            {TIPS.map((_, i) => (
              <button key={i} type="button" aria-label={`Tip ${i + 1}`} onClick={() => setTip(i)} className={`h-1.5 rounded-full transition-all ${i === tip ? "w-6 bg-white" : "w-1.5 bg-white/40"}`} />
            ))}
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 sm:p-7">
          <p className="font-display text-lg font-bold">Your report will show</p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {PREVIEW.map(([k, d], i) => (
              <div key={k} className={`rounded-2xl bg-cream2 p-3.5 transition ${stage >= 8 || i < 2 ? "" : "opacity-80"}`}>
                <p className="text-sm font-semibold">{k}</p>
                <p className="mt-0.5 text-xs leading-snug text-muted">{d}</p>
              </div>
            ))}
          </div>
          <Link href="/geo-rank-tracker/sample" target="_blank" className="mt-4 inline-block text-sm font-semibold text-accent hover:underline">
            Peek at a sample report →
          </Link>
        </div>
      </div>
    </div>
  );
}
