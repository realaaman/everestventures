"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Logo } from "@/components/app/logo";
import type { Report } from "@/lib/report/types";
import { SAMPLE_LABEL } from "@/lib/report/types";
import { SLIDES, useVisibleSlides } from "./slides";

const W = 1280;
const H = 720;

/**
 * The report as a presentation: one slide at a time on a 16:9 canvas scaled to
 * the screen, arrow keys / swipe / buttons to move, fullscreen, an overview of
 * every slide, and #slide-N links. On a phone each slide reflows to a column.
 */
export function Deck({ report }: { report: Report }) {
  const slides = useVisibleSlides(report);
  const [i, setI] = useState(0);
  const [overview, setOverview] = useState(false);
  const [scale, setScale] = useState(1);
  const [narrow, setNarrow] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  const go = useCallback((n: number) => setI(Math.max(0, Math.min(slides.length - 1, n))), [slides.length]);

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
    const onHash = () => {
      const m = /^#slide-(\d+)$/.exec(window.location.hash);
      if (m) go(Number(m[1]) - 1);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [go]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") (e.preventDefault(), go(i + 1));
      else if (e.key === "ArrowLeft" || e.key === "PageUp") (e.preventDefault(), go(i - 1));
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(slides.length - 1);
      else if (e.key === "Escape") setOverview(false);
      else if (e.key.toLowerCase() === "g") setOverview((o) => !o);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, i, slides.length]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setNarrow(w < 760);
      setScale(Math.min(w / W, h / H));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const full = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.current?.requestFullscreen?.();
  };

  const current = slides[i];
  if (!current) return null;
  const slide = SLIDES[current.id].render({ r: report, n: i + 1, title: current.title, body: current.body });

  return (
    <div ref={root} className="flex h-dvh flex-col bg-cream">
      <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Logo size="sm" />
          <span className="hidden truncate text-sm text-muted sm:inline">· {report.prospect.name}</span>
        </div>
        <div className="flex items-center gap-2">
          {report.sample && <span className="hidden rounded-full bg-lilac px-3 py-1 text-xs font-semibold md:inline">{SAMPLE_LABEL}</span>}
          <button onClick={() => setOverview((o) => !o)} className="h-9 rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent" aria-pressed={overview}>
            {overview ? "Close" : "All slides"}
          </button>
          <button onClick={full} className="hidden h-9 rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent sm:block">
            Fullscreen
          </button>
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
              <div className="mt-1 text-sm leading-tight font-semibold">{s.title ?? SLIDES[s.id].label}</div>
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
          {narrow ? (
            <div key={i} className="min-h-full animate-[vb-rise_.35s_ease-out]">
              {slide}
            </div>
          ) : (
            <div className="absolute top-1/2 left-1/2" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale * 0.96})` }}>
              <div key={i} className="size-full overflow-hidden rounded-[28px] shadow-[0_30px_80px_-30px_rgba(21,19,15,.35)] animate-[vb-rise_.35s_ease-out]">
                {slide}
              </div>
            </div>
          )}
        </div>
      )}

      <footer className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button onClick={() => go(i - 1)} disabled={i === 0} className="h-10 rounded-full border border-black/10 bg-white px-5 text-sm font-semibold disabled:opacity-40" aria-label="Previous slide">
          ←<span className="hidden sm:inline"> Previous</span>
        </button>
        <span className="text-sm text-muted tabular-nums">
          {i + 1} / {slides.length} · <span className="hidden sm:inline">{SLIDES[current.id].label}</span>
        </span>
        <button onClick={() => go(i + 1)} disabled={i === slides.length - 1} className="h-10 rounded-full bg-black px-5 text-sm font-semibold text-white hover:bg-accent disabled:opacity-40" aria-label="Next slide">
          <span className="hidden sm:inline">Next </span>→
        </button>
      </footer>
    </div>
  );
}
