"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window {
    shopify?: { idToken: () => Promise<string> };
  }
}

type Me = { shop: string; subscribed: boolean; plan: string; price: number };

// App Bridge sets window.shopify once its script runs. Wait for it rather than relying on the script's load event.
function waitForShopify(ms = 8000): Promise<NonNullable<Window["shopify"]>> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      if (window.shopify) return resolve(window.shopify);
      if (Date.now() - start > ms) return reject(new Error("App Bridge didn’t load"));
      setTimeout(tick, 100);
    };
    tick();
  });
}

// App Bridge can take a while, or never answer, when the page isn't set up right. Don't wait forever.
function withTimeout<T>(p: Promise<T>, ms = 10000): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Shopify didn’t return a session in time")), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

// The store is in the session token's "dest" claim; the URL doesn't always carry a shop parameter.
function shopFromToken(token: string): string | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(part)) as { dest?: string };
    return claims.dest ? new URL(claims.dest).hostname : null;
  } catch {
    return null;
  }
}

// Embedded admin page. App Bridge gives a session token; the server checks it.
export function ShopifyApp() {
  const [me, setMe] = useState<Me | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (window.top === window) {
        if (alive) setMsg("Open Visibloom from your Shopify admin.");
        return;
      }
      const app = await waitForShopify();
      const token = await withTimeout(app.idToken());
      const shop = new URLSearchParams(window.location.search).get("shop") ?? shopFromToken(token);
      if (!shop) {
        if (alive) setMsg("Open Visibloom from your Shopify admin.");
        return;
      }
      const r = await fetch("/api/shopify/me", { headers: { Authorization: `Bearer ${token}` } });
      if (r.status === 401) {
        // Not installed yet: send the merchant through Shopify's approval page.
        window.top!.location.href = `/api/shopify/install?shop=${encodeURIComponent(shop)}`;
        return;
      }
      const data = (await r.json()) as Me & { error?: string };
      if (!r.ok) {
        if (alive) setMsg(data.error ?? "We couldn’t load your app status. Refresh to try again.");
        return;
      }
      if (alive) setMe(data);
    })().catch((e: unknown) => {
      console.error("Visibloom app load failed:", e);
      if (alive) setMsg("We couldn’t load Visibloom right now. Refresh the page to try again.");
    });
    return () => {
      alive = false;
    };
  }, []);

  async function subscribe() {
    setBusy(true);
    setMsg(null);
    const app = await waitForShopify();
    const token = await withTimeout(app.idToken());
    const r = await fetch("/api/shopify/billing", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    const data = (await r.json()) as { url?: string; error?: string };
    if (!r.ok || !data.url) setMsg(data.error ?? "Couldn’t start the subscription.");
    else window.open(data.url, "_top");
    setBusy(false);
  }

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 24, maxWidth: 640 }}>
      <h1 style={{ fontSize: 22, marginBottom: 8 }}>Visibloom</h1>
      <p style={{ color: "#555" }}>Get your store recommended by ChatGPT, Gemini, Perplexity and Google AI.</p>

      {!me && !msg && <p>Loading…</p>}
      {msg && <p role="alert" style={{ color: "#b00020" }}>{msg}</p>}

      {me?.subscribed && (
        <p>
          Visibloom is active on <b>{me.shop}</b> ({me.plan}, ${me.price}/month).{" "}
          <a href="https://visibloom.ai/dashboard" target="_blank" rel="noreferrer">Open your Visibloom dashboard</a>
        </p>
      )}

      {me && !me.subscribed && (
        <div>
          <p>
            {me.plan}: ${me.price} a month, billed by Shopify. Cancel any time from your Shopify admin.
          </p>
          <button
            type="button"
            onClick={subscribe}
            disabled={busy}
            style={{ background: "#F2641E", color: "#fff", border: 0, borderRadius: 8, padding: "10px 18px", fontWeight: 600, cursor: "pointer" }}
          >
            {busy ? "Opening Shopify…" : `Start ${me.plan} for $${me.price}/month`}
          </button>
        </div>
      )}

      {me && (
        <section style={{ marginTop: 28, borderTop: "1px solid #e5e5e5", paddingTop: 16 }}>
          <h2 style={{ fontSize: 16, marginBottom: 6 }}>See where AI recommends your store</h2>
          <p style={{ color: "#555", marginTop: 0 }}>
            Run a free AI visibility scan to see which assistants name your business, and what to fix.
          </p>
          <a
            href="https://visibloom.ai/scan"
            target="_blank"
            rel="noreferrer"
            style={{ color: "#F2641E", fontWeight: 600 }}
          >
            Run my free AI visibility scan
          </a>
        </section>
      )}
    </main>
  );
}
