"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/app/logo";
import { actionPlanMd, answersCsv, briefsMd, leaderboardCsv, sourcesCsv, summaryMd } from "@/lib/geo/export";
import type { GeoResult } from "@/lib/geo/types";
import { geoSlides } from "./geo-slides";

const W = 1280;
const H = 720;

function save(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "report";

/**
 * The GEO report as a presentation: 16:9 slides scaled to the screen, keys /
 * swipe / buttons, an overview of every slide, fullscreen, and downloads: the
 * whole deck as a PDF (via the browser's print-to-PDF, one slide per page) and
 * the underlying data as CSV, JSON and Markdown.
 */
export function GeoDeck({ r, token }: { r: GeoResult; token?: string }) {
  const slides = useMemo(() => geoSlides(r, token), [r, token]);
  const [i, setI] = useState(0);
  const [overview, setOverview] = useState(false);
  const [menu, setMenu] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [scale, setScale] = useState(1);
  const [narrow, setNarrow] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const go = useCallback((n: number) => setI(Math.max(0, Math.min(slides.length - 1, n))), [slides.length]);
  const base = `${slug(r.brand)}-geo-report`;

  // #slide-N deep links, both ways (the hash is read once, before it's ever written).
  const linked = useRef(false);
  useEffect(() => {
    if (!linked.current) {
      linked.current = true;
      const m = /^#slide-(\d+)$/.exec(window.location.hash);
      if (m && Number(m[1]) - 1 !== i) {
        const n = Number(m[1]) - 1;
        setTimeout(() => go(n), 0);
        return;
      }
    }
    history.replaceState(null, "", `#slide-${i + 1}`);
  }, [i, go]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") (e.preventDefault(), go(i + 1));
      else if (e.key === "ArrowLeft" || e.key === "PageUp") (e.preventDefault(), go(i - 1));
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(slides.length - 1);
      else if (e.key === "Escape") (setOverview(false), setMenu(false));
      else if (e.key.toLowerCase() === "g") setOverview((o) => !o);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, i, slides.length]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      setNarrow(el.clientWidth < 760);
      setScale(Math.min(el.clientWidth / W, el.clientHeight / H));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [overview]);

  // PDF: render every slide at full size, then open the print dialog ("Save as PDF").
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const t = setTimeout(() => window.print(), 400);
    return () => {
      clearTimeout(t);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  const full = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.());
  const current = slides[i];

  const downloads: [string, string, () => void][] = [
    ["Whole deck (PDF)", `All ${slides.length} slides, one per page`, () => setPrinting(true)],
    ["All AI answers (CSV)", `${r.answers.length} answers in full, for Excel or Sheets`, () => save(`${base}-answers.csv`, answersCsv(r), "text/csv;charset=utf-8")],
    ["Leaderboard (CSV)", "Every brand AI named, with rates", () => save(`${base}-leaderboard.csv`, leaderboardCsv(r), "text/csv;charset=utf-8")],
    ["Cited sources (CSV)", "Every source and who it came with", () => save(`${base}-sources.csv`, sourcesCsv(r), "text/csv;charset=utf-8")],
    ["Summary (Markdown)", "Key numbers, for docs and email", () => save(`${base}-summary.md`, summaryMd(r), "text/markdown;charset=utf-8")],
    ["Action plan (Markdown)", "A checklist for your team", () => save(`${base}-action-plan.md`, actionPlanMd(r), "text/markdown;charset=utf-8")],
    ["Content briefs (Markdown)", "Outlines for the pages to create", () => save(`${base}-content-briefs.md`, briefsMd(r), "text/markdown;charset=utf-8")],
    ["Raw data (JSON)", "Everything, for developers", () => save(`${base}.json`, JSON.stringify(r, null, 2), "application/json")],
  ];

  return (
    <>
      <style>{`@media print { @page { size: ${W}px ${H}px; margin: 0 } html, body { background: #fff !important } }`}</style>

      {/* Print-only: every slide, one per page. */}
      {printing && (
        <div className="hidden print:block">
          {slides.map((s, k) => (
            <div key={s.id} style={{ width: W, height: H, breakAfter: k < slides.length - 1 ? "page" : "auto", overflow: "hidden" }}>
              {s.render(k + 1)}
            </div>
          ))}
        </div>
      )}

      <div ref={root} className="flex h-dvh flex-col bg-cream print:hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/geo-rank-tracker" aria-label="GEO Rank Tracker">
              <Logo size="sm" />
            </Link>
            <span className="hidden truncate text-sm text-muted sm:inline">· GEO report · {r.brand}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setOverview((o) => !o)} className="h-9 rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent" aria-pressed={overview}>
              {overview ? "Close" : "All slides"}
            </button>
            <button onClick={full} className="hidden h-9 rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent md:block">
              Fullscreen
            </button>
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} className="h-9 rounded-full bg-accent px-4 text-sm font-semibold text-white hover:bg-accent2">
                Download ▾
              </button>
              {menu && (
                <>
                  <button aria-label="Close menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenu(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-[300px] rounded-2xl border border-black/5 bg-white p-2 shadow-[0_20px_60px_-20px_rgba(21,19,15,.4)]">
                    {downloads.map(([label, sub, run]) => (
                      <button
                        key={label}
                        onClick={() => {
                          setMenu(false);
                          run();
                        }}
                        className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-cream2"
                      >
                        <span className="block text-sm font-semibold">{label}</span>
                        <span className="block text-xs text-muted">{sub}</span>
                      </button>
                    ))}
                    <p className="px-3 pt-1 pb-2 text-[11px] leading-snug text-muted">For the PDF, choose “Save as PDF” in the print window.</p>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="h-1 bg-black/[.06]">
          <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${((i + 1) / slides.length) * 100}%` }} />
        </div>

        {overview ? (
          <div className="grid flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 sm:p-6 lg:grid-cols-6">
            {slides.map((s, k) => (
              <button
                key={s.id}
                onClick={() => {
                  go(k);
                  setOverview(false);
                }}
                className={`aspect-video rounded-2xl p-3 text-left ring-2 transition ${k === i ? "bg-white ring-accent" : "bg-white/70 ring-transparent hover:ring-black/10"}`}
              >
                <div className="font-display text-xs font-bold text-accent">{String(k + 1).padStart(2, "0")}</div>
                <div className="mt-1 text-sm leading-tight font-semibold">{s.label}</div>
              </button>
            ))}
          </div>
        ) : (
          <div
            ref={stage}
            className={`relative flex-1 ${narrow ? "overflow-y-auto" : "overflow-hidden"}`}
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touch.current === null) return;
              const dx = e.changedTouches[0].clientX - touch.current;
              touch.current = null;
              if (Math.abs(dx) > 60) go(i + (dx < 0 ? 1 : -1));
            }}
          >
            {current &&
              (narrow ? (
                <div key={i} className="min-h-full animate-[vb-rise_.35s_ease-out]">
                  {current.render(i + 1)}
                </div>
              ) : (
                <div className="absolute top-1/2 left-1/2" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale * 0.96})` }}>
                  <div key={i} className="size-full animate-[vb-rise_.35s_ease-out] overflow-hidden rounded-[28px] shadow-[0_30px_80px_-30px_rgba(21,19,15,.35)]">
                    {current.render(i + 1)}
                  </div>
                </div>
              ))}
          </div>
        )}

        <footer className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button onClick={() => go(i - 1)} disabled={i === 0} className="h-10 rounded-full border border-black/10 bg-white px-5 text-sm font-semibold disabled:opacity-40" aria-label="Previous slide">
            ←<span className="hidden sm:inline"> Previous</span>
          </button>
          <span className="text-sm text-muted tabular-nums">
            {i + 1} / {slides.length} · <span className="hidden sm:inline">{current?.label}</span>
          </span>
          <button onClick={() => go(i + 1)} disabled={i === slides.length - 1} className="h-10 rounded-full bg-black px-5 text-sm font-semibold text-white hover:bg-accent disabled:opacity-40" aria-label="Next slide">
            <span className="hidden sm:inline">Next </span>→
          </button>
        </footer>
      </div>
    </>
  );
}
