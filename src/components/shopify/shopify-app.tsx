"use client";

import { useEffect, useState } from "react";
import { api, currentShop, NeedsInstall } from "./client";
import { PagesTab } from "./pages-tab";
import { ScoreSection } from "./score-section";
import { SeoTab } from "./seo-tab";
import { Alert, Button, C } from "./ui";

declare global {
  interface Window {
    shopify?: { idToken: () => Promise<string> };
  }
}

type Me = { shop: string; subscribed: boolean; plan: string; price: number };
type Tab = "pages" | "seo" | "visibility";

const TABS: { id: Tab; label: string }[] = [
  { id: "pages", label: "Landing pages" },
  { id: "seo", label: "AI SEO" },
  { id: "visibility", label: "AI visibility" },
];

// Embedded admin page. App Bridge gives a session token; the server checks it on every call.
export function ShopifyApp() {
  const [me, setMe] = useState<Me | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("pages");

  useEffect(() => {
    let alive = true;
    (async () => {
      if (window.top === window) {
        if (alive) setMsg("Open Visibloom from your Shopify admin.");
        return;
      }
      if (!(await currentShop())) {
        if (alive) setMsg("Open Visibloom from your Shopify admin.");
        return;
      }
      const data = await api<Me>("/api/shopify/me");
      if (alive) setMe(data);
    })().catch((e: unknown) => {
      if (!alive) return;
      if (e instanceof NeedsInstall) return setMsg(e.message);
      console.error("Visibloom app load failed:", e);
      setMsg("We couldn’t load Visibloom right now. Refresh the page to try again.");
    });
    return () => {
      alive = false;
    };
  }, []);

  async function subscribe() {
    setBusy(true);
    setMsg(null);
    try {
      const d = await api<{ url: string }>("/api/shopify/billing", { method: "POST" });
      window.open(d.url, "_top");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Couldn’t start the subscription.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif", padding: "20px 24px 48px", maxWidth: 1200, margin: "0 auto", color: C.ink, fontSize: 14 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>Visibloom</h1>
          <p style={{ color: C.muted, margin: "2px 0 0" }}>Get your store recommended by ChatGPT, Gemini, Perplexity and Google AI.</p>
        </div>
        {me && !me.subscribed && (
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span style={{ color: C.muted, fontSize: 13 }}>
              {me.plan}: ${me.price}/month, billed by Shopify
            </span>
            <Button onClick={subscribe} disabled={busy}>
              {busy ? "Opening Shopify…" : "Subscribe"}
            </Button>
          </div>
        )}
        {me?.subscribed && <span style={{ color: C.good, fontWeight: 600 }}>✓ {me.plan} is active</span>}
      </header>

      {!me && !msg && <p>Loading…</p>}
      {msg && <Alert tone="info">{msg}</Alert>}

      {me && (
        <>
          <nav role="tablist" aria-label="Visibloom" style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.line}`, marginBottom: 20 }}>
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                style={{ background: "none", border: 0, borderBottom: `2px solid ${tab === t.id ? C.ink : "transparent"}`, padding: "10px 14px", font: "inherit", fontWeight: 600, color: tab === t.id ? C.ink : C.muted, cursor: "pointer", marginBottom: -1 }}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div role="tabpanel">
            {tab === "pages" && <PagesTab />}
            {tab === "seo" && <SeoTab />}
            {tab === "visibility" && <ScoreSection />}
          </div>
        </>
      )}
    </main>
  );
}
