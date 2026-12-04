"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DESIGN_GROUPS, TEMPLATES, TEMPLATE_IDS, suggestTemplate } from "@/lib/sites/themes";
import type { TemplateId } from "@/lib/sites/types";

/** A real render of the site in a design, scaled down to fit the card. */
export function DesignThumb({ src, label }: { src: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1280));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line bg-cream2">
      <iframe src={src} title={label} loading="lazy" tabIndex={-1} style={{ transform: `scale(${scale})` }} className="pointer-events-none absolute top-0 left-0 h-[800px] w-[1280px] origin-top-left" />
    </div>
  );
}

/**
 * Every design with a live thumbnail of the client's own site in it, an
 * industry filter and the palettes. Switching keeps their words and photos.
 */
export function DesignGallery({ siteId, category, template, palette, busy, onPick }: { siteId: string; category: string; template: TemplateId; palette: string; busy?: boolean; onPick: (t: TemplateId, p: string) => void }) {
  const suggested = useMemo(() => suggestTemplate(category), [category]);
  const [group, setGroup] = useState<string>("all");
  const ids = useMemo(() => {
    const list = group === "all" ? TEMPLATE_IDS : (DESIGN_GROUPS.find((g) => g.id === group)?.ids ?? TEMPLATE_IDS);
    // The design in use first, then the one picked for their kind of business.
    return [...list].sort((a, b) => Number(b === template) - Number(a === template) || Number(b === suggested) - Number(a === suggested));
  }, [group, template, suggested]);
  const chip = (id: string, name: string) => (
    <button key={id} onClick={() => setGroup(id)} className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition ${group === id ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line hover:ring-ink/25"}`}>
      {name}
    </button>
  );
  return (
    <div>
      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {chip("all", `All designs · ${TEMPLATE_IDS.length}`)}
        {DESIGN_GROUPS.map((g) => chip(g.id, g.name))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ids.map((t) => {
          const T = TEMPLATES[t];
          const active = template === t;
          return (
            <div key={t} className={`rounded-2xl border bg-white p-3 transition ${active ? "border-accent ring-2 ring-accent" : "border-line hover:shadow-md"}`}>
              <button disabled={busy} onClick={() => onPick(t, active ? palette : "a")} className="block w-full text-left" aria-label={`Use the ${T.name} design`}>
                <DesignThumb src={`/preview/site/${siteId}?t=${t}&p=${active ? palette : "a"}`} label={T.name} />
              </button>
              <div className="mt-3 flex items-start justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold">{T.name}</p>
                  <p className="text-xs text-muted">{T.bestFor}</p>
                </div>
                {active ? (
                  <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-bold text-accent">In use</span>
                ) : t === suggested ? (
                  <span className="shrink-0 rounded-full bg-good/10 px-2 py-0.5 text-[11px] font-bold text-good">Suits you</span>
                ) : null}
              </div>
              <div className="mt-3 flex items-center gap-2 px-1 pb-1">
                {T.palettes.map((p) => (
                  <button
                    key={p.id}
                    disabled={busy}
                    onClick={() => onPick(t, p.id)}
                    title={`${T.name} · ${p.name}`}
                    aria-label={`${T.name} in ${p.name}`}
                    className={`grid size-8 place-items-center rounded-full border-2 transition hover:scale-110 ${active && palette === p.id ? "border-ink" : "border-transparent"}`}
                  >
                    <span className="block size-6 rounded-full" style={{ background: `linear-gradient(135deg, ${p.vars.bg} 0 50%, ${p.vars.accent} 50% 100%)`, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.12)" }} />
                  </button>
                ))}
                <span className="ml-auto text-xs text-muted">{active ? T.palettes.find((p) => p.id === palette)?.name : "Tap to use"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
