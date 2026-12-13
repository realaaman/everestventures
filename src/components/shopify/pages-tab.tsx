"use client";

import { useEffect, useRef, useState } from "react";
import { api, apiHtml, NeedsInstall } from "./client";
import { Alert, Badge, Button, C, Card, Field, input } from "./ui";

type Icon = "spark" | "leaf" | "shield" | "bolt" | "heart" | "star" | "truck" | "globe" | "clock" | "check";
const ICONS: Icon[] = ["spark", "leaf", "shield", "bolt", "heart", "star", "truck", "globe", "clock", "check"];
const ACCENTS = ["#F2641E", "#1F6FEB", "#0E9F6E", "#7C3AED", "#E11D48", "#14120F"];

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
type Page = { id: string; slug: string; status: "draft" | "published"; accent: string; content: Content; product: { title: string } };
type ListItem = { id: string; slug: string; headline: string; productTitle: string; image: string | null; status: "draft" | "published"; updatedAt: string };
type Product = { id: string; title: string; image: string | null; status: string; price: string; currency: string; words: number };

const errText = (e: unknown) => (e instanceof NeedsInstall ? e.message : e instanceof Error ? e.message : "Something went wrong.");

export function PagesTab() {
  const [view, setView] = useState<{ kind: "list" } | { kind: "new" } | { kind: "edit"; id: string }>({ kind: "list" });
  return view.kind === "list" ? (
    <PageList onNew={() => setView({ kind: "new" })} onEdit={(id) => setView({ kind: "edit", id })} />
  ) : view.kind === "new" ? (
    <NewPage onCancel={() => setView({ kind: "list" })} onCreated={(id) => setView({ kind: "edit", id })} />
  ) : (
    <Editor id={view.id} onBack={() => setView({ kind: "list" })} />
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
          <p style={{ color: C.muted, margin: "4px 0 0" }}>Pick a product. Visibloom writes a fast, 3D-animated page from it, built so Google and AI assistants can recommend it.</p>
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
              <div style={{ color: C.muted, fontSize: 13 }}>{p.productTitle}</div>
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

function NewPage({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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
  }, [q]);

  async function generate() {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      const d = await api<{ page: { id: string } }>("/api/shopify/pages", { method: "POST", body: { productId: picked, notes, accent } });
      onCreated(d.page.id);
    } catch (e) {
      setError(errText(e));
      setBusy(false);
    }
  }

  return (
    <div>
      <Button kind="plain" onClick={onCancel}>
        ← All pages
      </Button>
      <h2 style={{ fontSize: 18, margin: "8px 0 4px" }}>New landing page</h2>
      <p style={{ color: C.muted, marginTop: 0 }}>1. Pick a product. 2. Tell us anything we should know (optional). 3. Generate. Nothing goes live until you publish.</p>

      <Field label="Find a product">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" style={input} />
      </Field>
      {!products && !error && <p>Loading products…</p>}
      {products && !products.length && <p style={{ color: C.muted }}>No products found.</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10, maxHeight: 360, overflowY: "auto", padding: 2 }}>
        {products?.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPicked(p.id)}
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

      <div style={{ marginTop: 16 }}>
        <Field label="Anything we should know?" hint="optional: who it's for, tone, what makes it special">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={500} style={input} placeholder="e.g. For busy parents. Warm, friendly tone. Handmade in small batches." />
        </Field>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Accent colour</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {ACCENTS.map((a) => (
            <button key={a} type="button" aria-label={`Accent ${a}`} aria-pressed={accent === a} onClick={() => setAccent(a)} style={{ width: 30, height: 30, borderRadius: 999, background: a, border: accent === a ? `3px solid ${C.ink}` : "3px solid #fff", boxShadow: `0 0 0 1px ${C.line}`, cursor: "pointer" }} />
          ))}
        </div>
        <Button onClick={generate} disabled={!picked || busy}>
          {busy ? "Writing your page… about 30 seconds" : "Generate landing page"}
        </Button>
        {error && <Alert>{error}</Alert>}
      </div>
    </div>
  );
}

function Editor({ id, onBack }: { id: string; onBack: () => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [base, setBase] = useState("");
  const [html, setHtml] = useState("");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([api<{ page: Page }>(`/api/shopify/pages/${id}`), api<{ base: string }>("/api/shopify/pages")])
      .then(([d, l]) => {
        if (!alive) return;
        setPage(d.page);
        setContent(d.page.content);
        setAccent(d.page.accent);
        setBase(l.base);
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
      apiHtml(`/api/shopify/pages/${id}/preview`, { content, accent })
        .then((h) => alive && setHtml(h))
        .catch(() => {});
    }, 500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id, content, accent]);

  function edit(fn: (c: Content) => Content) {
    dirty.current = true;
    setContent((c) => (c ? fn(structuredClone(c)) : c));
  }

  async function save(status?: "draft" | "published") {
    if (!content) return;
    setBusy(status ?? "save");
    setNote(null);
    try {
      const d = await api<{ page: Page }>(`/api/shopify/pages/${id}`, { method: "PATCH", body: { content, accent, ...(status ? { status } : {}) } });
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
              <button key={a} type="button" aria-label={`Accent ${a}`} aria-pressed={accent === a} onClick={() => setAccent(a)} style={{ width: 26, height: 26, borderRadius: 999, background: a, border: accent === a ? `3px solid ${C.ink}` : "3px solid #fff", boxShadow: `0 0 0 1px ${C.line}`, cursor: "pointer" }} />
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
            <span style={{ color: C.muted, fontSize: 13, alignSelf: "center" }}>Preview. On your store the page shows inside your theme, with live prices and stock.</span>
          </div>
          <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden", background: C.soft, display: "flex", justifyContent: "center" }}>
            <iframe title="Landing page preview" srcDoc={html} sandbox="allow-scripts" style={{ width: device === "phone" ? 390 : "100%", height: "78vh", border: 0, background: "#fff" }} />
          </div>
        </div>
      </div>
    </div>
  );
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
