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
            {applied && (
              <Button kind="secondary" onClick={() => run("undo")} disabled={!!busy}>
                {busy === "undo" ? "Undoing…" : "Undo"}
              </Button>
            )}
          </div>
        </>
      )}
      {note && <Alert tone={note.tone}>{note.text}</Alert>}
    </div>
  );
}
