"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { STAGES, type GeoProgress } from "@/lib/geo/stages";

type State = { status: "queued" | "running" | "done" | "failed"; stage: number; progress: GeoProgress; error: string | null; brand: string | null };

/** Live progress: real stages and counts from the job, polled every few seconds. */
export function GeoProgressView({ token, initial }: { token: string; initial: State }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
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
  return (
    <div className="mx-auto max-w-[720px] px-5 py-12">
      <div className="rounded-[28px] bg-white p-6 sm:p-8">
        <p className="text-sm text-muted">{s.brand ? `Checking ${s.brand}` : "Starting your check"} · this usually takes a few minutes. You can leave this page: we’ll email you the link.</p>
        <ol className="mt-6 grid gap-2">
          {STAGES.map((label, i) => {
            const n = i + 1;
            const done = s.stage > n || s.status === "done";
            const now = s.stage === n || (s.stage === 0 && n === 1);
            return (
              <li key={label} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${now ? "bg-accent/10" : ""}`}>
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? "bg-good text-white" : now ? "bg-accent text-white" : "bg-cream2 text-muted"}`}>{done ? "✓" : n}</span>
                <span className={`flex-1 text-sm ${now ? "font-semibold" : done ? "" : "text-muted"}`}>{label}</span>
                {now && n === 1 && <span className="size-4 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden />}
                {n === 2 && p.pagesRead !== undefined && (done || now) && <span className="text-xs text-muted">{p.pagesRead} pages read</span>}
                {n === 4 && p.total ? (
                  <span className="text-xs text-muted tabular-nums">
                    {p.asked ?? 0} of {p.total} answers
                  </span>
                ) : null}
                {n !== 1 && now && n !== 4 && <span className="size-4 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden />}
              </li>
            );
          })}
        </ol>
        {s.stage === 4 && p.total ? (
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-cream2">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.round(((p.asked ?? 0) / p.total) * 100)}%` }} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
