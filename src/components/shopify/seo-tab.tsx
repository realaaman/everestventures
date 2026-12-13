"use client";

import { useEffect, useState } from "react";
import { api, NeedsInstall } from "./client";
import { Alert, Badge, Button, C, Card, Field, input, scoreTone } from "./ui";

type Issue = { id: string; label: string; weight: number };
type Product = { id: string; title: string; image: string | null; status: string; seoTitle: string; seoDescription: string; seoScore: number; issues: Issue[] };
type Fix = { title: string; description: string; why: string; current: { title: string; description: string } };

const errText = (e: unknown) => (e instanceof NeedsInstall ? e.message : e instanceof Error ? e.message : "Something went wrong.");

export function SeoTab() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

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
  }, [q, reload]);

  const avg = products?.length ? Math.round(products.reduce((n, p) => n + p.seoScore, 0) / products.length) : null;
  const sorted = products ? [...products].sort((a, b) => a.seoScore - b.seoScore) : null;

  return (
    <div>
      <h2 style={{ fontSize: 18, margin: 0 }}>AI SEO</h2>
      <p style={{ color: C.muted, margin: "4px 0 12px" }}>
        Search engines and AI assistants read your product titles, descriptions and image text to decide what to show. Fix the weakest products first. You approve every change, and you can undo it.
      </p>
      {avg !== null && (
        <Card style={{ display: "flex", gap: 20, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>
              {avg}
              <span style={{ fontSize: 15, color: C.muted }}>/100</span>
            </div>
            <div style={{ color: C.muted, fontSize: 13 }}>Average product SEO score</div>
          </div>
          <div style={{ color: C.muted, fontSize: 14 }}>
            {products!.filter((p) => p.seoScore < 50).length} products need work · {products!.filter((p) => p.seoScore >= 80).length} in good shape
          </div>
        </Card>
      )}
      <StoreAudit />
      {sorted && sorted.some((p) => p.issues.some((i) => i.id.startsWith("seo-"))) && <BulkFix products={sorted} onDone={() => setReload((n) => n + 1)} />}
      <Field label="Find a product">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" style={input} />
      </Field>
      {error && <Alert>{error}</Alert>}
      {!products && !error && <p>Loading products…</p>}
      {sorted && !sorted.length && <p style={{ color: C.muted }}>No products found.</p>}
      <div style={{ display: "grid", gap: 10 }}>
        {sorted?.map((p) => (
          <Card key={p.id}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ width: 44, height: 44, borderRadius: 8, background: C.soft, overflow: "hidden", flex: "0 0 auto" }}>
                {p.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{p.title}</div>
                <div style={{ color: C.muted, fontSize: 13 }}>{p.issues.length ? `${p.issues.length} issue${p.issues.length > 1 ? "s" : ""}` : "No issues found"}</div>
              </div>
              <Badge tone={scoreTone(p.seoScore)}>{p.seoScore}/100</Badge>
              <Button kind={open === p.id ? "secondary" : "primary"} small onClick={() => setOpen(open === p.id ? null : p.id)}>
                {open === p.id ? "Close" : "Fix with AI"}
              </Button>
            </div>
            {p.issues.length > 0 && (
              <ul style={{ margin: "10px 0 0", paddingLeft: 18, color: C.muted, fontSize: 13 }}>
                {p.issues.map((i) => (
                  <li key={i.id}>{i.label}</li>
                ))}
              </ul>
            )}
            {open === p.id && <FixPanel product={p} onDone={() => setReload((n) => n + 1)} />}
          </Card>
        ))}
      </div>
    </div>
  );
}

function FixPanel({ product, onDone }: { product: Product; onDone: () => void }) {
  const [fix, setFix] = useState<Fix | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState<string | null>("suggest");
  const [note, setNote] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    let alive = true;
    api<{ suggestion: { title: string; description: string; why: string }; current: { title: string; description: string } }>("/api/shopify/seo", {
      method: "POST",
      body: { action: "suggest", productId: product.id },
    })
      .then((d) => {
        if (!alive) return;
        setFix({ ...d.suggestion, current: d.current });
        setTitle(d.suggestion.title);
        setDescription(d.suggestion.description);
        setBusy(null);
      })
      .catch((e) => {
        if (!alive) return;
        setNote({ tone: "bad", text: errText(e) });
        setBusy(null);
      });
    return () => {
      alive = false;
    };
  }, [product.id]);

  async function run(action: "apply" | "undo") {
    setBusy(action);
    setNote(null);
    try {
      await api("/api/shopify/seo", { method: "POST", body: { action, productId: product.id, title, description } });
      setApplied(action === "apply");
      setNote({ tone: "good", text: action === "apply" ? "Saved to your store." : "Undone. Your previous text is back." });
      onDone();
    } catch (e) {
      setNote({ tone: "bad", text: errText(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ marginTop: 12, borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>
      {busy === "suggest" && <p>Writing suggestions…</p>}
      {fix && (
        <>
          {fix.why && <p style={{ color: C.muted, fontSize: 13, marginTop: 0 }}>{fix.why}</p>}
          <Field label="Search title" hint={`${title.length}/70 · now: ${fix.current.title || "none"}`}>
            <input value={title} maxLength={70} onChange={(e) => setTitle(e.target.value)} style={input} />
          </Field>
          <Field label="Meta description" hint={`${description.length}/160 · now: ${fix.current.description ? `${fix.current.description.slice(0, 60)}…` : "none"}`}>
            <textarea value={description} maxLength={160} rows={3} onChange={(e) => setDescription(e.target.value)} style={input} />
          </Field>
          <div style={{ display: "flex", gap: 8 }}>
            <Button onClick={() => run("apply")} disabled={!!busy || !title.trim() || !description.trim()}>
              {busy === "apply" ? "Saving…" : "Save to store"}
            </Button>
            <Button kind="secondary" onClick={() => run("undo")} disabled={!!busy}>
              {busy === "undo" ? "Undoing…" : applied ? "Undo" : "Undo last AI change"}
            </Button>
          </div>
        </>
      )}
      {note && <Alert tone={note.tone}>{note.text}</Alert>}
      {product.issues.some((i) => i.id === "alt-missing") && <AltPanel productId={product.id} onDone={onDone} />}
    </div>
  );
}

type AltImage = { id: string; url: string; alt: string };

function AltPanel({ productId, onDone }: { productId: string; onDone: () => void }) {
  const [images, setImages] = useState<AltImage[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  async function suggest() {
    setBusy("suggest");
    setNote(null);
    try {
      const d = await api<{ images: AltImage[] }>("/api/shopify/seo", { method: "POST", body: { action: "alt-suggest", productId } });
      setImages(d.images);
      if (!d.images.length) setNote({ tone: "good", text: "Every image already has alt text." });
    } catch (e) {
      setNote({ tone: "bad", text: errText(e) });
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!images) return;
    setBusy("save");
    setNote(null);
    try {
      const d = await api<{ saved: number }>("/api/shopify/seo", { method: "POST", body: { action: "alt-apply", productId, alts: images.map(({ id, alt }) => ({ id, alt })) } });
      setNote({ tone: "good", text: `Alt text saved on ${d.saved} image${d.saved === 1 ? "" : "s"}.` });
      setImages(null);
      onDone();
    } catch (e) {
      setNote({ tone: "bad", text: errText(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ marginTop: 16, borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>Image alt text</div>
      <p style={{ color: C.muted, fontSize: 13, marginTop: 0 }}>The AI looks at each image without alt text and describes it. Images that already have alt text are left alone.</p>
      {!images && (
        <Button kind="secondary" onClick={suggest} disabled={!!busy}>
          {busy === "suggest" ? "Looking at your images…" : "Write alt text with AI"}
        </Button>
      )}
      {images && images.length > 0 && (
        <>
          {images.map((img, i) => (
            <div key={img.id} style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 6, flex: "0 0 auto" }} />
              <input
                value={img.alt}
                maxLength={125}
                onChange={(e) => setImages((all) => all && all.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                style={{ ...input, marginTop: 0 }}
                aria-label={`Alt text for image ${i + 1}`}
              />
            </div>
          ))}
          <Button onClick={save} disabled={!!busy}>
            {busy === "save" ? "Saving…" : "Save alt text"}
          </Button>
        </>
      )}
      {note && <Alert tone={note.tone}>{note.text}</Alert>}
    </div>
  );
}

type Check = { id: string; ok: boolean; title: string; detail: string; weight: number; pages?: string[] };
type Audit = { url: string; score: number; passed: number; total: number; checks: Check[]; locked: boolean; pagesRead: number; error?: string };

// Store-wide: read the storefront like an AI crawler.
function StoreAudit() {
  const [audit, setAudit] = useState<Audit | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      setAudit((await api<{ audit: Audit }>("/api/shopify/store-audit", { method: "POST" })).audit);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }

  const failing = audit?.checks.filter((c) => !c.ok) ?? [];
  const shown = audit ? (showAll ? audit.checks : failing) : [];

  return (
    <Card style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontWeight: 600 }}>Store-wide AI readiness</div>
          <div style={{ color: C.muted, fontSize: 13 }}>We read your live store the way ChatGPT, Perplexity and Google&rsquo;s crawlers do: crawler access, sitemap, llms.txt, structured data, titles, speed and more.</div>
        </div>
        <Button kind={audit ? "secondary" : "primary"} onClick={run} disabled={busy}>
          {busy ? "Reading your store… up to a minute" : audit ? "Check again" : "Check my store"}
        </Button>
      </div>
      {error && <Alert>{error}</Alert>}
      {audit && (
        <div style={{ marginTop: 12 }}>
          {audit.locked && (
            <Alert tone="info">Your store is password-protected, so AI crawlers (and this check) only see the password page. Remove the password when you launch, then check again.</Alert>
          )}
          <div style={{ display: "flex", gap: 16, alignItems: "baseline", flexWrap: "wrap" }}>
            <span style={{ fontSize: 28, fontWeight: 700 }}>
              {audit.score}
              <span style={{ fontSize: 14, color: C.muted }}>/100</span>
            </span>
            <span style={{ color: C.muted, fontSize: 13 }}>
              {audit.passed} of {audit.total} checks passed · {audit.pagesRead} pages read on {audit.url.replace(/^https?:\/\//, "")}
            </span>
          </div>
          <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0" }}>
            {shown.map((c) => (
              <li key={c.id} style={{ display: "flex", gap: 10, padding: "8px 0", borderTop: `1px solid ${C.line}` }}>
                <span aria-hidden="true" style={{ color: c.ok ? C.good : c.weight >= 7 ? C.bad : C.warn, fontWeight: 700 }}>{c.ok ? "✓" : "!"}</span>
                <span>
                  <span style={{ fontWeight: 600 }}>{c.title}</span>
                  <span style={{ display: "block", color: C.muted, fontSize: 13 }}>{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          {failing.length === 0 && !showAll && <p style={{ color: C.good, fontWeight: 600 }}>Everything we check passed.</p>}
          <Button kind="plain" small onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show only problems" : "Show all checks"}
          </Button>
        </div>
      )}
    </Card>
  );
}

type Row = { id: string; title: string; old: { title: string; description: string }; title2: string; description2: string; pick: boolean; state: "wait" | "ready" | "saved" | "failed"; error?: string };

// Bulk: AI suggestions for the weakest products, reviewed together, saved together.
function BulkFix({ products, onDone }: { products: Product[]; onDone: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const targets = products.filter((p) => p.issues.some((i) => i.id.startsWith("seo-"))).slice(0, 10);

  async function suggestAll() {
    setBusy("suggest");
    const start: Row[] = targets.map((p) => ({ id: p.id, title: p.title, old: { title: p.seoTitle, description: p.seoDescription }, title2: "", description2: "", pick: true, state: "wait" }));
    setRows(start);
    for (const p of targets) {
      try {
        const d = await api<{ suggestion: { title: string; description: string } }>("/api/shopify/seo", { method: "POST", body: { action: "suggest", productId: p.id } });
        setRows((r) => r && r.map((x) => (x.id === p.id ? { ...x, title2: d.suggestion.title, description2: d.suggestion.description, state: "ready" } : x)));
      } catch (e) {
        setRows((r) => r && r.map((x) => (x.id === p.id ? { ...x, pick: false, state: "failed", error: errText(e) } : x)));
        if (e instanceof NeedsInstall) break;
      }
    }
    setBusy(null);
  }

  async function saveAll() {
    if (!rows) return;
    setBusy("save");
    for (const r of rows.filter((x) => x.pick && x.state === "ready")) {
      try {
        await api("/api/shopify/seo", { method: "POST", body: { action: "apply", productId: r.id, title: r.title2, description: r.description2 } });
        setRows((all) => all && all.map((x) => (x.id === r.id ? { ...x, state: "saved" } : x)));
      } catch (e) {
        setRows((all) => all && all.map((x) => (x.id === r.id ? { ...x, state: "failed", error: errText(e) } : x)));
      }
    }
    setBusy(null);
    onDone();
  }

  const set = (id: string, patch: Partial<Row>) => setRows((r) => r && r.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const ready = rows?.filter((x) => x.pick && x.state === "ready").length ?? 0;

  return (
    <Card style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontWeight: 600 }}>Fix your weakest products in one go</div>
          <div style={{ color: C.muted, fontSize: 13 }}>AI writes a search title and meta description for up to {targets.length} products. You review them together, untick any you don&rsquo;t want, then save.</div>
        </div>
        {!rows && <Button onClick={suggestAll}>Write {targets.length} with AI</Button>}
      </div>
      {rows && (
        <div style={{ marginTop: 12 }}>
          {rows.map((r) => (
            <div key={r.id} style={{ borderTop: `1px solid ${C.line}`, padding: "10px 0" }}>
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600 }}>
                <input type="checkbox" checked={r.pick} disabled={r.state !== "ready" || !!busy} onChange={(e) => set(r.id, { pick: e.target.checked })} />
                {r.title}
                {r.state === "wait" && <Badge>Writing…</Badge>}
                {r.state === "saved" && <Badge tone="good">Saved</Badge>}
                {r.state === "failed" && <Badge tone="bad">Failed</Badge>}
              </label>
              {r.error && <div style={{ color: C.bad, fontSize: 13 }}>{r.error}</div>}
              {(r.state === "ready" || r.state === "saved") && (
                <div style={{ paddingLeft: 24 }}>
                  <input value={r.title2} maxLength={70} disabled={r.state === "saved"} onChange={(e) => set(r.id, { title2: e.target.value })} style={input} aria-label={`Search title for ${r.title}`} />
                  <textarea value={r.description2} maxLength={160} rows={2} disabled={r.state === "saved"} onChange={(e) => set(r.id, { description2: e.target.value })} style={input} aria-label={`Meta description for ${r.title}`} />
                </div>
              )}
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Button onClick={saveAll} disabled={!!busy || !ready}>
              {busy === "save" ? "Saving…" : busy === "suggest" ? "Writing…" : `Save ${ready} to store`}
            </Button>
            <Button kind="secondary" onClick={() => setRows(null)} disabled={!!busy}>
              Close
            </Button>
          </div>
          <p style={{ color: C.muted, fontSize: 12 }}>Each product can be undone from its own &ldquo;Fix with AI&rdquo; panel.</p>
        </div>
      )}
    </Card>
  );
}
