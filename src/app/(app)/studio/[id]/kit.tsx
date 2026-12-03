"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { BLOCK_TYPES } from "@/lib/sites/sections";
import { paletteOf } from "@/lib/sites/themes";
import type { BlockKey, CustomBlock, SectionLook, SiteContent, TemplateId } from "@/lib/sites/types";
import { Hint, Label, Pairs, Text, Toggle, input } from "./fields";

// The studio's friendly pieces: the photo picker, the section library, section
// looks, editors for added blocks and the "get started" checklist.

/* ------------------------------------------------------------ paths */

export function getPath(c: SiteContent, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), c);
}

/** Immutable set: "headline", "services.1.name", "titles.faq", "media.hero", "blocks.2.items.0.price". */
export function setPath(c: SiteContent, path: string, value: unknown): SiteContent {
  const keys = path.split(".");
  if (keys[0] === "titles") return { ...c, layout: { ...c.layout, titles: { ...c.layout?.titles, [keys[1]]: value as string } } };
  const put = (obj: unknown, ks: string[]): unknown => {
    if (!ks.length) return value;
    const [k, ...rest] = ks;
    if (Array.isArray(obj)) {
      const a = [...obj];
      a[Number(k)] = put(a[Number(k)], rest);
      return a;
    }
    const o = { ...((obj as Record<string, unknown>) ?? {}) };
    o[k] = put(o[k], rest);
    return o;
  };
  return put(c, keys) as SiteContent;
}

export const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

/** A new block with a sensible start, from what we know about the business. */
export function starterBlock(type: CustomBlock["type"], c: SiteContent): CustomBlock {
  const id = newId();
  switch (type) {
    case "text":
      return { id, type, title: "A little more about us", body: "Click these words on the page and type your own." };
    case "imageText":
      return { id, type, title: `Inside ${c.name}`, body: "Click here to tell people what they'll find when they visit.", image: c.media?.gallery?.[0] };
    case "gallery":
      return { id, type, title: "Photos", images: c.media?.gallery ?? [] };
    case "video":
      return { id, type, title: "Watch", url: "" };
    case "banner":
      return { id, type, title: "Ready when you are", body: c.phone ? `Call ${c.phone} or stop by.` : "Get in touch today.", button: c.cta || "Get in touch" };
    case "list":
      return { id, type, title: "Prices", items: (c.services.length ? c.services.slice(0, 4) : [{ name: "Your service", description: "" }]).map((s) => ({ name: s.name, detail: s.description, price: "" })) };
    case "steps":
      return { id, type, title: "How it works", items: [{ name: "Get in touch", detail: c.phone ? `Call ${c.phone} or stop by.` : "Send us a message." }, { name: "Tell us what you need", detail: "We'll talk it through with you." }, { name: "We take it from there", detail: "Click here to describe what happens next." }] };
  }
}

/* ------------------------------------------------------------ modal shell */

function Modal({ title, sub, onClose, children, footer, wide }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal aria-label={title}>
      <div className={`flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_40px_100px_-30px_rgba(21,19,15,.6)] ${wide ? "max-w-[860px]" : "max-w-[640px]"}`}>
        <div className="flex items-start gap-3 border-b border-line px-6 py-4">
          <div className="flex-1">
            <h2 className="font-display text-xl font-bold">{title}</h2>
            {sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-full text-muted hover:bg-ink/[.06] hover:text-ink">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center gap-2 border-t border-line bg-cream2/50 px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ photos */

export async function uploadPhoto(siteId: string, file: File): Promise<{ url?: string; error?: string }> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`/api/sites/${siteId}/media`, { method: "POST", body: fd });
  return res.json().catch(() => ({ error: "Upload failed." }));
}

const MEDIA_TITLES: Record<string, string> = { "media.logo": "Your logo", "media.hero": "Main photo", "media.gallery": "Photo gallery" };

export function MediaPicker({ siteId, path, content, library, onLibrary, onPick, onClose, onGoogle }: { siteId: string; path: string; content: SiteContent; library: string[]; onLibrary: (urls: string[]) => void; onPick: (v: string | string[] | undefined) => void; onClose: () => void; onGoogle: (on: boolean) => void }) {
  const multi = path.endsWith("gallery") || path.endsWith(".images");
  const current = getPath(content, path);
  const [chosen, setChosen] = useState<string[]>(multi ? ((current as string[] | undefined) ?? []) : current ? [current as string] : []);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | File[]) => {
    setErr(null);
    const list = [...files].filter((f) => f.type.startsWith("image/")).slice(0, multi ? 12 : 1);
    if (!list.length) return setErr("Those weren't photos. Try a JPG or PNG.");
    setBusy(list.length);
    const urls: string[] = [];
    for (const f of list) {
      const r = await uploadPhoto(siteId, f);
      setBusy((n) => n - 1);
      if (r.url) urls.push(r.url);
      else setErr(r.error ?? "Upload failed.");
    }
    if (!urls.length) return;
    onLibrary(urls);
    if (multi) setChosen((c) => [...c, ...urls].slice(0, 12));
    else {
      onPick(urls[0]);
      onClose();
    }
  };
  const toggle = (u: string) => {
    if (!multi) {
      onPick(u);
      onClose();
      return;
    }
    setChosen((c) => (c.includes(u) ? c.filter((x) => x !== u) : [...c, u].slice(0, 12)));
  };
  const isLogo = path === "media.logo";
  return (
    <Modal
      title={MEDIA_TITLES[path] ?? (multi ? "Choose photos" : "Choose a photo")}
      sub={multi ? "Pick as many as you like. Click again to remove one." : isLogo ? "A PNG with a see-through background looks best." : "Click a photo to use it, or upload a new one."}
      onClose={onClose}
      footer={
        <>
          {!multi && current ? <button onClick={() => (onPick(undefined), onClose())} className="h-10 rounded-full px-4 text-[13px] font-semibold text-bad hover:bg-bad/10">Remove photo</button> : null}
          <span className="flex-1" />
          {multi && <button onClick={() => (onPick(chosen), onClose())} className="h-10 rounded-full bg-accent px-6 text-[14px] font-bold text-white">Use {chosen.length} {chosen.length === 1 ? "photo" : "photos"}</button>}
          {!multi && <button onClick={onClose} className="h-10 rounded-full border border-line bg-white px-5 text-[13px] font-semibold">Done</button>}
        </>
      }
    >
      <button
        onClick={() => file.current?.click()}
        onDragOver={(e) => (e.preventDefault(), setDrag(true))}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => (e.preventDefault(), setDrag(false), upload(e.dataTransfer.files))}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${drag ? "border-accent bg-accent/[.06]" : "border-ink/15 hover:border-accent hover:bg-accent/[.03]"}`}
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-accent/10 text-2xl" aria-hidden>{busy ? <span className="size-6 animate-spin rounded-full border-[3px] border-accent/25 border-t-accent" /> : "📷"}</span>
        <span className="text-[16px] font-bold">{busy ? `Uploading ${busy}…` : multi ? "Upload photos" : "Upload a photo"}</span>
        <span className="text-[13px] text-muted">Drag them here, or click to pick from your computer or phone. Up to 8 MB each.</span>
      </button>
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple={multi} hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      {err && <p className="mt-3 rounded-xl bg-bad/10 px-3 py-2 text-[13px] font-medium text-bad">{err}</p>}

      {library.length > 0 && (
        <>
          <p className="mt-6 mb-2 text-[12px] font-bold tracking-wider text-muted uppercase">Your photos</p>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {library.map((u) => {
              const i = chosen.indexOf(u);
              return (
                <button key={u} onClick={() => toggle(u)} className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${i >= 0 ? "border-accent" : "border-transparent hover:border-ink/25"}`}>
                  <img src={u} alt="" className={`size-full ${isLogo ? "bg-cream2 object-contain p-2" : "object-cover"}`} />
                  {i >= 0 && <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-accent text-[12px] font-bold text-white">{multi ? i + 1 : "✓"}</span>}
                </button>
              );
            })}
          </div>
        </>
      )}
      {(path === "media.hero" || path === "media.gallery") && content.placeId && (
        <div className="mt-6">
          <Toggle on={content.showPhotos} onChange={onGoogle} label="Also use my Google photos" hint="Photos from your Google profile fill in wherever you haven't added your own." />
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------ add a section */

const BLOCK_ART: Record<CustomBlock["type"], React.ReactNode> = {
  text: <><i className="h-2 w-2/3 rounded bg-ink/70" /><i className="h-1.5 w-full rounded bg-ink/15" /><i className="h-1.5 w-5/6 rounded bg-ink/15" /><i className="h-1.5 w-4/6 rounded bg-ink/15" /></>,
  imageText: <span className="flex w-full gap-2"><i className="h-12 w-1/2 rounded-md bg-accent/40" /><span className="flex flex-1 flex-col gap-1.5 pt-1"><i className="h-2 w-full rounded bg-ink/70" /><i className="h-1.5 w-full rounded bg-ink/15" /><i className="h-1.5 w-2/3 rounded bg-ink/15" /></span></span>,
  gallery: <span className="grid w-full grid-cols-3 gap-1.5">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="h-5 rounded bg-accent/30" />)}</span>,
  video: <span className="grid h-12 w-full place-items-center rounded-md bg-ink/80 text-[14px] text-white">▶</span>,
  banner: <span className="flex h-12 w-full flex-col items-center justify-center gap-1.5 rounded-md bg-accent"><i className="h-1.5 w-1/2 rounded bg-white/90" /><i className="h-2.5 w-1/4 rounded-full bg-white" /></span>,
  list: <span className="flex w-full flex-col gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="flex justify-between gap-2"><i className="h-1.5 w-1/2 rounded bg-ink/40" /><i className="h-1.5 w-1/6 rounded bg-accent" /></span>)}</span>,
  steps: <span className="flex w-full gap-1.5">{[1, 2, 3].map((i) => <span key={i} className="flex flex-1 flex-col items-start gap-1 rounded bg-ink/[.06] p-1.5"><i className="grid size-3 place-items-center rounded-full bg-accent" /><i className="h-1.5 w-full rounded bg-ink/30" /></span>)}</span>,
};

export function AddSection({ hidden, labelOf, onAdd, onRestore, onClose }: { hidden: BlockKey[]; labelOf: (k: BlockKey) => string; onAdd: (t: CustomBlock["type"]) => void; onRestore: (k: BlockKey) => void; onClose: () => void }) {
  return (
    <Modal title="Add a section" sub="Pick one. It appears on your page, and you can type straight into it." onClose={onClose} wide>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(Object.keys(BLOCK_TYPES) as CustomBlock["type"][]).map((t) => (
          <button key={t} onClick={() => onAdd(t)} className="group rounded-2xl border border-line bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_14px_30px_-18px_rgba(242,100,30,.8)]">
            <span className="flex h-20 flex-col items-start justify-center gap-1.5 rounded-xl bg-cream2 p-3">{BLOCK_ART[t]}</span>
            <span className="mt-2.5 flex items-center gap-1.5 text-[14.5px] font-bold"><span aria-hidden className="text-accent">{BLOCK_TYPES[t].icon}</span>{BLOCK_TYPES[t].name}</span>
            <span className="mt-0.5 block text-[12.5px] text-muted">{BLOCK_TYPES[t].hint}</span>
          </button>
        ))}
      </div>
      {hidden.length > 0 && (
        <>
          <p className="mt-6 mb-2 text-[12px] font-bold tracking-wider text-muted uppercase">Bring back a hidden section</p>
          <div className="flex flex-wrap gap-2">
            {hidden.map((k) => (
              <button key={k} onClick={() => onRestore(k)} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-semibold hover:border-accent hover:text-accent">+ {labelOf(k)}</button>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------ section look */

export function LookControls({ look, template, palette, accent, onChange }: { look: SectionLook; template: TemplateId; palette: string; accent?: string; onChange: (l: SectionLook) => void }) {
  const v = paletteOf(template, palette).vars;
  const bgs: { id: NonNullable<SectionLook["bg"]>; name: string; bg: string; ink: string }[] = [
    { id: "default", name: "Normal", bg: v.bg, ink: v.ink },
    { id: "soft", name: "Light", bg: v.surface, ink: v.ink },
    { id: "accent", name: "Brand", bg: accent ?? v.accent, ink: v.accentInk },
    { id: "dark", name: "Dark", bg: v.deep, ink: v.deepInk },
  ];
  const bg = look.bg ?? "default";
  const space = look.space ?? "normal";
  return (
    <div className="rounded-2xl border border-line bg-white p-3">
      <Label>Background</Label>
      <div className="grid grid-cols-4 gap-1.5">
        {bgs.map((b) => (
          <button key={b.id} onClick={() => onChange({ ...look, bg: b.id })} className={`rounded-xl border-2 p-1 transition ${bg === b.id ? "border-accent" : "border-transparent hover:border-ink/15"}`}>
            <span className="grid h-9 place-items-center rounded-lg border border-line text-[13px] font-bold" style={{ background: b.bg, color: b.ink }}>Aa</span>
            <span className="mt-1 block text-[11px] font-semibold">{b.name}</span>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Label>Space around it</Label>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-ink/[.05] p-1">
          {(["compact", "normal", "roomy"] as const).map((s) => (
            <button key={s} onClick={() => onChange({ ...look, space: s })} className={`h-8 rounded-lg text-[12.5px] font-semibold ${space === s ? "bg-white shadow-sm" : "text-muted"}`}>{s === "compact" ? "Tight" : s === "normal" ? "Normal" : "Roomy"}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ added blocks */

export function BlockEditor({ b, onChange, onPhoto }: { b: CustomBlock; onChange: (b: CustomBlock) => void; onPhoto: (path: "image" | "images") => void }) {
  const set = <K extends keyof CustomBlock>(k: K, v: CustomBlock[K]) => onChange({ ...b, [k]: v } as CustomBlock);
  return (
    <div className="space-y-3.5">
      <Text label="Heading" value={b.title} max={120} onChange={(v) => set("title", v)} />
      {(b.type === "text" || b.type === "imageText") && <Text label="Words" value={b.body} max={3000} rows={6} onChange={(v) => onChange({ ...b, body: v })} hint="Leave an empty line between paragraphs." />}
      {b.type === "imageText" && (
        <>
          <PhotoButton src={b.image} label={b.image ? "Change photo" : "Add a photo"} onClick={() => onPhoto("image")} />
          <Toggle on={Boolean(b.flip)} onChange={(v) => onChange({ ...b, flip: v })} label="Photo on the right" />
        </>
      )}
      {b.type === "gallery" && (
        <>
          {b.images.length > 0 && <div className="grid grid-cols-4 gap-1.5">{b.images.map((u) => <img key={u} src={u} alt="" className="aspect-square rounded-lg object-cover" />)}</div>}
          <button onClick={() => onPhoto("images")} className="h-11 w-full rounded-xl bg-ink text-[13.5px] font-bold text-white">📷 {b.images.length ? "Change photos" : "Add photos"}</button>
        </>
      )}
      {b.type === "video" && <Text label="YouTube or Vimeo link" value={b.url} max={200} placeholder="https://www.youtube.com/watch?v=…" onChange={(v) => onChange({ ...b, url: v })} hint="Copy the link from the video page and paste it here." />}
      {b.type === "banner" && (
        <>
          <Text label="Line under the heading" value={b.body} max={300} rows={2} onChange={(v) => onChange({ ...b, body: v })} />
          <Text label="Button" value={b.button} max={30} onChange={(v) => onChange({ ...b, button: v })} />
          <Text label="Button goes to (optional)" value={b.link ?? ""} max={300} placeholder="https://… (empty = call you)" onChange={(v) => onChange({ ...b, link: v || undefined })} />
        </>
      )}
      {b.type === "list" && (
        <Pairs title="Items" items={b.items} max={30} addLabel="Add an item" empty={{ name: "", detail: "", price: "" }} fields={[{ key: "name", label: "Name", max: 80 }, { key: "price", label: "Price", max: 30 }, { key: "detail", label: "Details", max: 200, rows: 2 }]} onChange={(items) => onChange({ ...b, items })} />
      )}
      {b.type === "steps" && (
        <Pairs title="Steps" items={b.items} max={8} addLabel="Add a step" empty={{ name: "", detail: "" }} fields={[{ key: "name", label: "Step", max: 80 }, { key: "detail", label: "Details", max: 300, rows: 2 }]} onChange={(items) => onChange({ ...b, items })} />
      )}
    </div>
  );
}

export function PhotoButton({ src, label, onClick, contain }: { src?: string; label: string; onClick: () => void; contain?: boolean }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-2 pr-4 text-left transition hover:border-accent">
      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream2 text-xl">
        {src ? <img src={src} alt="" className={`size-full ${contain ? "object-contain p-1" : "object-cover"}`} /> : "📷"}
      </span>
      <span className="flex-1 text-[14px] font-bold group-hover:text-accent">{label}</span>
      <span className="text-muted" aria-hidden>→</span>
    </button>
  );
}

/* ------------------------------------------------------------ get started */

export function QuickStart({ steps }: { steps: { done: boolean; title: string; hint: string; action: () => void }[] }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <div className="p-5">
      <p className="text-[11px] font-bold tracking-[.14em] text-accent uppercase">Get started</p>
      <h2 className="mt-1 font-display text-xl font-bold">Make it yours in 5 steps</h2>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/[.07]">
        <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <p className="mt-1.5 text-[12px] text-muted">{done} of {steps.length} done</p>
      <ol className="mt-4 space-y-2">
        {steps.map((s, i) => (
          <li key={s.title}>
            <button onClick={s.action} className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${s.done ? "border-good/30 bg-good/[.05]" : "border-line bg-white hover:border-accent"}`}>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${s.done ? "bg-good text-white" : "bg-accent/10 text-accent"}`}>{s.done ? "✓" : i + 1}</span>
              <span>
                <span className={`block text-[14px] font-bold ${s.done ? "text-ink/60 line-through decoration-ink/30" : ""}`}>{s.title}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{s.hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-5">
        <Hint>Tip: click any words on your page and just type. Click any photo to change it.</Hint>
      </div>
    </div>
  );
}

export { input };
