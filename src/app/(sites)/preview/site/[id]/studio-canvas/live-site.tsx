"use client";

import { useCallback, useEffect, useState } from "react";
import { SiteView } from "@/components/sites/site-view";
import { SECTION_LABELS } from "@/lib/sites/sections";
import type { SiteRow } from "@/lib/sites/types";

type Box = { top: number; left: number; width: number; height: number };
export type CanvasIn = { type: "vb:update"; site?: SiteRow; page?: string | null; selected?: string | null; scroll?: boolean };
export type CanvasOut = { type: "vb:ready" } | { type: "vb:select"; id: string | null };

const post = (m: CanvasOut) => window.parent?.postMessage(m, window.location.origin);

/** The bounding box of a section (its wrapper has no box, so measure what's inside). */
function boxOf(id: string): Box | null {
  const el = document.querySelector(`[data-vb-section="${id}"]`);
  if (!el) return null;
  const kids = (getComputedStyle(el).display === "contents" ? [...el.children] : [el]).map((k) => k.getBoundingClientRect()).filter((r) => r.height > 0);
  if (!kids.length) return null;
  const top = Math.min(...kids.map((r) => r.top));
  const bottom = Math.max(...kids.map((r) => r.bottom));
  const left = Math.min(...kids.map((r) => r.left));
  const right = Math.max(...kids.map((r) => r.right));
  return { top: top + window.scrollY, left: left + window.scrollX, width: right - left, height: bottom - top };
}

export function LiveSite({ initial, photos, base }: { initial: SiteRow; photos: string[]; base: string }) {
  const [site, setSite] = useState(initial);
  const [page, setPage] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [boxes, setBoxes] = useState<{ sel: Box | null; hov: Box | null }>({ sel: null, hov: null });

  useEffect(() => {
    const on = (e: MessageEvent<CanvasIn>) => {
      if (e.origin !== window.location.origin || e.data?.type !== "vb:update") return;
      if (e.data.site) setSite(e.data.site);
      if (e.data.page !== undefined) {
        setPage(e.data.page);
        window.scrollTo({ top: 0 });
      }
      if (e.data.selected !== undefined) {
        setSelected(e.data.selected);
        if (e.data.scroll && e.data.selected) {
          requestAnimationFrame(() => {
            const b = boxOf(e.data.selected!);
            if (b) window.scrollTo({ top: Math.max(0, b.top - 80), behavior: "smooth" });
          });
        }
      }
    };
    window.addEventListener("message", on);
    post({ type: "vb:ready" });
    return () => window.removeEventListener("message", on);
  }, []);

  const measure = useCallback(() => setBoxes({ sel: selected ? boxOf(selected) : null, hov: hover && hover !== selected ? boxOf(hover) : null }), [selected, hover]);
  useEffect(() => {
    const r = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(r);
  }, [measure, site, page]);
  useEffect(() => {
    const ro = new ResizeObserver(() => measure());
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    const t = setInterval(measure, 600); // images and maps settle late
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      clearInterval(t);
    };
  }, [measure]);

  // Clicks pick a section; links don't navigate away from the editor.
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("summary")) return; // let FAQ items open
      if (t.closest("a, button")) e.preventDefault();
      const id = t.closest("[data-vb-section]")?.getAttribute("data-vb-section") ?? null;
      setSelected(id);
      post({ type: "vb:select", id });
    };
    const move = (e: MouseEvent) => setHover((e.target as HTMLElement).closest("[data-vb-section]")?.getAttribute("data-vb-section") ?? null);
    const leave = () => setHover(null);
    document.addEventListener("click", click, true);
    document.addEventListener("mouseover", move);
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      document.removeEventListener("click", click, true);
      document.removeEventListener("mouseover", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
  }, []);

  const topic = page ? site.content.pages.find((p) => p.slug === page) : undefined;
  return (
    <>
      <SiteView site={site} base={base} photos={photos} page={topic} badge={false} />
      {!topic && boxes.hov && <Outline box={boxes.hov} label={label(hover)} faint />}
      {!topic && boxes.sel && <Outline box={boxes.sel} label={label(selected)} />}
      <style>{`.vb-site [data-vb-section] > * { cursor: pointer; } .vb-site .rv { animation: none !important; opacity: 1 !important; transform: none !important; }`}</style>
    </>
  );
}

const label = (id: string | null) => (id ? (SECTION_LABELS[id as keyof typeof SECTION_LABELS]?.name ?? id) : "");

function Outline({ box, label, faint }: { box: Box; label: string; faint?: boolean }) {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
        pointerEvents: "none",
        zIndex: 2147483000,
        outline: faint ? "2px dashed rgba(242,100,30,.55)" : "3px solid #F2641E",
        outlineOffset: -3,
        borderRadius: 6,
        background: faint ? "transparent" : "rgba(242,100,30,.04)",
        transition: "all .15s ease",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 8,
          left: 8,
          padding: "4px 10px",
          borderRadius: 999,
          background: faint ? "rgba(21,19,15,.78)" : "#F2641E",
          color: "#fff",
          font: "600 12px/1.4 Inter, system-ui, sans-serif",
          letterSpacing: ".02em",
        }}
      >
        {faint ? label : `✎ ${label}`}
      </span>
    </div>
  );
}
