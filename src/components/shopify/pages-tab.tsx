"use client";

import { useEffect, useRef, useState } from "react";
import { api, apiHtml, apiStream, NeedsInstall } from "./client";
import { Alert, Badge, Button, C, Card, Field, input } from "./ui";

type Icon = "spark" | "leaf" | "shield" | "bolt" | "heart" | "star" | "truck" | "globe" | "clock" | "check";
const ICONS: Icon[] = ["spark", "leaf", "shield", "bolt", "heart", "star", "truck", "globe", "clock", "check"];
const ACCENTS = ["#F2641E", "#1F6FEB", "#0E9F6E", "#7C3AED", "#E11D48", "#14120F"];

type Template = "showcase" | "product" | "advertorial" | "listicle";
const TEMPLATES: { id: Template; name: string; blurb: string }[] = [
  { id: "showcase", name: "3D showcase", blurb: "Bold landing page with a 3D product stage. Great for ads." },
  { id: "product", name: "Product page", blurb: "Gallery, option buttons and buy box. Like a top brand's product page." },
  { id: "advertorial", name: "Advertorial", blurb: "Reads like an article, then leads to the product. Great for cold traffic." },
  { id: "listicle", name: "Listicle", blurb: "“5 reasons why…” numbered list. Great for social ads." },
];
const ANGLES = ["Gift idea", "For beginners", "Premium quality", "Eco-friendly", "Problem → solution", "Everyday use"];

/** A tiny drawing of each design, so merchants can tell them apart at a glance. */
function TemplateSketch({ id, accent }: { id: Template; accent: string }) {
  const bar = (x: number, y: number, w: number, h = 4, fill = "#d9d5cc") => <rect x={x} y={y} width={w} height={h} rx={2} fill={fill} />;
  return (
    <svg viewBox="0 0 120 80" width="100%" aria-hidden="true" style={{ display: "block", background: "#faf8f4", borderRadius: 6 }}>
      {id === "showcase" && (
        <>
          {bar(8, 14, 30, 3, accent)}
          {bar(8, 22, 46, 7, "#14120f")}
          {bar(8, 32, 40, 7, "#14120f")}
          {bar(8, 46, 38)}
          {bar(8, 58, 26, 8, "#14120f")}
          <g transform="rotate(-8 88 40)"><rect x={66} y={16} width={44} height={44} rx={8} fill={accent} opacity={0.85} /></g>
          <rect x={92} y={46} width={20} height={20} rx={5} fill="#fff" stroke="#e5e1d8" />
        </>
      )}
      {id === "product" && (
        <>
          <rect x={8} y={10} width={50} height={50} rx={6} fill={accent} opacity={0.8} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={8 + i * 13} y={64} width={11} height={10} rx={2} fill="#e5e1d8" />)}
          {bar(66, 12, 40, 6, "#14120f")}
          {bar(66, 22, 24, 5)}
          {[0, 1, 2].map((i) => <rect key={i} x={66 + i * 16} y={32} width={14} height={7} rx={3.5} fill="#fff" stroke="#bbb" />)}
          {bar(66, 44, 46, 9, accent)}
          {bar(66, 58, 40)}
          {bar(66, 65, 34)}
        </>
      )}
      {id === "advertorial" && (
        <>
          {bar(30, 8, 60, 5, "#14120f")}
          {bar(38, 16, 44, 3)}
          <rect x={26} y={23} width={68} height={24} rx={4} fill={accent} opacity={0.75} />
          {bar(26, 52, 68)}
          {bar(26, 58, 62)}
          {bar(26, 64, 66)}
          <rect x={26} y={70} width={68} height={8} rx={3} fill="#fff" stroke="#e5e1d8" />
        </>
      )}
      {id === "listicle" && (
        <>
          {bar(24, 7, 72, 5, "#14120f")}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(0 ${16 + i * 21})`}>
              <text x={8} y={13} fontSize={13} fontWeight={800} fill="none" stroke={accent} strokeWidth={0.8}>{`0${i + 1}`}</text>
              {bar(30, 3, 40, 4, "#14120f")}
              {bar(30, 10, 34)}
              <rect x={86} y={0} width={26} height={18} rx={3} fill={accent} opacity={0.6} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

type Content = {
  eyebrow: string;
  headline: string;
  subheadline: string;
  cta: string;
  highlights: { icon: Icon; title: string; body: string }[];
  story: { title: string; body: string };
  specs: { label: string; value: string }[];
  faq: { q: string; a: string }[];
  closing: { title: string; body: string };
  metaDescription: string;
};
type Page = { id: string; slug: string; status: "draft" | "published"; accent: string; template: Template; content: Content; product: { id: string; title: string } };
type ListItem = { id: string; slug: string; headline: string; productTitle: string; image: string | null; template?: Template; status: "draft" | "published"; updatedAt: string };
type Seed = { productId: string; productTitle: string; template: Template; accent: string };
type Stage = "product" | "copy" | "design" | "done";
type Product = { id: string; title: string; image: string | null; status: string; price: string; currency: string; words: number };

const errText = (e: unknown) => (e instanceof NeedsInstall ? e.message : e instanceof Error ? e.message : "Something went wrong.");

export function PagesTab() {
  const [view, setView] = useState<{ kind: "list" } | { kind: "new"; seed?: Seed } | { kind: "edit"; id: string }>({ kind: "list" });
  return view.kind === "list" ? (
    <PageList onNew={() => setView({ kind: "new" })} onEdit={(id) => setView({ kind: "edit", id })} />
  ) : view.kind === "new" ? (
    <NewPage key={view.seed?.productId ?? "new"} seed={view.seed} onCancel={() => setView({ kind: "list" })} onCreated={(id) => setView({ kind: "edit", id })} />
  ) : (
    <Editor key={view.id} id={view.id} onBack={() => setView({ kind: "list" })} onNewAngle={(seed) => setView({ kind: "new", seed })} />
  );
}

function PageList({ onNew, onEdit }: { onNew: () => void; onEdit: (id: string) => void }) {
  const [data, setData] = useState<{ pages: ListItem[]; base: string; used: number; limit: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ pages: ListItem[]; base: string; used: number; limit: number }>("/api/shopify/pages")
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(errText(e)));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 18, margin: 0 }}>AI landing pages</h2>
          <p style={{ color: C.muted, margin: "4px 0 0" }}>Pick a product and a design. Visibloom writes a fast, 3D-animated page in about 30 seconds, built so Google and AI assistants can recommend it.</p>
        </div>
        <Button onClick={onNew}>Create landing page</Button>
      </div>
      {error && <Alert>{error}</Alert>}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <p style={{ color: C.muted, fontSize: 13 }}>
          {data.used} of {data.limit} AI pages written in the last 30 days.
        </p>
      )}
      {data && !data.pages.length && (
        <Card style={{ textAlign: "center", padding: 40 }}>
          <p style={{ fontWeight: 600, margin: "0 0 6px" }}>No landing pages yet</p>
          <p style={{ color: C.muted, margin: "0 0 16px" }}>Your first page takes about 30 seconds.</p>
          <Button onClick={onNew}>Create your first page</Button>
        </Card>
      )}
      <div style={{ display: "grid", gap: 10 }}>
        {data?.pages.map((p) => (
          <Card key={p.id} style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <div style={{ width: 56, height: 56, borderRadius: 8, background: C.soft, overflow: "hidden", flex: "0 0 auto" }}>
              {p.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image} alt="" width={56} height={56} style={{ objectFit: "cover", width: "100%", height: "100%" }} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.headline}</div>
              <div style={{ color: C.muted, fontSize: 13 }}>
                {p.productTitle}
                {p.template ? ` · ${TEMPLATES.find((t) => t.id === p.template)?.name ?? ""}` : ""}
              </div>
            </div>
            <Badge tone={p.status === "published" ? "good" : "neutral"}>{p.status === "published" ? "Live" : "Draft"}</Badge>
            {p.status === "published" && (
              <a href={`${data.base}${p.slug}`} target="_blank" rel="noreferrer" style={{ color: C.ink, fontSize: 14, fontWeight: 600 }}>
                View
              </a>
            )}
            <Button kind="secondary" small onClick={() => onEdit(p.id)}>
              Edit
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

const STAGES: { id: Stage; label: string }[] = [
  { id: "product", label: "Reading your product: photos, options, prices" },
  { id: "copy", label: "Writing the copy from your product’s real details" },
  { id: "design", label: "Designing the page and adding Google + AI markup" },
  { id: "done", label: "Ready to edit" },
];

function NewPage({ seed, onCancel, onCreated }: { seed?: Seed; onCancel: () => void; onCreated: (id: string) => void }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [q, setQ] = useState("");
  const [link, setLink] = useState("");
  const [picked, setPicked] = useState<string | null>(seed?.productId ?? null);
  const [template, setTemplate] = useState<Template>(seed?.template ?? "showcase");
  const [notes, setNotes] = useState("");
  const [accent, setAccent] = useState(seed?.accent ?? ACCENTS[0]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [building, setBuilding] = useState<{ title: string; image: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (seed) return;
    let alive = true;
    const t = setTimeout(() => {
      api<{ products: Product[] }>(`/api/shopify/products?q=${encodeURIComponent(q)}`)
        .then((d) => alive && setProducts(d.products))
        .catch((e) => alive && setError(errText(e)));
    }, q ? 350 : 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, seed]);

  const linkOk = /\/products\/[a-z0-9-]+/i.test(link);
  const ready = !!picked || linkOk;

  async function generate() {
    if (!ready) return;
    setStage("product");
    setError(null);
    try {
      const last = await apiStream<{ stage?: Stage; error?: string; page?: { id: string }; product?: { title: string; image: string | null } }>(
        "/api/shopify/pages",
        { ...(linkOk && !picked ? { productUrl: link } : { productId: picked }), notes, accent, template },
        (e) => {
          if (e.stage) setStage(e.stage);
          if (e.product) setBuilding(e.product);
        },
      );
      if (last.page) onCreated(last.page.id);
    } catch (e) {
      setError(errText(e));
      setStage(null);
    }
  }

  if (stage) {
    const at = STAGES.findIndex((x) => x.id === stage);
    return (
      <Card style={{ maxWidth: 560, margin: "24px auto", padding: 28 }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 18 }}>
          <div style={{ width: 56, height: 56, borderRadius: 10, background: C.soft, overflow: "hidden", flex: "0 0 auto" }}>
            {building?.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={building.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            )}
          </div>
          <div>
            <div style={{ fontWeight: 700 }}>Building your {TEMPLATES.find((t) => t.id === template)?.name.toLowerCase()}</div>
            <div style={{ color: C.muted, fontSize: 13 }}>{building?.title ?? seed?.productTitle ?? "Finding your product…"}</div>
          </div>
        </div>
        <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
          {STAGES.map((x, i) => {
            const state = i < at ? "done" : i === at ? "now" : "todo";
            return (
              <li key={x.id} style={{ display: "flex", gap: 10, alignItems: "center", color: state === "todo" ? C.muted : C.ink }}>
                <span
                  aria-hidden="true"
                  style={{ width: 22, height: 22, borderRadius: 999, display: "grid", placeItems: "center", fontSize: 12, color: "#fff", background: state === "done" ? C.good : state === "now" ? C.ink : C.line, animation: state === "now" ? "vb-pulse 1.2s ease-in-out infinite" : undefined }}
                >
                  {state === "done" ? "✓" : i + 1}
                </span>
                <span style={{ fontWeight: state === "now" ? 600 : 400 }}>{x.label}</span>
              </li>
            );
          })}
        </ol>
        <style>{"@keyframes vb-pulse{0%,100%{opacity:1}50%{opacity:.45}}"}</style>
      </Card>
    );
  }

  return (
    <div>
      <Button kind="plain" onClick={onCancel}>
        ← All pages
      </Button>
      <h2 style={{ fontSize: 18, margin: "8px 0 4px" }}>{seed ? "Test a new angle" : "New page"}</h2>
      <p style={{ color: C.muted, marginTop: 0 }}>
        {seed ? `A second page for ${seed.productTitle}, so you can run both in ads and keep the winner.` : "Pick a design and a product. Nothing goes live until you publish."}
      </p>

      <div style={{ fontSize: 14, fontWeight: 600, margin: "16px 0 8px" }}>1. Choose a design</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10 }}>
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={template === t.id}
            onClick={() => setTemplate(t.id)}
            style={{ textAlign: "left", background: "#fff", border: `2px solid ${template === t.id ? C.ink : C.line}`, borderRadius: 12, padding: 10, cursor: "pointer", font: "inherit" }}
          >
            <TemplateSketch id={t.id} accent={accent} />
            <div style={{ fontWeight: 600, fontSize: 14, marginTop: 8 }}>{t.name}</div>
            <div style={{ color: C.muted, fontSize: 12, lineHeight: 1.35 }}>{t.blurb}</div>
          </button>
        ))}
      </div>

      {!seed && (
        <>
          <div style={{ fontSize: 14, fontWeight: 600, margin: "20px 0 8px" }}>2. Choose a product</div>
          <Field label="Paste a link to one of your products" hint="e.g. https://yourstore.com/products/blue-bottle">
            <input
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                if (e.target.value) setPicked(null);
              }}
              placeholder="https://…/products/…"
              style={input}
            />
          </Field>
          {link && !linkOk && <p style={{ color: C.bad, fontSize: 13, marginTop: -6 }}>That doesn’t look like a product link. It should contain /products/.</p>}
          <Field label="…or find it by name">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your products" style={input} />
          </Field>
          {!products && !error && <p>Loading products…</p>}
          {products && !products.length && <p style={{ color: C.muted }}>No products found.</p>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10, maxHeight: 320, overflowY: "auto", padding: 2 }}>
            {products?.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPicked(p.id);
                  setLink("");
                }}
                aria-pressed={picked === p.id}
                style={{ textAlign: "left", background: "#fff", border: `2px solid ${picked === p.id ? C.ink : C.line}`, borderRadius: 10, padding: 8, cursor: "pointer", font: "inherit" }}
              >
                <div style={{ aspectRatio: "1", background: C.soft, borderRadius: 6, overflow: "hidden", marginBottom: 6 }}>
                  {p.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  )}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>{p.title}</div>
                <div style={{ fontSize: 12, color: C.muted }}>
                  {p.status !== "ACTIVE" ? `${p.status.toLowerCase()} · ` : ""}
                  {p.words < 30 ? "short description" : `${p.words} words`}
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <div style={{ marginTop: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{seed ? "2" : "3"}. Angle and style (optional)</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          {ANGLES.map((a) => (
            <Button key={a} kind="secondary" small onClick={() => setNotes((n) => (n.includes(a) ? n : `${n ? `${n}. ` : ""}${a}`).slice(0, 500))}>
              + {a}
            </Button>
          ))}
        </div>
        <Field label="Who it’s for, tone, what makes it special">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={500} style={input} placeholder="e.g. For busy parents. Warm, friendly tone. Handmade in small batches." />
        </Field>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Accent colour</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {ACCENTS.map((a) => (
            <button key={a} type="button" aria-label={`Accent ${a}`} aria-pressed={accent === a} onClick={() => setAccent(a)} style={{ width: 30, height: 30, borderRadius: 999, background: a, border: accent === a ? `3px solid ${C.ink}` : "3px solid #fff", boxShadow: `0 0 0 1px ${C.line}`, cursor: "pointer" }} />
          ))}
        </div>
        <Button onClick={generate} disabled={!ready}>
          Generate page
        </Button>
        {!ready && <span style={{ color: C.muted, fontSize: 13, marginLeft: 10 }}>Pick a product or paste its link first.</span>}
        {error && <Alert>{error}</Alert>}
      </div>
    </div>
  );
}

function Editor({ id, onBack, onNewAngle }: { id: string; onBack: () => void; onNewAngle: (seed: Seed) => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [template, setTemplate] = useState<Template>("showcase");
  const [base, setBase] = useState("");
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [pick, setPick] = useState<{ path: string; text: string } | null>(null);
  const [ask, setAsk] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [edits, setEdits] = useState<{ used: number; limit: number } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const burst = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [html, setHtml] = useState("");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([api<{ page: Page }>(`/api/shopify/pages/${id}`), api<{ base: string; edits: number; editLimit: number }>("/api/shopify/pages")])
      .then(([d, l]) => {
        if (!alive) return;
        setPage(d.page);
        setContent(d.page.content);
        setAccent(d.page.accent);
        setTemplate(d.page.template ?? "showcase");
        setBase(l.base);
        setEdits({ used: l.edits, limit: l.editLimit });
      })
      .catch((e) => alive && setNote({ tone: "bad", text: errText(e) }));
    return () => {
      alive = false;
    };
  }, [id]);

  // Live preview of unsaved edits (debounced).
  useEffect(() => {
    if (!content) return;
    let alive = true;
    const t = setTimeout(() => {
      apiHtml(`/api/shopify/pages/${id}/preview`, { content, accent, template, editable: true })
        .then((h) => alive && setHtml(h))
        .catch(() => {});
    }, 500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id, content, accent, template]);

  // Clicks in the preview pick a piece of text to rewrite.
  useEffect(() => {
    function onMsg(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as { type?: string; path?: unknown; text?: unknown };
      if (d?.type === "vb-pick" && typeof d.path === "string" && /^[a-zA-Z.0-9]{1,40}$/.test(d.path)) setPick({ path: d.path, text: typeof d.text === "string" ? d.text.slice(0, 900) : "" });
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  /** Remember the current state for undo. Typing in one burst counts as one step. */
  function remember(force = false) {
    if (!content) return;
    const inBurst = burst.current !== null;
    if (burst.current) clearTimeout(burst.current);
    burst.current = setTimeout(() => (burst.current = null), 1500);
    if (inBurst && !force) return;
    setPast((p) => [...p.slice(-49), { content, accent, template }]);
    setFuture([]);
  }

  function edit(fn: (c: Content) => Content) {
    remember();
    dirty.current = true;
    setContent((c) => (c ? fn(structuredClone(c)) : c));
  }

  function restore(to: Snapshot, from: "undo" | "redo") {
    if (!content) return;
    const here = { content, accent, template };
    if (from === "undo") {
      setPast((p) => p.slice(0, -1));
      setFuture((f) => [here, ...f]);
    } else {
      setFuture((f) => f.slice(1));
      setPast((p) => [...p, here]);
    }
    dirty.current = true;
    if (burst.current) clearTimeout(burst.current);
    burst.current = null;
    setContent(to.content);
    setAccent(to.accent);
    setTemplate(to.template);
  }

  function changeTemplate(t: Template) {
    if (t === template) return;
    remember(true);
    dirty.current = true;
    setTemplate(t);
  }

  async function askAi(instruction: string, mode: "field" | "page") {
    if (!content || !instruction.trim()) return;
    setAiBusy(true);
    setNote(null);
    try {
      const d = await api<{ content: Content }>(`/api/shopify/pages/${id}/ai`, { method: "POST", body: { mode, path: pick?.path, instruction, content, template } });
      remember(true);
      dirty.current = true;
      setContent(d.content);
      setAsk("");
      setEdits((e) => (e ? { ...e, used: e.used + 1 } : e));
      if (mode === "field" && pick) setPick({ ...pick, text: fieldText(d.content, pick.path) });
      setNote({ tone: "good", text: "Done. Check the preview, then Save. Undo brings back the old text." });
    } catch (e) {
      setNote({ tone: "bad", text: errText(e) });
    } finally {
      setAiBusy(false);
    }
  }

  async function save(status?: "draft" | "published") {
    if (!content) return;
    setBusy(status ?? "save");
    setNote(null);
    try {
      const d = await api<{ page: Page }>(`/api/shopify/pages/${id}`, { method: "PATCH", body: { content, accent, template, ...(status ? { status } : {}) } });
      setPage(d.page);
      dirty.current = false;
      setNote({ tone: "good", text: status === "published" ? "Published. Your page is live on your store." : status === "draft" ? "Unpublished. The page is a draft again." : "Saved." });
    } catch (e) {
      setNote({ tone: "bad", text: errText(e) });
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this landing page? If it's live, it comes off your store.")) return;
    setBusy("delete");
    try {
      await api(`/api/shopify/pages/${id}`, { method: "DELETE" });
      onBack();
    } catch (e) {
      setNote({ tone: "bad", text: errText(e) });
      setBusy(null);
    }
  }

  if (!page || !content) return <div><Button kind="plain" onClick={onBack}>← All pages</Button>{note ? <Alert>{note.text}</Alert> : <p>Loading…</p>}</div>;
  const live = page.status === "published";
  const url = `${base}${page.slug}`;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Button kind="plain" onClick={onBack}>
          ← All pages
        </Button>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Button kind="secondary" small onClick={() => past.length && restore(past[past.length - 1], "undo")} disabled={!past.length || aiBusy}>
            ↶ Undo
          </Button>
          <Button kind="secondary" small onClick={() => future.length && restore(future[0], "redo")} disabled={!future.length || aiBusy}>
            ↷ Redo
          </Button>
          <Button kind="secondary" small onClick={() => onNewAngle({ productId: page.product.id, productTitle: page.product.title, template, accent })}>
            Test a new angle
          </Button>
          <Badge tone={live ? "good" : "neutral"}>{live ? "Live" : "Draft"}</Badge>
          {live && (
            <a href={url} target="_blank" rel="noreferrer" style={{ color: C.ink, fontWeight: 600, fontSize: 14 }}>
              View on store
            </a>
          )}
          <Button kind="secondary" onClick={() => save()} disabled={!!busy}>
            {busy === "save" ? "Saving…" : "Save"}
          </Button>
          {live ? (
            <Button kind="secondary" onClick={() => save("draft")} disabled={!!busy}>
              {busy === "draft" ? "Unpublishing…" : "Unpublish"}
            </Button>
          ) : (
            <Button onClick={() => save("published")} disabled={!!busy}>
              {busy === "published" ? "Publishing…" : "Publish"}
            </Button>
          )}
        </div>
      </div>
      {note && <Alert tone={note.tone}>{note.text}</Alert>}

      <div style={{ display: "grid", gridTemplateColumns: "minmax(280px, 380px) 1fr", gap: 16, marginTop: 12, alignItems: "start" }}>
        <Card style={{ maxHeight: "78vh", overflowY: "auto" }}>
          <div style={{ background: "#fff7f2", border: "1px solid #f8d3bd", borderRadius: 10, padding: 12, marginBottom: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>✨ Edit with AI</div>
            {pick ? (
              <div style={{ fontSize: 13, marginBottom: 8 }}>
                <span style={{ color: C.muted }}>Selected: </span>“{pick.text.length > 90 ? `${pick.text.slice(0, 90)}…` : pick.text || "(empty)"}”
                <Button kind="plain" small onClick={() => { setPick(null); frame.current?.contentWindow?.postMessage({ type: "vb-unpick" }, "*"); }}>
                  clear
                </Button>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>Click any text in the preview to rewrite just that, or ask for a change to the whole page.</div>
            )}
            {pick && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                {["Shorter", "Punchier", "Simpler words", "More premium", "More playful"].map((q) => (
                  <Button key={q} kind="secondary" small disabled={aiBusy} onClick={() => askAi(q, "field")}>
                    {q}
                  </Button>
                ))}
              </div>
            )}
            <textarea
              value={ask}
              onChange={(e) => setAsk(e.target.value)}
              rows={2}
              maxLength={500}
              style={{ ...input, marginTop: 0 }}
              placeholder={pick ? "e.g. Mention it keeps drinks cold for 24 hours" : "e.g. Make the whole page warmer and add a question about sizing"}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void askAi(ask, pick ? "field" : "page");
                }
              }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 8 }}>
              <Button small onClick={() => askAi(ask, pick ? "field" : "page")} disabled={aiBusy || !ask.trim()}>
                {aiBusy ? "Writing…" : pick ? "Rewrite selected text" : "Change the page"}
              </Button>
              {edits && <span style={{ color: C.muted, fontSize: 12 }}>{edits.used}/{edits.limit} AI edits this month</span>}
            </div>
          </div>

          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Design</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 14 }}>
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={template === t.id}
                onClick={() => changeTemplate(t.id)}
                style={{ textAlign: "left", background: "#fff", border: `2px solid ${template === t.id ? C.ink : C.line}`, borderRadius: 8, padding: 6, cursor: "pointer", font: "inherit", fontSize: 12, fontWeight: 600 }}
              >
                <TemplateSketch id={t.id} accent={accent} />
                <div style={{ marginTop: 4 }}>{t.name}</div>
              </button>
            ))}
          </div>

          <Field label="Small text above the headline">
            <input value={content.eyebrow} maxLength={60} onChange={(e) => edit((c) => ({ ...c, eyebrow: e.target.value }))} style={input} />
          </Field>
          <Field label="Headline" hint={`${content.headline.length}/90`}>
            <textarea value={content.headline} maxLength={90} rows={2} onChange={(e) => edit((c) => ({ ...c, headline: e.target.value }))} style={input} />
          </Field>
          <Field label="Subheadline">
            <textarea value={content.subheadline} maxLength={240} rows={3} onChange={(e) => edit((c) => ({ ...c, subheadline: e.target.value }))} style={input} />
          </Field>
          <Field label="Button text">
            <input value={content.cta} maxLength={30} onChange={(e) => edit((c) => ({ ...c, cta: e.target.value }))} style={input} />
          </Field>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Accent colour</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {ACCENTS.map((a) => (
              <button key={a} type="button" aria-label={`Accent ${a}`} aria-pressed={accent === a} onClick={() => { remember(true); setAccent(a); }} style={{ width: 26, height: 26, borderRadius: 999, background: a, border: accent === a ? `3px solid ${C.ink}` : "3px solid #fff", boxShadow: `0 0 0 1px ${C.line}`, cursor: "pointer" }} />
            ))}
          </div>

          <Section title="Highlights" onAdd={content.highlights.length < 6 ? () => edit((c) => ({ ...c, highlights: [...c.highlights, { icon: "spark", title: "", body: "" }] })) : undefined}>
            {content.highlights.map((h, i) => (
              <Repeat key={i} onRemove={() => edit((c) => ({ ...c, highlights: c.highlights.filter((_, j) => j !== i) }))}>
                <select value={h.icon} onChange={(e) => edit((c) => ((c.highlights[i].icon = e.target.value as Icon), c))} style={{ ...input, marginTop: 0, marginBottom: 6 }} aria-label="Icon">
                  {ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
                <input value={h.title} placeholder="Title" maxLength={60} onChange={(e) => edit((c) => ((c.highlights[i].title = e.target.value), c))} style={{ ...input, marginTop: 0, marginBottom: 6 }} />
                <textarea value={h.body} placeholder="One sentence" maxLength={220} rows={2} onChange={(e) => edit((c) => ((c.highlights[i].body = e.target.value), c))} style={{ ...input, marginTop: 0 }} />
              </Repeat>
            ))}
          </Section>

          <Section title="Story">
            <input value={content.story.title} placeholder="Title" maxLength={90} onChange={(e) => edit((c) => ((c.story.title = e.target.value), c))} style={{ ...input, marginBottom: 6 }} />
            <textarea value={content.story.body} placeholder="A short paragraph" maxLength={900} rows={4} onChange={(e) => edit((c) => ((c.story.body = e.target.value), c))} style={{ ...input, marginTop: 0 }} />
          </Section>

          <Section title="Details" onAdd={content.specs.length < 12 ? () => edit((c) => ({ ...c, specs: [...c.specs, { label: "", value: "" }] })) : undefined}>
            {content.specs.map((s, i) => (
              <Repeat key={i} onRemove={() => edit((c) => ({ ...c, specs: c.specs.filter((_, j) => j !== i) }))}>
                <input value={s.label} placeholder="Label, e.g. Material" maxLength={40} onChange={(e) => edit((c) => ((c.specs[i].label = e.target.value), c))} style={{ ...input, marginTop: 0, marginBottom: 6 }} />
                <input value={s.value} placeholder="Value" maxLength={120} onChange={(e) => edit((c) => ((c.specs[i].value = e.target.value), c))} style={{ ...input, marginTop: 0 }} />
              </Repeat>
            ))}
          </Section>

          <Section title="FAQ" onAdd={content.faq.length < 8 ? () => edit((c) => ({ ...c, faq: [...c.faq, { q: "", a: "" }] })) : undefined}>
            {content.faq.map((f, i) => (
              <Repeat key={i} onRemove={() => edit((c) => ({ ...c, faq: c.faq.filter((_, j) => j !== i) }))}>
                <input value={f.q} placeholder="Question" maxLength={160} onChange={(e) => edit((c) => ((c.faq[i].q = e.target.value), c))} style={{ ...input, marginTop: 0, marginBottom: 6 }} />
                <textarea value={f.a} placeholder="Answer" maxLength={600} rows={3} onChange={(e) => edit((c) => ((c.faq[i].a = e.target.value), c))} style={{ ...input, marginTop: 0 }} />
              </Repeat>
            ))}
          </Section>

          <Section title="Closing">
            <input value={content.closing.title} placeholder="Title" maxLength={90} onChange={(e) => edit((c) => ((c.closing.title = e.target.value), c))} style={{ ...input, marginBottom: 6 }} />
            <input value={content.closing.body} placeholder="One sentence" maxLength={240} onChange={(e) => edit((c) => ((c.closing.body = e.target.value), c))} style={{ ...input, marginTop: 0 }} />
          </Section>

          <Field label="Search snippet" hint={`${content.metaDescription.length}/160 · used by Google and AI`}>
            <textarea value={content.metaDescription} maxLength={160} rows={3} onChange={(e) => edit((c) => ({ ...c, metaDescription: e.target.value }))} style={input} />
          </Field>

          <Button kind="danger" small onClick={remove} disabled={!!busy}>
            Delete page
          </Button>
        </Card>

        <div>
          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <Button kind={device === "desktop" ? "primary" : "secondary"} small onClick={() => setDevice("desktop")}>
              Desktop
            </Button>
            <Button kind={device === "phone" ? "primary" : "secondary"} small onClick={() => setDevice("phone")}>
              Phone
            </Button>
            <span style={{ color: C.muted, fontSize: 13, alignSelf: "center" }}>Click any text to edit it with AI. On your store the page shows inside your theme, with live prices and stock.</span>
          </div>
          <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden", background: C.soft, display: "flex", justifyContent: "center" }}>
            <iframe ref={frame} name="vb-preview" title="Landing page preview" srcDoc={html} sandbox="allow-scripts" style={{ width: device === "phone" ? 390 : "100%", height: "78vh", border: 0, background: "#fff" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

type Snapshot = { content: Content; accent: string; template: Template };

function fieldText(c: Content, path: string): string {
  let cur: unknown = c;
  for (const k of path.split(".")) cur = cur && typeof cur === "object" ? (cur as Record<string, unknown>)[k] : undefined;
  return typeof cur === "string" ? cur : "";
}

function Section({ title, onAdd, children }: { title: string; onAdd?: () => void; children: React.ReactNode }) {
  return (
    <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 12, marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 14 }}>{title}</span>
        {onAdd && (
          <Button kind="secondary" small onClick={onAdd}>
            + Add
          </Button>
        )}
      </div>
      {children}
    </div>
  );
}

function Repeat({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  return (
    <div style={{ background: C.soft, borderRadius: 8, padding: 10, marginBottom: 8 }}>
      {children}
      <div style={{ textAlign: "right", marginTop: 4 }}>
        <Button kind="plain" small onClick={onRemove}>
          Remove
        </Button>
      </div>
    </div>
  );
}
