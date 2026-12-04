"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SiteView } from "@/components/sites/site-view";
import { BLOCK_TYPES, SECTION_LABELS } from "@/lib/sites/sections";
import type { SiteContent, SiteRow } from "@/lib/sites/types";

type Box = { top: number; left: number; width: number; height: number };
export type CanvasIn = { type: "vb:update"; site?: SiteRow; page?: string | null; selected?: string | null; scroll?: boolean };
export type CanvasOut =
  | { type: "vb:ready" }
  | { type: "vb:select"; id: string | null }
  | { type: "vb:text"; path: string; value: string }
  | { type: "vb:media"; path: string; section: string | null };

const post = (m: CanvasOut) => window.parent?.postMessage(m, window.location.origin);

function boxOfEl(el: Element | null): Box | null {
  if (!el) return null;
  const kids = (getComputedStyle(el).display === "contents" ? [...el.children] : [el]).map((k) => k.getBoundingClientRect()).filter((r) => r.height > 0);
  if (!kids.length) return null;
  const top = Math.min(...kids.map((r) => r.top));
  const bottom = Math.max(...kids.map((r) => r.bottom));
  const left = Math.min(...kids.map((r) => r.left));
  const right = Math.max(...kids.map((r) => r.right));
  return { top: top + window.scrollY, left: left + window.scrollX, width: right - left, height: bottom - top };
}
const boxOf = (id: string) => boxOfEl(document.querySelector(`[data-vb-section="${CSS.escape(id)}"]`));

export function labelOf(id: string | null, c: SiteContent) {
  if (!id) return "";
  if (id.startsWith("b:")) {
    const b = c.blocks?.find((x) => `b:${x.id}` === id);
    return b ? BLOCK_TYPES[b.type].name : "Section";
  }
  return SECTION_LABELS[id as keyof typeof SECTION_LABELS]?.name ?? id;
}

/**
 * The studio's canvas: the site rendered from the editor's draft. Click a
 * section to select it, click words to type over them, click a photo to swap it.
 */
export function LiveSite({ initial, photos, base }: { initial: SiteRow; photos: string[]; base: string }) {
  const [site, setSite] = useState(initial);
  const [gen, setGen] = useState(0); // remount after typing, so React owns the DOM again
  const [page, setPage] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [hoverMedia, setHoverMedia] = useState<Element | null>(null);
  const [boxes, setBoxes] = useState<{ sel: Box | null; hov: Box | null; media: Box | null }>({ sel: null, hov: null, media: null });
  const editing = useRef<HTMLElement | null>(null);
  const pending = useRef<SiteRow | null>(null);

  useEffect(() => {
    const on = (e: MessageEvent<CanvasIn>) => {
      if (e.origin !== window.location.origin || e.data?.type !== "vb:update") return;
      if (e.data.site) {
        // Don't redraw under someone's cursor: apply when they finish typing.
        if (editing.current) pending.current = e.data.site;
        else setSite(e.data.site);
      }
      if (e.data.page !== undefined) {
        setPage(e.data.page);
        window.scrollTo({ top: 0 });
      }
      if (e.data.selected !== undefined) {
        setSelected(e.data.selected);
        if (e.data.scroll && e.data.selected) {
          const id = e.data.selected;
          setTimeout(() => {
            const b = boxOf(id);
            if (b) window.scrollTo({ top: Math.max(0, b.top - 80), behavior: "smooth" });
          }, 60);
        }
      }
    };
    window.addEventListener("message", on);
    post({ type: "vb:ready" });
    return () => window.removeEventListener("message", on);
  }, []);

  const measure = useCallback(
    () => setBoxes({ sel: selected ? boxOf(selected) : null, hov: hover && hover !== selected ? boxOf(hover) : null, media: hoverMedia?.isConnected ? boxOfEl(hoverMedia) : null }),
    [selected, hover, hoverMedia],
  );
  useEffect(() => {
    const r = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(r);
  }, [measure, site, page, gen]);
  useEffect(() => {
    const ro = new ResizeObserver(() => measure());
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    const t = setInterval(measure, 700);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
      clearInterval(t);
    };
  }, [measure]);

  // ---- typing on the page
  const finish = useCallback(() => {
    const el = editing.current;
    if (!el) return;
    el.removeAttribute("contenteditable");
    editing.current = null;
    if (pending.current) setSite(pending.current);
    pending.current = null;
    setGen((g) => g + 1);
  }, []);
  const startEdit = (el: HTMLElement, x: number, y: number) => {
    if (editing.current === el) return;
    if (editing.current) finish();
    try {
      el.setAttribute("contenteditable", "plaintext-only");
      if (el.contentEditable !== "plaintext-only") el.setAttribute("contenteditable", "true");
    } catch {
      el.setAttribute("contenteditable", "true");
    }
    editing.current = el;
    el.focus();
    // Put the caret where they clicked.
    const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
    const pos = doc.caretPositionFromPoint?.(x, y);
    const range = pos ? document.createRange() : document.caretRangeFromPoint?.(x, y);
    if (pos && range) {
      range.setStart(pos.offsetNode, pos.offset);
      range.collapse(true);
    }
    if (range) {
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    const path = el.getAttribute("data-vb-edit")!;
    const multi = el.hasAttribute("data-vb-multiline");
    const send = () => post({ type: "vb:text", path, value: multi ? el.innerText.replace(/\n{3,}/g, "\n\n").trim() : el.innerText.replace(/\s*\n\s*/g, " ") });
    el.oninput = send;
    el.onblur = () => {
      send();
      el.oninput = el.onblur = el.onkeydown = null;
      finish();
    };
    el.onkeydown = (e) => {
      if (e.key === "Escape" || (e.key === "Enter" && !multi)) {
        e.preventDefault();
        el.blur();
      }
      // A space inside a FAQ question would open and close it instead of typing.
      if (e.key === " " && el.closest("summary")) {
        e.preventDefault();
        document.execCommand("insertText", false, " ");
      }
    };
  };

  // ---- clicks: words → type, photo → swap, anything else → select its section
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const section = t.closest("[data-vb-section]")?.getAttribute("data-vb-section") ?? null;
      const edit = t.closest<HTMLElement>("[data-vb-edit]");
      const media = t.closest<HTMLElement>("[data-vb-media]");
      if (edit) {
        e.preventDefault();
        startEdit(edit, e.clientX, e.clientY);
      } else if (media) {
        e.preventDefault();
        post({ type: "vb:media", path: media.getAttribute("data-vb-media")!, section });
      } else if (!t.closest("summary")) {
        if (t.closest("a, button")) e.preventDefault();
      }
      if (t.closest("a, button") || edit) e.preventDefault();
      if (section !== selected) {
        setSelected(section);
        post({ type: "vb:select", id: section });
      }
    };
    const move = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      setHover(t.closest("[data-vb-section]")?.getAttribute("data-vb-section") ?? null);
      setHoverMedia(t.closest("[data-vb-media]"));
    };
    const leave = () => (setHover(null), setHoverMedia(null));
    document.addEventListener("click", click, true);
    document.addEventListener("mouseover", move);
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      document.removeEventListener("click", click, true);
      document.removeEventListener("mouseover", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
  });

  const topic = page ? site.content.pages.find((p) => p.slug === page) : undefined;
  return (
    <>
      <SiteView key={gen} site={site} base={base} photos={photos} page={topic} badge={false} />
      {!topic && boxes.hov && <Outline box={boxes.hov} label={labelOf(hover, site.content)} faint />}
      {!topic && boxes.sel && <Outline box={boxes.sel} label={labelOf(selected, site.content)} />}
      {!topic && boxes.media && <MediaHint box={boxes.media} />}
      <style>{`
        .vb-site [data-vb-section] > * { cursor: default; }
        .vb-site .rv { animation: none !important; opacity: 1 !important; transform: none !important; }
        .vb-site [data-vb-edit] { cursor: text; border-radius: 4px; transition: box-shadow .15s, background .15s; }
        .vb-site [data-vb-edit]:hover { box-shadow: 0 0 0 2px rgba(242,100,30,.55); background: rgba(242,100,30,.05); }
        .vb-site [data-vb-edit][contenteditable] { box-shadow: 0 0 0 3px #F2641E !important; background: rgba(255,255,255,.08); outline: none; cursor: text; }
        .vb-site [data-vb-media] { cursor: pointer; }
        .vb-site details > summary [data-vb-edit] { display: inline-block; }
        .vb-site .cx-ring, .vb-site .cx-orbit-ring, .vb-site .cx-wall-track { animation-play-state: paused !important; }
      `}</style>
    </>
  );
}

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
        outline: faint ? "2px dashed rgba(242,100,30,.45)" : "3px solid #F2641E",
        outlineOffset: -3,
        borderRadius: 6,
        transition: "all .15s ease",
      }}
    >
      <span style={{ position: "absolute", top: 8, left: 8, padding: "4px 10px", borderRadius: 999, background: faint ? "rgba(21,19,15,.78)" : "#F2641E", color: "#fff", font: "600 12px/1.4 Inter, system-ui, sans-serif" }}>
        {faint ? label : `✎ ${label}`}
      </span>
    </div>
  );
}

function MediaHint({ box }: { box: Box }) {
  return (
    <div aria-hidden style={{ position: "absolute", top: box.top, left: box.left, width: box.width, height: box.height, pointerEvents: "none", zIndex: 2147483001, display: "grid", placeItems: "center", background: "rgba(21,19,15,.28)", borderRadius: 12, outline: "3px solid #F2641E", outlineOffset: -3 }}>
      <span style={{ padding: "10px 18px", borderRadius: 999, background: "#fff", color: "#15130F", font: "700 14px/1 Inter, system-ui, sans-serif", boxShadow: "0 10px 30px rgba(0,0,0,.25)" }}>📷 Change photo</span>
    </div>
  );
}
