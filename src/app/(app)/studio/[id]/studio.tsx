"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/app/logo";
import { FONTS, SECTION_LABELS, TEMPLATE_SECTIONS, isHidden, lookOf, sectionOrder } from "@/lib/sites/sections";
import { TEMPLATES, TEMPLATE_IDS, isPreset, paletteOf } from "@/lib/sites/themes";
import { DesignGallery } from "@/components/app/design-gallery";
import { RECIPES, VARIANT_OPTIONS, type VariantPart } from "@/lib/sites/presets";
import type { BlockKey, CustomBlock, FontPair, SectionId, SectionLook, SiteContent, SiteRow, SiteStyle, TemplateId, TopicPage } from "@/lib/sites/types";
import { labelOf, type CanvasIn, type CanvasOut } from "@/app/(sites)/preview/site/[id]/studio-canvas/live-site";
import { AddSection, BlockEditor, LookControls, MediaPicker, PhotoButton, QuickStart, getPath, newId, setPath, starterBlock } from "./kit";
import { Chips, Hint, IconBtn, Label, Pairs, Paragraphs, Text, Toggle, input } from "./fields";

// Visibloom Studio: the website, full screen. Click anything on the page to edit
// it, drag sections into place, restyle in a click, or tell the AI what to change.

type Doc = { template: TemplateId; palette: string; content: SiteContent };
type Sel = BlockKey | "hero" | null;
type Device = "desktop" | "tablet" | "mobile";
type Panel = "sections" | "design" | "pages" | "settings";

const DEVICE_W: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };
const ACCENTS = ["#F2641E", "#E0464E", "#B23A6B", "#6D3FD8", "#1F5EFF", "#0E9F7E", "#2F6B3F", "#C8A24A", "#15130F"];

/** The parts of the content a save sends (facts from Google and pages are not the editor's). */
const editable = (c: SiteContent) => ({
  tagline: c.tagline,
  headline: c.headline,
  subheadline: c.subheadline,
  cta: c.cta,
  about: c.about.filter((p) => p.trim()),
  highlights: c.highlights,
  services: c.services,
  faqs: c.faqs.filter((f) => f.q.trim() && f.a.trim()),
  areas: c.areas,
  seo: c.seo,
  showPhotos: c.showPhotos,
  reviews: c.reviews.map((r) => ({ quote: r.quote })),
  layout: { order: c.layout?.order ?? [], hidden: c.layout?.hidden ?? [], titles: c.layout?.titles ?? {}, looks: c.layout?.looks ?? {} },
  style: { accent: c.style?.accent ?? null, font: c.style?.font ?? null, buttons: c.style?.buttons ?? null, variants: c.style?.variants ?? {} },
  media: c.media ?? {},
  blocks: c.blocks ?? [],
});

/** Every photo this site uses or has uploaded, newest first. */
const photosIn = (c: SiteContent) => [c.media?.logo, c.media?.hero, ...(c.media?.gallery ?? []), ...(c.blocks ?? []).flatMap((b) => (b.type === "imageText" ? [b.image] : b.type === "gallery" ? b.images : []))].filter((u): u is string => Boolean(u));

async function api<T>(url: string, method: string, body?: unknown): Promise<T & { error?: string; needCredits?: boolean; upgrade?: boolean }> {
  const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  return res.json().catch(() => ({ error: "Something went wrong." }));
}

export function Studio({ initial, url, canPublish, credits: startCredits, aiCost }: { initial: SiteRow; url: string; canPublish: boolean; credits: number | null; aiCost: number }) {
  const router = useRouter();
  const [doc, setDoc] = useState<Doc>({ template: initial.template, palette: initial.palette, content: initial.content });
  const [pages, setPages] = useState<TopicPage[]>(initial.content.pages);
  const [past, setPast] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  const last = useRef<{ key: string; at: number }>({ key: "", at: 0 });
  const [sel, setSel] = useState<Sel>(null);
  const [page, setPage] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [panel, setPanel] = useState<Panel>("sections");
  const [save, setSave] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [published, setPublished] = useState(initial.published);
  const [slug, setSlug] = useState(initial.slug);
  const [siteUrl, setSiteUrl] = useState(url);
  const [credits, setCredits] = useState(startCredits);
  const [toast, setToast] = useState<{ text: string; tone: "good" | "bad" | "ai"; undo?: boolean; billing?: boolean } | null>(null);
  const [picker, setPicker] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const removedReviews = useRef<SiteContent["reviews"]>([]);
  const frame = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false);
  const savedJson = useRef(JSON.stringify({ t: initial.template, p: initial.palette, c: editable(initial.content) }));

  /** Change the document; typing in one field within a second is one undo step. */
  const docRef = useRef(doc);
  const commit = useCallback((fn: (d: Doc) => Doc, key = String(Math.random())) => {
    const d = docRef.current;
    const next = fn(d);
    if (next === d) return;
    const now = Date.now();
    if (!(key === last.current.key && now - last.current.at < 1000)) setPast((p) => [...p.slice(-80), d]);
    last.current = { key, at: now };
    setFuture([]);
    docRef.current = next;
    setDoc(next);
  }, []);
  const edit = useCallback((patch: Partial<SiteContent>, key?: string) => commit((d) => ({ ...d, content: { ...d.content, ...patch } }), key), [commit]);

  const undo = useCallback(() => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setFuture((f) => [docRef.current, ...f]);
    setPast(past.slice(0, -1));
    last.current = { key: "", at: 0 };
    docRef.current = prev;
    setDoc(prev);
  }, [past]);
  const redo = useCallback(() => {
    if (!future.length) return;
    const [next, ...rest] = future;
    setPast((p) => [...p, docRef.current]);
    setFuture(rest);
    docRef.current = next;
    setDoc(next);
  }, [future]);

  // ---- the canvas
  const canvasSite = useMemo<SiteRow>(() => ({ ...initial, template: doc.template, palette: doc.palette, content: { ...doc.content, pages } }), [initial, doc, pages]);
  const send = useCallback((m: Omit<CanvasIn, "type">) => frame.current?.contentWindow?.postMessage({ type: "vb:update", ...m }, window.location.origin), []);
  useEffect(() => {
    if (ready.current) send({ site: canvasSite });
  }, [canvasSite, send]);
  useEffect(() => {
    const on = (e: MessageEvent<CanvasOut>) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "vb:ready") {
        ready.current = true;
        send({ site: canvasSite, page, selected: sel });
      } else if (e.data?.type === "vb:select") {
        setSel(e.data.id as Sel);
      } else if (e.data?.type === "vb:text") {
        const { path, value } = e.data;
        commit((d) => (getPath(d.content, path) === value ? d : { ...d, content: setPath(d.content, path, value) }), `inline-${path}`);
      } else if (e.data?.type === "vb:media") {
        setPicker(e.data.path);
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [canvasSite, page, sel, send, commit]);
  // ---- photos, added sections, looks
  const library = useMemo(() => [...new Set([...uploaded, ...photosIn(doc.content)])], [uploaded, doc.content]);
  const setMedia = (path: string, v: string | string[] | undefined) => commit((d) => ({ ...d, content: setPath(d.content, path, v) }));
  const setLayout = (fn: (l: NonNullable<SiteContent["layout"]>) => SiteContent["layout"]) => commit((d) => ({ ...d, content: { ...d.content, layout: fn(d.content.layout ?? {}) } }));
  const setStyle = (patch: Partial<SiteStyle>, key?: string) => commit((d) => ({ ...d, content: { ...d.content, style: { ...d.content.style, ...patch } } }), key);
  const addBlock = (type: CustomBlock["type"]) => {
    const b = starterBlock(type, docRef.current.content);
    const key: BlockKey = `b:${b.id}`;
    const full = sectionOrder(docRef.current.template, docRef.current.content);
    const at = sel === "hero" ? 0 : sel && full.includes(sel) ? full.indexOf(sel) + 1 : full.length;
    const order = [...full.slice(0, at), key, ...full.slice(at)];
    commit((d) => ({ ...d, content: { ...d.content, blocks: [...(d.content.blocks ?? []), b], layout: { ...d.content.layout, order } } }));
    setAdding(false);
    setPanel("sections");
    setTimeout(() => select(key), 80);
  };
  const updateBlock = (b: CustomBlock) => commit((d) => ({ ...d, content: { ...d.content, blocks: (d.content.blocks ?? []).map((x) => (x.id === b.id ? b : x)) } }), `block-${b.id}`);
  const removeBlock = (key: BlockKey) => {
    const id = key.slice(2);
    commit((d) => ({ ...d, content: { ...d.content, blocks: (d.content.blocks ?? []).filter((x) => x.id !== id), layout: { ...d.content.layout, order: (d.content.layout?.order ?? []).filter((k) => k !== key), hidden: (d.content.layout?.hidden ?? []).filter((k) => k !== key) } } }));
    select(null);
    setToast({ text: "Section deleted.", tone: "good", undo: true });
  };
  const duplicateBlock = (key: BlockKey) => {
    const src = docRef.current.content.blocks?.find((x) => `b:${x.id}` === key);
    if (!src) return;
    const copy = { ...structuredClone(src), id: newId() };
    const nk: BlockKey = `b:${copy.id}`;
    const full = sectionOrder(docRef.current.template, docRef.current.content);
    const at = full.indexOf(key) + 1;
    commit((d) => ({ ...d, content: { ...d.content, blocks: [...(d.content.blocks ?? []), copy], layout: { ...d.content.layout, order: [...full.slice(0, at), nk, ...full.slice(at)] } } }));
    setTimeout(() => select(nk), 80);
  };
  const setHidden = (id: BlockKey, hide: boolean) => setLayout((l) => ({ ...l, hidden: hide ? [...(l.hidden ?? []), id] : (l.hidden ?? []).filter((x) => x !== id) }));
  const setLook = (id: BlockKey, look: SectionLook) => commit((d) => ({ ...d, content: { ...d.content, layout: { ...d.content.layout, looks: { ...d.content.layout?.looks, [id]: look } } } }), `look-${id}`);

  const select = (id: Sel) => {
    setSel(id);
    setPage(null);
    send({ selected: id, page: null, scroll: true });
  };
  const openPage = (slug: string | null) => {
    setPage(slug);
    setSel(null);
    send({ page: slug, selected: null });
  };

  // ---- autosave
  const body = useMemo(() => JSON.stringify({ t: doc.template, p: doc.palette, c: editable(doc.content) }), [doc]);
  useEffect(() => {
    if (body === savedJson.current) return;
    const t = setTimeout(async () => {
      setSave("saving");
      const r = await api<{ site: SiteRow }>(`/api/sites/${initial.id}`, "PATCH", { template: doc.template, palette: doc.palette, content: editable(doc.content) });
      if (r.error) {
        setSave("error");
        setToast({ text: r.error, tone: "bad" });
        return;
      }
      savedJson.current = body;
      setSave("saved");
    }, 900);
    setSave("dirty");
    return () => clearTimeout(t);
  }, [body, doc, initial.id]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (save !== "saved") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  // ---- keyboard
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (e.key === "Escape") select(null);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undo ? 12000 : 4500);
    return () => clearTimeout(t);
  }, [toast]);

  // ---- AI
  const [aiBusy, setAiBusy] = useState(false);
  const askAI = async (instruction: string, section: Sel) => {
    if (!instruction.trim() || aiBusy) return false;
    setAiBusy(true);
    setToast(null);
    const r = await api<{ content: SiteContent; summary: string }>(`/api/sites/${initial.id}/ai`, "POST", { instruction, section, content: editable(doc.content) });
    setAiBusy(false);
    if (r.error) {
      setToast({ text: r.error, tone: "bad", billing: r.needCredits });
      return false;
    }
    const c = r.content;
    commit((d) => ({ ...d, content: { ...d.content, tagline: c.tagline, headline: c.headline, subheadline: c.subheadline, cta: c.cta, about: c.about, highlights: c.highlights, services: c.services, faqs: c.faqs, areas: c.areas, seo: c.seo, layout: { ...d.content.layout, titles: c.layout?.titles } } }));
    setCredits((x) => (x === null ? x : x - aiCost));
    setToast({ text: r.summary || "Done.", tone: "ai", undo: true });
    return true;
  };

  // ---- publish, address, pages
  const publish = async (on: boolean) => {
    const r = await api<{ site: SiteRow; url: string }>(`/api/sites/${initial.id}`, "PATCH", { published: on });
    if (r.error) return setToast({ text: r.error, tone: "bad", billing: r.upgrade });
    setPublished(r.site.published);
    setToast({ text: on ? "Your website is live." : "Your website is offline.", tone: "good" });
  };

  const order = sectionOrder(doc.template, doc.content);
  const c = doc.content;
  const live = published && canPublish;
  const hiddenKeys = order.filter((k) => isHidden(c, k));
  const quick = [
    { done: Boolean(c.media?.logo), title: "Add your logo", hint: "Upload it once. It shows at the top of every page.", action: () => setPicker("media.logo") },
    { done: Boolean(c.media?.hero), title: "Add your main photo", hint: "The big picture people see first.", action: () => setPicker("media.hero") },
    { done: Boolean(c.style?.accent || c.style?.font || doc.palette !== initial.palette || doc.template !== initial.template), title: "Pick your colours and fonts", hint: "One click changes the whole look.", action: () => setPanel("design") },
    { done: Boolean(c.blocks?.length), title: "Add a section", hint: "Prices, photos, a video, how it works…", action: () => setAdding(true) },
    { done: live, title: "Publish your website", hint: canPublish ? "Put it online for everyone to see." : "Upgrade your plan to put it online.", action: () => (canPublish ? publish(true) : router.push("/plans")) },
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#efebe3] text-ink">
      {/* ------------------------------------------------ top bar */}
      <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white px-3">
        <Link href="/dashboard?view=website" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-muted hover:bg-ink/[.05] hover:text-ink" title="Back to dashboard">
          <span aria-hidden>←</span>
          <LogoMark className="size-6" />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-[14px] leading-tight font-bold">{c.name}</p>
          <p className="flex items-center gap-1.5 text-[11.5px] leading-tight text-muted">
            <span className={`size-1.5 rounded-full ${live ? "bg-good" : "bg-faint"}`} />
            {live ? "Live" : "Draft"} · {siteUrl.replace(/^https?:\/\//, "")}
          </p>
        </div>

        <div className="mx-auto flex items-center gap-2">
          <select value={page ?? ""} onChange={(e) => openPage(e.target.value || null)} className="h-9 max-w-[220px] truncate rounded-lg border border-line bg-white px-2 text-[13px] font-semibold outline-none focus:border-accent" aria-label="Page">
            <option value="">Home page</option>
            {pages.map((p) => (
              <option key={p.slug} value={p.slug}>{p.title}</option>
            ))}
          </select>
          <div className="hidden items-center rounded-lg bg-ink/[.05] p-0.5 sm:flex" role="group" aria-label="Device">
            {(["desktop", "tablet", "mobile"] as Device[]).map((d) => (
              <IconBtn key={d} label={d[0].toUpperCase() + d.slice(1)} onClick={() => setDevice(d)} active={device === d}>
                <DeviceIcon d={d} />
              </IconBtn>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <IconBtn label="Undo (⌘Z)" onClick={undo} disabled={!past.length}>↶</IconBtn>
          <IconBtn label="Redo (⌘⇧Z)" onClick={redo} disabled={!future.length}>↷</IconBtn>
          <span className={`hidden w-[86px] text-center text-[12px] font-medium md:block ${save === "error" ? "text-bad" : "text-muted"}`} aria-live="polite">
            {save === "saving" ? "Saving…" : save === "dirty" ? "Editing…" : save === "error" ? "Not saved" : "✓ Saved"}
          </span>
          <a href={`/preview/site/${initial.id}`} target="_blank" rel="noopener" className="hidden h-9 items-center rounded-lg border border-line px-3 text-[13px] font-semibold hover:border-ink/30 md:flex">Preview</a>
          {canPublish ? (
            live ? (
              <div className="flex">
                <a href={siteUrl} target="_blank" rel="noopener" className="flex h-9 items-center rounded-l-lg bg-good px-3 text-[13px] font-bold text-white">View live ↗</a>
                <button onClick={() => confirm("Take your website offline?") && publish(false)} className="h-9 rounded-r-lg border-l border-white/30 bg-good px-2 text-[12px] font-bold text-white/90 hover:text-white" title="Unpublish">⏻</button>
              </div>
            ) : (
              <button onClick={() => publish(true)} className="h-9 rounded-lg bg-accent px-4 text-[13px] font-bold text-white shadow-[0_8px_20px_-10px_rgba(242,100,30,.9)] hover:bg-accent2">Publish</button>
            )
          ) : (
            <Link href="/plans" className="flex h-9 items-center rounded-lg bg-accent px-4 text-[13px] font-bold text-white">Upgrade to publish</Link>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ------------------------------------------------ left rail */}
        <nav className="flex w-[60px] shrink-0 flex-col items-center gap-1 border-r border-line bg-white py-3" aria-label="Panels">
          {(
            [
              ["sections", "Sections", "▤"],
              ["design", "Design", "◐"],
              ["pages", "Pages", "▢"],
              ["settings", "SEO & settings", "⚙"],
            ] as [Panel, string, string][]
          ).map(([id, label, icon]) => (
            <button key={id} onClick={() => setPanel(id)} className={`flex w-12 flex-col items-center gap-0.5 rounded-xl py-2 text-[10.5px] font-semibold transition ${panel === id ? "bg-accent/10 text-accent" : "text-muted hover:bg-ink/[.04] hover:text-ink"}`}>
              <span className="text-[17px] leading-none" aria-hidden>{icon}</span>
              {label.split(" ")[0]}
            </button>
          ))}
        </nav>

        <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-r border-line bg-[#fbfaf7] p-4 lg:block">
          {panel === "sections" && (
            <SectionsPanel
              template={doc.template}
              order={order}
              content={c}
              selected={sel}
              onSelect={select}
              onOrder={(next) => commit((d) => ({ ...d, content: { ...d.content, layout: { ...d.content.layout, order: next } } }))}
              onHide={setHidden}
              onAdd={() => setAdding(true)}
            />
          )}
          {panel === "design" && (
            <DesignPanel
              siteId={initial.id}
              doc={doc}
              onTemplate={(t) => commit((d) => ({ ...d, template: t, palette: TEMPLATES[t].palettes.some((p) => p.id === d.palette) ? d.palette : "a" }))}
              onPalette={(p) => commit((d) => ({ ...d, palette: p, content: { ...d.content, style: { ...d.content.style, accent: undefined } } }))}
              onAccent={(a) => edit({ style: { ...c.style, accent: a } }, "accent")}
              onStyle={setStyle}
              onLogo={() => setPicker("media.logo")}
              onHero={() => setPicker("media.hero")}
              onGallery={() => setPicker("media.gallery")}
            />
          )}
          {panel === "pages" && (
            <PagesPanel
              siteId={initial.id}
              pages={pages}
              current={page}
              onOpen={openPage}
              onPages={setPages}
              onToast={setToast}
            />
          )}
          {panel === "settings" && (
            <SettingsPanel
              siteId={initial.id}
              content={c}
              slug={slug}
              url={siteUrl}
              onEdit={edit}
              onSlug={(s, u) => (setSlug(s), setSiteUrl(u))}
              onToast={setToast}
            />
          )}
        </aside>

        {/* ------------------------------------------------ canvas */}
        <main className="relative flex min-w-0 flex-1 flex-col" style={{ backgroundImage: "radial-gradient(rgb(21 19 15 / .08) 1px, transparent 1px)", backgroundSize: "20px 20px" }}>
          <Viewport device={device}>
            <iframe ref={frame} src={`/preview/site/${initial.id}/studio-canvas`} title="Your website" className="block size-full border-0" />
          </Viewport>
          <CanvasHint />
          <AiBar busy={aiBusy} section={sel} onAsk={(t) => askAI(t, null)} credits={credits} cost={aiCost} />
          {toast && (
            <div className={`absolute top-5 left-1/2 z-30 flex max-w-[min(560px,90%)] -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-3 text-[13.5px] font-medium shadow-[0_20px_50px_-20px_rgba(21,19,15,.6)] ${toast.tone === "bad" ? "bg-bad text-white" : toast.tone === "ai" ? "bg-ink text-white" : "bg-good text-white"}`} role="status">
              {toast.tone === "ai" && <span className="text-accent" aria-hidden>✦</span>}
              <span>{toast.text}</span>
              {toast.billing && <Link href="/dashboard?view=billing" className="shrink-0 underline">Get credits</Link>}
              {toast.undo && (
                <button onClick={() => (undo(), setToast(null))} className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-[12.5px] font-bold hover:bg-white/25">Undo</button>
              )}
              <button onClick={() => setToast(null)} aria-label="Dismiss" className="shrink-0 opacity-70 hover:opacity-100">✕</button>
            </div>
          )}
        </main>
        {picker && (
          <MediaPicker
            key={picker}
            siteId={initial.id}
            path={picker}
            content={c}
            library={library}
            onLibrary={(urls) => setUploaded((u) => [...urls, ...u])}
            onPick={(v) => setMedia(picker, v)}
            onGoogle={(on) => edit({ showPhotos: on })}
            onClose={() => setPicker(null)}
          />
        )}
        {adding && <AddSection hidden={hiddenKeys} labelOf={(k) => labelOf(k, c)} onAdd={addBlock} onRestore={(k) => (setHidden(k, false), setAdding(false), select(k))} onClose={() => setAdding(false)} />}

        {/* ------------------------------------------------ inspector */}
        <aside className={`w-[340px] shrink-0 overflow-y-auto border-l border-line bg-[#fbfaf7] ${sel ? "block" : "hidden xl:block"}`}>
          {sel ? (
            <Inspector
              key={sel}
              id={sel}
              doc={doc}
              hasHighlights={TEMPLATE_SECTIONS[doc.template].includes("highlights")}
              edit={edit}
              setTitle={(id, v) => commit((d) => ({ ...d, content: { ...d.content, layout: { ...d.content.layout, titles: { ...d.content.layout?.titles, [id]: v } } } }), `title-${id}`)}
              removed={removedReviews}
              look={sel === "hero" ? null : lookOf(c, sel)}
              onLook={(l) => sel !== "hero" && setLook(sel, l)}
              hidden={sel !== "hero" && isHidden(c, sel)}
              onHide={(h) => sel !== "hero" && setHidden(sel, h)}
              onBlock={updateBlock}
              onRemove={() => sel.startsWith("b:") && removeBlock(sel as BlockKey)}
              onDuplicate={() => duplicateBlock(sel as BlockKey)}
              onPhoto={setPicker}
              onClose={() => select(null)}
              onAsk={(t) => askAI(t, sel)}
              aiBusy={aiBusy}
            />
          ) : (
            <QuickStart steps={quick} />
          )}
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ panels */

function PanelHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-[17px] font-bold">{title}</h2>
      {sub && <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}

function SectionsPanel({ template, order, content, selected, onSelect, onOrder, onHide, onAdd }: { template: TemplateId; order: BlockKey[]; content: SiteContent; selected: Sel; onSelect: (id: Sel) => void; onOrder: (o: BlockKey[]) => void; onHide: (id: BlockKey, hide: boolean) => void; onAdd: () => void }) {
  const [drag, setDrag] = useState<BlockKey | null>(null);
  const [over, setOver] = useState<BlockKey | null>(null);
  const drop = (target: BlockKey) => {
    if (!drag || drag === target) return;
    const next = order.filter((x) => x !== drag);
    next.splice(next.indexOf(target), 0, drag);
    onOrder(next);
  };
  const move = (id: BlockKey, d: number) => {
    const i = order.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    onOrder(next);
  };
  return (
    <>
      <PanelHead title="Your page" sub={`Top to bottom. Drag to move. ${TEMPLATES[template].name} design.`} />
      <button onClick={onAdd} className="mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[14.5px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(242,100,30,.9)] transition hover:bg-accent2">
        <span className="text-[20px] leading-none" aria-hidden>+</span> Add a section
      </button>
      <ul className="space-y-1.5">
        <Row id="hero" label={SECTION_LABELS.hero.name} active={selected === "hero"} onClick={() => onSelect("hero")} fixed />
        {order.map((id) => {
          const hidden = isHidden(content, id);
          const custom = id.startsWith("b:");
          const title = custom ? content.blocks?.find((b) => `b:${b.id}` === id)?.title : content.layout?.titles?.[id as SectionId];
          return (
            <li
              key={id}
              draggable
              onDragStart={() => setDrag(id)}
              onDragEnd={() => (setDrag(null), setOver(null))}
              onDragOver={(e) => (e.preventDefault(), setOver(id))}
              onDrop={() => (drop(id), setOver(null))}
              className={`group flex items-center gap-1 rounded-xl border bg-white pr-1 transition ${selected === id ? "border-accent shadow-[0_6px_18px_-12px_rgba(242,100,30,.9)]" : "border-line hover:border-ink/25"} ${over === id && drag !== id ? "ring-2 ring-accent/50" : ""} ${drag === id ? "opacity-40" : ""}`}
            >
              <span className="cursor-grab px-2 text-faint active:cursor-grabbing" aria-hidden>⋮⋮</span>
              <button onClick={() => onSelect(id)} className={`min-w-0 flex-1 py-2 text-left ${hidden ? "text-faint line-through" : ""}`}>
                <span className="block truncate text-[13.5px] font-semibold">{labelOf(id, content)}{custom && <span className="ml-1.5 rounded-full bg-accent/10 px-1.5 py-px text-[10px] font-bold text-accent no-underline">NEW</span>}</span>
                {title && <span className="block truncate text-[11.5px] text-muted">{title}</span>}
              </button>
              <span className="hidden group-hover:flex">
                <IconBtn label="Move up" onClick={() => move(id, -1)}>↑</IconBtn>
                <IconBtn label="Move down" onClick={() => move(id, 1)}>↓</IconBtn>
              </span>
              <IconBtn label={hidden ? "Show section" : "Hide section"} onClick={() => onHide(id, !hidden)}>{hidden ? "◌" : "◉"}</IconBtn>
            </li>
          );
        })}
      </ul>
      <div className="mt-5">
        <Hint>Contact details, hours and your rating come from Google and stay in sync automatically. Reviews are always quoted word for word.</Hint>
      </div>
    </>
  );
}

function Row({ label, active, onClick, fixed }: { id: string; label: string; active: boolean; onClick: () => void; fixed?: boolean }) {
  return (
    <li className={`flex items-center rounded-xl border bg-white ${active ? "border-accent" : "border-line hover:border-ink/25"}`}>
      <span className="px-2 text-faint" aria-hidden>{fixed ? "⌂" : "⋮⋮"}</span>
      <button onClick={onClick} className="flex-1 py-2.5 text-left text-[13.5px] font-semibold">{label}</button>
      {fixed && <span className="mr-2 rounded-full bg-cream2 px-2 py-0.5 text-[10.5px] font-semibold text-muted">Always first</span>}
    </li>
  );
}

function DesignPanel({ siteId, doc, onTemplate, onPalette, onAccent, onStyle, onLogo, onHero, onGallery }: { siteId: string; doc: Doc; onTemplate: (t: TemplateId) => void; onPalette: (p: string) => void; onAccent: (a: string | undefined) => void; onStyle: (s: Partial<SiteStyle>) => void; onLogo: () => void; onHero: () => void; onGallery: () => void }) {
  const accent = doc.content.style?.accent;
  const base = paletteOf(doc.template, doc.palette).vars.accent;
  const m = doc.content.media;
  const font = doc.content.style?.font;
  const buttons = doc.content.style?.buttons ?? "pill";
  const [browse, setBrowse] = useState(false);
  const cur = TEMPLATES[doc.template];
  return (
    <>
      <PanelHead title="Design" sub="Change the whole look in one click. Your words stay the same." />

      <Label>Your photos</Label>
      <div className="space-y-2">
        <PhotoButton src={m?.logo} contain label={m?.logo ? "Change logo" : "Add your logo"} onClick={onLogo} />
        <PhotoButton src={m?.hero} label={m?.hero ? "Change main photo" : "Add a main photo"} onClick={onHero} />
        <PhotoButton src={m?.gallery?.[0]} label={m?.gallery?.length ? `Gallery · ${m.gallery.length} photos` : "Add gallery photos"} onClick={onGallery} />
      </div>

      <div className="mt-6">
        <Label>Fonts</Label>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FONTS) as FontPair[]).map((f) => (
            <button key={f} onClick={() => onStyle({ font: font === f ? undefined : f })} className={`rounded-xl border bg-white p-2.5 text-left transition ${font === f ? "border-accent ring-2 ring-accent/20" : "border-line hover:border-ink/25"}`}>
              <span className="block truncate text-[19px] leading-tight font-bold" style={{ fontFamily: FONTS[f].sample }}>Aa Bb</span>
              <span className="mt-0.5 block text-[11.5px] font-semibold text-muted">{FONTS[f].name}</span>
            </button>
          ))}
        </div>
        {font && <button onClick={() => onStyle({ font: undefined })} className="mt-1.5 text-[12px] font-semibold text-muted hover:text-accent">Use the design&rsquo;s fonts</button>}
      </div>

      <div className="mt-6">
        <Label>Button shape</Label>
        <div className="grid grid-cols-3 gap-2">
          {(["pill", "rounded", "square"] as const).map((b) => (
            <button key={b} onClick={() => onStyle({ buttons: b })} className={`grid place-items-center gap-1.5 rounded-xl border bg-white py-2.5 transition ${buttons === b ? "border-accent ring-2 ring-accent/20" : "border-line hover:border-ink/25"}`}>
              <span className="h-6 w-14 bg-accent" style={{ borderRadius: b === "pill" ? 999 : b === "rounded" ? 7 : 0 }} />
              <span className="text-[11.5px] font-semibold capitalize">{b === "pill" ? "Round" : b === "rounded" ? "Soft" : "Square"}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
      <Label>Design</Label>
      <button onClick={() => setBrowse(true)} className="w-full overflow-hidden rounded-2xl border border-line text-left transition hover:border-ink/25">
        <div className="flex h-16 items-end gap-2 p-3" style={{ background: cur.palettes[0].vars.bg }}>
          <span className="text-[22px] leading-none font-bold" style={{ color: cur.palettes[0].vars.ink }}>Aa</span>
          <span className="mb-1 h-2 w-12 rounded-full" style={{ background: cur.palettes[0].vars.accent }} />
          <span className="mb-1 h-2 w-6 rounded-full" style={{ background: cur.palettes[0].vars.deep }} />
        </div>
        <div className="bg-white p-3">
          <p className="text-[14px] font-bold">{cur.name}</p>
          <p className="mt-0.5 text-[12px] leading-snug text-muted">{cur.style}</p>
        </div>
      </button>
      <button onClick={() => setBrowse(true)} className="mt-2 w-full rounded-xl bg-ink py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-ink/85">
        Browse all {TEMPLATE_IDS.length} designs
      </button>
      {isPreset(doc.template) && (
        <div className="mt-4">
          <p className="mb-1.5 text-[12px] font-semibold text-muted">Top bar</p>
          <VariantPicker part="header" template={doc.template} value={doc.content.style?.variants?.header} onChange={(v) => onStyle({ variants: { ...doc.content.style?.variants, header: v } as SiteStyle["variants"] })} />
        </div>
      )}
      {browse && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 backdrop-blur-sm sm:p-8" onClick={() => setBrowse(false)}>
          <div className="w-full max-w-6xl rounded-3xl bg-[#fbfaf7] p-5 shadow-2xl sm:p-7" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold">Pick a design</h2>
                <p className="text-sm text-muted">Each one is your own site, with your words and photos. Switching keeps everything you wrote.</p>
              </div>
              <button onClick={() => setBrowse(false)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-line hover:ring-ink/25">Close</button>
            </div>
            <DesignGallery siteId={siteId} category={doc.content.category} template={doc.template} palette={doc.palette} onPick={(t, p) => { onTemplate(t); onPalette(p); setBrowse(false); }} />
          </div>
        </div>
      )}
      </div>

      <div className="mt-6">
        <Label>Colour palette</Label>
        <div className="grid grid-cols-3 gap-2">
          {TEMPLATES[doc.template].palettes.map((p) => (
            <button key={p.id} onClick={() => onPalette(p.id)} className={`rounded-xl border bg-white p-2 text-center transition ${doc.palette === p.id && !accent ? "border-accent ring-2 ring-accent/20" : "border-line hover:border-ink/25"}`}>
              <span className="mx-auto flex w-fit overflow-hidden rounded-full border border-line">
                {(["bg", "accent", "deep"] as const).map((k) => <span key={k} className="size-5" style={{ background: p.vars[k] }} />)}
              </span>
              <span className="mt-1.5 block text-[12px] font-semibold">{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <Label>Brand colour</Label>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENTS.map((a) => (
            <button key={a} onClick={() => onAccent(a)} aria-label={`Use ${a}`} className={`size-8 rounded-full border-2 transition ${accent === a ? "scale-110 border-ink" : "border-white shadow-[0_0_0_1px_rgba(21,19,15,.12)]"}`} style={{ background: a }} />
          ))}
          <label className="relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-ink/30 text-[13px] text-muted" title="Pick any colour">
            +
            <input type="color" value={accent ?? base} onChange={(e) => onAccent(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
        </div>
        <p className="mt-2 flex items-center justify-between text-[12px] text-muted">
          <span>{accent ? `Custom: ${accent}` : "Using the palette's colour"}</span>
          {accent && <button onClick={() => onAccent(undefined)} className="font-semibold text-ink hover:text-accent">Reset</button>}
        </p>
      </div>
    </>
  );
}

function PagesPanel({ siteId, pages, current, onOpen, onPages, onToast }: { siteId: string; pages: TopicPage[]; current: string | null; onOpen: (s: string | null) => void; onPages: (p: TopicPage[]) => void; onToast: (t: { text: string; tone: "good" | "bad"; billing?: boolean }) => void }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const write = async () => {
    setBusy(true);
    const r = await api<{ site: SiteRow; page: TopicPage }>(`/api/sites/${siteId}/pages`, "POST", { prompt: q });
    setBusy(false);
    if (r.error) return onToast({ text: r.error, tone: "bad", billing: r.needCredits || r.upgrade });
    onPages(r.site.content.pages);
    setQ("");
    onOpen(r.page.slug);
    onToast({ text: `Page written: ${r.page.title}`, tone: "good" });
  };
  const remove = async (slug: string) => {
    if (!confirm("Delete this page? It comes off your website.")) return;
    const r = await api<{ site: SiteRow }>(`/api/sites/${siteId}/pages?slug=${encodeURIComponent(slug)}`, "DELETE");
    if (r.error) return onToast({ text: r.error, tone: "bad" });
    onPages(r.site.content.pages);
    if (current === slug) onOpen(null);
  };
  return (
    <>
      <PanelHead title="Pages" sub="Your home page, plus answer pages written for the questions customers ask AI." />
      <ul className="space-y-1.5">
        <li>
          <button onClick={() => onOpen(null)} className={`flex w-full items-center gap-2 rounded-xl border bg-white px-3 py-2.5 text-left text-[13.5px] font-semibold ${current === null ? "border-accent" : "border-line hover:border-ink/25"}`}>
            <span aria-hidden>⌂</span> Home page
          </button>
        </li>
        {pages.map((p) => (
          <li key={p.slug} className={`group flex items-center rounded-xl border bg-white ${current === p.slug ? "border-accent" : "border-line hover:border-ink/25"}`}>
            <button onClick={() => onOpen(p.slug)} className="min-w-0 flex-1 px-3 py-2.5 text-left">
              <span className="block truncate text-[13.5px] font-semibold">{p.title}</span>
              <span className="block truncate text-[11.5px] text-muted">/{p.slug}</span>
            </button>
            <IconBtn label="Delete page" onClick={() => remove(p.slug)} danger>✕</IconBtn>
          </li>
        ))}
      </ul>
      <div className="mt-5 rounded-2xl border border-line bg-white p-3">
        <Label>Write a new answer page</Label>
        <textarea className={`${input} resize-none`} rows={3} value={q} onChange={(e) => setQ(e.target.value)} placeholder="A question customers ask, e.g. “Who does same-day AC repair in Austin?”" />
        <button onClick={write} disabled={busy || q.trim().length < 8} className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-ink text-[13px] font-bold text-white disabled:opacity-40">
          {busy ? <><Spinner /> Writing the page…</> : "✦ Write it with AI"}
        </button>
        <p className="mt-2 text-[11.5px] leading-snug text-muted">Built from your real reviews and details. Your plan includes some each month; extra pages use credits.</p>
      </div>
    </>
  );
}

function SettingsPanel({ siteId, content, slug, url, onEdit, onSlug, onToast }: { siteId: string; content: SiteContent; slug: string; url: string; onEdit: (p: Partial<SiteContent>, key?: string) => void; onSlug: (s: string, url: string) => void; onToast: (t: { text: string; tone: "good" | "bad" }) => void }) {
  const [addr, setAddr] = useState(slug);
  const [busy, setBusy] = useState(false);
  const host = url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const saveSlug = async () => {
    setBusy(true);
    const r = await api<{ site: SiteRow; url: string }>(`/api/sites/${siteId}`, "PATCH", { slug: addr });
    setBusy(false);
    if (r.error) return onToast({ text: r.error, tone: "bad" });
    onSlug(r.site.slug, r.url);
    onToast({ text: "Address updated.", tone: "good" });
  };
  return (
    <>
      <PanelHead title="SEO & settings" sub="How you show up on Google and in AI answers." />
      <div className="space-y-3">
        <Text label="Page title (Google headline)" value={content.seo.title} max={60} onChange={(v) => onEdit({ seo: { ...content.seo, title: v } }, "seo-title")} />
        <Text label="Description" value={content.seo.description} max={155} rows={3} onChange={(v) => onEdit({ seo: { ...content.seo, description: v } }, "seo-desc")} />
        <div className="rounded-2xl border border-line bg-white p-3">
          <p className="text-[11px] font-semibold tracking-wide text-faint uppercase">Google preview</p>
          <p className="mt-1.5 truncate text-[12px] text-[#4d5156]">{host}</p>
          <p className="truncate text-[16px] leading-snug text-[#1a0dab]">{content.seo.title || content.name}</p>
          <p className="line-clamp-2 text-[12.5px] leading-snug text-[#4d5156]">{content.seo.description}</p>
        </div>
        <Toggle on={content.showPhotos} onChange={(v) => onEdit({ showPhotos: v })} label="Show Google photos" hint="Uses the photos on your Google profile, with credit to who took them." />
        <div className="rounded-2xl border border-line bg-white p-3">
          <Label>Website address</Label>
          <div className="flex items-center gap-1.5">
            <input className={input} value={addr} onChange={(e) => setAddr(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
            <button onClick={saveSlug} disabled={busy || addr === slug} className="h-10 shrink-0 rounded-xl bg-ink px-3 text-[13px] font-semibold text-white disabled:opacity-40">Save</button>
          </div>
          <p className="mt-1.5 truncate text-[11.5px] text-muted">{url}</p>
          <Link href="/dashboard?view=website" className="mt-2 inline-block text-[12.5px] font-semibold text-accent">Use your own domain →</Link>
        </div>
      </div>
    </>
  );
}

/* ================================================================ inspector */

const SUGGEST: Record<string, string[]> = {
  hero: ["Make the headline punchier", "Sound friendlier", "Mention our rating", "Shorter"],
  about: ["Make it warmer", "Shorter", "Sound more premium"],
  highlights: ["Make these more specific", "Shorter"],
  services: ["Clearer descriptions", "Shorter descriptions"],
  faq: ["Add 2 more questions customers ask", "Shorter answers"],
  contact: ["Retitle this section"],
  cta: ["Make it more urgent", "Friendlier"],
  reviews: ["Retitle this section"],
};

function Inspector({ id, doc, hasHighlights, edit, setTitle, removed, look, onLook, hidden, onHide, onBlock, onRemove, onDuplicate, onPhoto, onClose, onAsk, aiBusy }: { id: Exclude<Sel, null>; doc: Doc; hasHighlights: boolean; edit: (p: Partial<SiteContent>, key?: string) => void; setTitle: (id: SectionId, v: string) => void; removed: React.RefObject<SiteContent["reviews"]>; look: SectionLook | null; onLook: (l: SectionLook) => void; hidden: boolean; onHide: (h: boolean) => void; onBlock: (b: CustomBlock) => void; onRemove: () => void; onDuplicate: () => void; onPhoto: (path: string) => void; onClose: () => void; onAsk: (t: string) => Promise<boolean>; aiBusy: boolean }) {
  const c = doc.content;
  const blockIndex = id.startsWith("b:") ? (c.blocks ?? []).findIndex((b) => `b:${b.id}` === id) : -1;
  const block = blockIndex >= 0 ? c.blocks![blockIndex] : null;
  const info = block ? { name: labelOf(id, c), hint: "A section you added. Type on the page or here." } : (SECTION_LABELS[id as SectionId | "hero"] ?? { name: "Section", hint: "" });
  const titled = !block && id !== "hero" && id !== "intro" && id !== "gallery";
  const lookBox = look && (
    <div>
      <p className="mb-2 text-[12px] font-bold tracking-wider text-muted uppercase">Style this section</p>
      <LookControls look={look} template={doc.template} palette={doc.palette} accent={c.style?.accent} onChange={onLook} />
    </div>
  );
  const highlightsEditor = (
    <Pairs title="Reasons" items={c.highlights} max={4} addLabel="Add a reason" empty={{ title: "", body: "" }} fields={[{ key: "title", label: "Title", max: 60 }, { key: "body", label: "Text", max: 300, rows: 3 }]} onChange={(v) => edit({ highlights: v }, "highlights")} />
  );
  return (
    <div className="p-4">
      <div className="mb-4 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-[.12em] text-accent uppercase">Editing</p>
          <h2 className="font-display text-[19px] font-bold">{info.name}</h2>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{info.hint}</p>
        </div>
        <IconBtn label="Close" onClick={onClose}>✕</IconBtn>
      </div>

      {!block && <SectionAI key={id} suggestions={SUGGEST[id] ?? []} onAsk={onAsk} busy={aiBusy} />}

      <div className="mt-5 space-y-4">
        {block && <BlockEditor b={block} onChange={onBlock} onPhoto={(k) => onPhoto(`blocks.${blockIndex}.${k}`)} />}
        {id === "hero" && <PhotoButton src={c.media?.hero} label={c.media?.hero ? "Change main photo" : "Add a main photo"} onClick={() => onPhoto("media.hero")} />}
        {id === "gallery" && <PhotoButton src={c.media?.gallery?.[0]} label={c.media?.gallery?.length ? `Change photos (${c.media.gallery.length})` : "Add your own photos"} onClick={() => onPhoto("media.gallery")} />}
        {titled && <Text label="Section heading" value={c.layout?.titles?.[id as SectionId] ?? ""} max={90} placeholder="The design's own heading" hint="Leave empty to use the design's heading." onChange={(v) => setTitle(id as SectionId, v)} />}

        {id === "hero" && (
          <>
            <Text label="Small line above the headline" value={c.tagline} max={60} onChange={(v) => edit({ tagline: v }, "tagline")} />
            <Text label="Headline" value={c.headline} max={90} rows={2} onChange={(v) => edit({ headline: v }, "headline")} />
            <Text label="Intro" value={c.subheadline} max={300} rows={4} onChange={(v) => edit({ subheadline: v }, "sub")} />
            <Text label="Main button" value={c.cta} max={30} onChange={(v) => edit({ cta: v }, "cta")} hint={c.phone ? `Calls ${c.phone}` : "Opens directions on Google Maps"} />
          </>
        )}
        {id === "about" && (
          <>
            <Paragraphs items={c.about} onChange={(v) => edit({ about: v }, "about")} />
            {!hasHighlights && highlightsEditor}
          </>
        )}
        {id === "highlights" && highlightsEditor}
        {id === "services" && (
          <Pairs title="Services" items={c.services} max={12} addLabel="Add a service" empty={{ name: "", description: "" }} fields={[{ key: "name", label: "Name", max: 80 }, { key: "description", label: "Description", max: 300, rows: 2 }]} onChange={(v) => edit({ services: v }, "services")} />
        )}
        {id === "faq" && (
          <Pairs title="Questions" items={c.faqs} max={12} addLabel="Add a question" empty={{ q: "", a: "" }} fields={[{ key: "q", label: "Question", max: 200, rows: 2 }, { key: "a", label: "Answer", max: 800, rows: 4 }]} onChange={(v) => edit({ faqs: v }, "faqs")} />
        )}
        {id === "reviews" && <ReviewsEditor content={c} removed={removed} onChange={(r) => edit({ reviews: r })} />}
        {id === "contact" && (
          <>
            <Chips label="Areas you serve" items={c.areas} max={10} placeholder="Add a neighborhood or town" onChange={(v) => edit({ areas: v })} />
            <Hint>Address, phone and hours come from your Google profile and update automatically. Change them on Google and your site follows.</Hint>
          </>
        )}
        {id === "cta" && <Text label="Button" value={c.cta} max={30} onChange={(v) => edit({ cta: v }, "cta")} />}
        {id === "gallery" && <Toggle on={c.showPhotos} onChange={(v) => edit({ showPhotos: v })} label="Also show Google photos" hint="Your own photos come first. Google photos fill in after them." />}
        {id === "intro" && <Hint>This strip is built from your details: {isPreset(doc.template) ? "your rating and reviews, your services and areas, or your top review, depending on the layout below" : doc.template === "atelier" ? "your top review, featured large" : doc.template === "clarity" ? "your rating, reviews and services as numbers" : "your services and areas, scrolling"}. Hide it in Sections if you don&rsquo;t want it.</Hint>}
        {!block && isPreset(doc.template) && (
          <div>
            <p className="mb-2 text-[12px] font-bold tracking-wider text-muted uppercase">Layout</p>
            <VariantPicker part={id as VariantPart} template={doc.template} value={c.style?.variants?.[id as VariantPart]} onChange={(v) => edit({ style: { ...c.style, variants: { ...c.style?.variants, [id]: v } } }, `variant-${id}`)} />
          </div>
        )}
        {lookBox}
        {id !== "hero" && (
          <div className="flex gap-2 border-t border-line pt-4">
            {block ? (
              <>
                <button onClick={onDuplicate} className="h-10 flex-1 rounded-xl border border-line bg-white text-[13px] font-semibold hover:border-ink/30">⧉ Duplicate</button>
                <button onClick={() => confirm("Delete this section?") && onRemove()} className="h-10 flex-1 rounded-xl border border-bad/30 bg-white text-[13px] font-semibold text-bad hover:bg-bad/5">🗑 Delete</button>
              </>
            ) : (
              <button onClick={() => onHide(!hidden)} className="h-10 flex-1 rounded-xl border border-line bg-white text-[13px] font-semibold hover:border-ink/30">{hidden ? "◉ Show this section" : "◌ Hide this section"}</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewsEditor({ content, removed, onChange }: { content: SiteContent; removed: React.RefObject<SiteContent["reviews"]>; onChange: (r: SiteContent["reviews"]) => void }) {
  const list = content.reviews;
  const gone = removed.current.filter((r) => !list.some((x) => x.quote === r.quote));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-3">
      <Hint>Reviews are quoted word for word from Google, so they can&rsquo;t be edited. Choose which to show and in what order.</Hint>
      <ul className="space-y-2">
        {list.map((r, i) => (
          <li key={r.quote} className="rounded-xl border border-line bg-white p-3">
            <p className="line-clamp-3 text-[13px] leading-snug">&ldquo;{r.quote}&rdquo;</p>
            <div className="mt-2 flex items-center gap-1">
              <span className="flex-1 text-[12px] text-muted">{"★".repeat(Math.round(r.rating))} {r.author?.split(/\s+/)[0] ?? "Google reviewer"}</span>
              <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</IconBtn>
              <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === list.length - 1}>↓</IconBtn>
              <IconBtn label="Remove from site" danger onClick={() => ((removed.current = [...removed.current, r]), onChange(list.filter((x) => x.quote !== r.quote)))}>✕</IconBtn>
            </div>
          </li>
        ))}
      </ul>
      {gone.length > 0 && (
        <div>
          <Label>Removed this session</Label>
          <ul className="space-y-1.5">
            {gone.map((r) => (
              <li key={r.quote} className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-white/60 p-2.5">
                <span className="line-clamp-1 flex-1 text-[12.5px] text-muted">&ldquo;{r.quote}&rdquo;</span>
                <button onClick={() => onChange([...list, r])} className="shrink-0 text-[12px] font-semibold text-accent">Put back</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function SectionAI({ suggestions, onAsk, busy }: { suggestions: string[]; onAsk: (t: string) => Promise<boolean>; busy: boolean }) {
  const [text, setText] = useState("");
  const go = async (t: string) => {
    if (await onAsk(t)) setText("");
  };
  return (
    <div className="rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/[.07] to-transparent p-3">
      <p className="flex items-center gap-1.5 text-[12px] font-bold text-accent"><span aria-hidden>✦</span> Edit with AI</p>
      <div className="mt-2 flex gap-1.5">
        <input className={`${input} py-2`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go(text)} placeholder="Tell AI what to change here…" disabled={busy} />
        <button onClick={() => go(text)} disabled={busy || !text.trim()} className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-white disabled:opacity-40" aria-label="Ask AI">
          {busy ? <Spinner /> : "↑"}
        </button>
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button key={s} onClick={() => go(s)} disabled={busy} className="rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-ink/75 transition hover:border-accent hover:text-accent disabled:opacity-40">{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function CanvasHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(localStorage.getItem("vb-studio-hint") !== "off"), 0);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="absolute top-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-4 text-[13px] font-medium whitespace-nowrap text-white shadow-[0_14px_40px_-16px_rgba(21,19,15,.8)]">
      <span>👆 <b>Click any words</b> to type · <b>Click any photo</b> to change it</span>
      <button onClick={() => (localStorage.setItem("vb-studio-hint", "off"), setShow(false))} className="rounded-full bg-white/15 px-3 py-1 text-[12px] font-bold hover:bg-white/25">Got it</button>
    </div>
  );
}

/* ================================================================ AI bar */

function AiBar({ busy, section, onAsk, credits, cost }: { busy: boolean; section: Sel; onAsk: (t: string) => Promise<boolean>; credits: number | null; cost: number }) {
  const [text, setText] = useState("");
  const ideas = ["Make the whole site sound friendlier", "Write it for families with kids", "Add a FAQ about parking", "Make it sound more premium"];
  const go = async (t: string) => {
    if (await onAsk(t)) setText("");
  };
  return (
    <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
      <div className={`w-full max-w-[680px] rounded-[22px] border border-white/10 bg-ink p-2 text-white shadow-[0_24px_60px_-20px_rgba(21,19,15,.8)] ${busy ? "vb-glow" : ""}`}>
        <div className="flex items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-[15px]" aria-hidden>{busy ? <Spinner /> : "✦"}</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && go(text)}
            disabled={busy}
            placeholder={busy ? "Rewriting your site…" : "Ask AI to change anything on your site…"}
            className="h-10 min-w-0 flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-white/45"
            aria-label="Ask AI to change your site"
          />
          <span className="hidden text-[11px] text-white/45 sm:block">{cost} credits{credits !== null ? ` · ${credits.toLocaleString("en-US")} left` : ""}</span>
          <button onClick={() => go(text)} disabled={busy || !text.trim()} className="h-10 shrink-0 rounded-xl bg-white px-4 text-[13px] font-bold text-ink disabled:opacity-30">Go</button>
        </div>
        {!busy && !text && !section && (
          <div className="mt-1.5 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {ideas.map((i) => (
              <button key={i} onClick={() => go(i)} className="shrink-0 rounded-full bg-white/[.08] px-3 py-1 text-[12px] text-white/75 transition hover:bg-white/15 hover:text-white">{i}</button>
            ))}
          </div>
        )}
      </div>
      <style>{`@keyframes vbglow{0%,100%{box-shadow:0 0 0 0 rgba(242,100,30,.0),0 24px 60px -20px rgba(21,19,15,.8)}50%{box-shadow:0 0 0 6px rgba(242,100,30,.25),0 24px 60px -20px rgba(21,19,15,.8)}}.vb-glow{animation:vbglow 1.6s ease-in-out infinite}`}</style>
    </div>
  );
}

/**
 * The page at its real width (so a desktop layout is a desktop layout), scaled
 * down to fit the space; phone and tablet sit in a device frame.
 */
function Viewport({ device, children }: { device: Device; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const border = device === "mobile" ? 10 : device === "tablet" ? 8 : 1;
  const w = DEVICE_W[device];
  const scale = size.w ? Math.min(1, (size.w - border * 2) / w) : 1;
  const innerH = Math.max(200, (size.h - border * 2) / scale);
  return (
    <div ref={box} className="flex min-h-0 flex-1 justify-center overflow-hidden p-3 pb-24 sm:p-5 sm:pb-24">
      {size.w > 0 && (
        <div
          className={`relative shrink-0 overflow-hidden bg-white shadow-[0_30px_80px_-40px_rgba(21,19,15,.55)] ${device === "mobile" ? "rounded-[34px] border-ink" : device === "tablet" ? "rounded-[22px] border-ink" : "rounded-xl border-line"}`}
          style={{ width: w * scale + border * 2, height: innerH * scale + border * 2, borderWidth: border, borderStyle: "solid" }}
        >
          <div style={{ width: w, height: innerH, transform: `scale(${scale})`, transformOrigin: "0 0" }}>{children}</div>
        </div>
      )}
    </div>
  );
}

function Spinner() {
  return <span className="inline-block size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden />;
}

function DeviceIcon({ d }: { d: Device }) {
  const p = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (d === "desktop") return <svg {...p}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>;
  if (d === "tablet") return <svg {...p}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M11 18h2" /></svg>;
  return <svg {...p}><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></svg>;
}

/** Swap one part of the page to another layout (library designs only). */
function VariantPicker({ part, template, value, onChange }: { part: VariantPart; template: TemplateId; value?: string; onChange: (v: string | undefined) => void }) {
  if (!isPreset(template)) return null;
  const own = RECIPES[template].v[part] as string;
  const current = value ?? own;
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {VARIANT_OPTIONS[part].map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id === own ? undefined : o.id)}
          className={`rounded-lg border px-2.5 py-2 text-left text-[12.5px] font-semibold transition ${current === o.id ? "border-accent bg-accent/5 ring-2 ring-accent/20" : "border-line bg-white hover:border-ink/25"}`}
        >
          {o.name}
          {o.id === own && <span className="block text-[10.5px] font-medium text-muted">Design&rsquo;s own</span>}
        </button>
      ))}
    </div>
  );
}
