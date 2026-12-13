"use client";

import { useEffect, useRef, useState } from "react";

type Score = {
  token: string;
  status: string;
  error: string | null;
  score: number | null;
  namedCount: number;
  answeredCount: number;
  engineScores: Record<string, number>;
  business: string;
};

const ENGINE_NAMES: Record<string, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  google_aio: "Google AI Overviews",
  google_ai_mode: "Google AI Mode",
  claude: "Claude",
  grok: "Grok",
};

// The App Bridge session token for this request.
async function sessionToken(): Promise<string> {
  const start = Date.now();
  while (!window.shopify) {
    if (Date.now() - start > 8000) throw new Error("Shopify didn’t load. Refresh the page.");
    await new Promise((r) => setTimeout(r, 100));
  }
  return window.shopify.idToken();
}

// Free AI visibility scan, run from inside the Shopify admin.
export function ScoreSection() {
  const [score, setScore] = useState<Score | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("US");
  const polling = useRef(false);

  // Poll until the scan finishes or fails (at most about 4 minutes).
  async function poll(attempt = 0) {
    if (attempt > 60) {
      polling.current = false;
      setError("The scan is taking longer than usual. Check back in a few minutes.");
      return;
    }
    try {
      const token = await sessionToken();
      const r = await fetch("/api/shopify/score", { headers: { Authorization: `Bearer ${token}` } });
      const data = (await r.json()) as { score: Score | null };
      if (data.score) setScore(data.score);
      if (data.score && (data.score.status === "done" || data.score.status === "failed")) {
        polling.current = false;
        return;
      }
    } catch {
      // Keep trying: the page may just be slow to load Shopify.
    }
    setTimeout(() => poll(attempt + 1), 4000);
  }

  // On load: show the store's latest scan, and keep following it if it's still running.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const token = await sessionToken();
        const r = await fetch("/api/shopify/score", { headers: { Authorization: `Bearer ${token}` } });
        const data = (await r.json()) as { score: Score | null };
        if (!alive) return;
        setScore(data.score);
        setLoaded(true);
        if (data.score && data.score.status !== "done" && data.score.status !== "failed" && !polling.current) {
          polling.current = true;
          poll();
        }
      } catch {
        if (alive) setLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
    // poll is stable for this component's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const token = await sessionToken();
      const r = await fetch("/api/shopify/score", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, city, country }),
      });
      const data = (await r.json()) as { token?: string; error?: string };
      if (!r.ok || !data.token) {
        setError(data.error ?? "We couldn’t start the scan. Try again.");
        return;
      }
      setScore({ token: data.token, status: "queued", error: null, score: null, namedCount: 0, answeredCount: 0, engineScores: {}, business: name });
      if (!polling.current) {
        polling.current = true;
        poll();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t start the scan. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const running = score && score.status !== "done" && score.status !== "failed";
  const field = { display: "block", width: "100%", boxSizing: "border-box" as const, padding: "8px 10px", marginTop: 4, border: "1px solid #ccc", borderRadius: 6 };

  return (
    <section style={{ marginTop: 28, borderTop: "1px solid #e5e5e5", paddingTop: 16 }}>
      <h2 style={{ fontSize: 16, marginBottom: 6 }}>Your AI visibility score</h2>
      <p style={{ color: "#555", marginTop: 0 }}>
        We ask ChatGPT, Gemini, Perplexity and Google AI about businesses like yours, and show whether they name you. One free scan every 30 days.
      </p>

      {!loaded && <p>Loading…</p>}

      {score?.status === "done" && score.score !== null && (
        <div>
          <p style={{ fontSize: 28, fontWeight: 700, margin: "4px 0" }}>
            {score.score}<span style={{ fontSize: 16, color: "#555" }}>/100</span>
          </p>
          <p style={{ marginTop: 0 }}>
            {score.business}: named in {score.namedCount} of {score.answeredCount} answers.
          </p>
          <ul style={{ paddingLeft: 18 }}>
            {Object.entries(score.engineScores).map(([id, s]) => (
              <li key={id}>{ENGINE_NAMES[id] ?? id}: {s}/100</li>
            ))}
          </ul>
          <p>
            <a href={`https://visibloom.ai/scan/${score.token}`} target="_blank" rel="noreferrer" style={{ color: "#F2641E", fontWeight: 600 }}>
              See the full report and what to fix
            </a>
          </p>
        </div>
      )}

      {score?.status === "failed" && <p role="alert" style={{ color: "#b00020" }}>{score.error ?? "The scan didn’t finish. Try again in a few minutes."}</p>}
      {running && <p>Scanning the AI assistants now. This takes a few minutes. You can leave this page and come back.</p>}

      {loaded && !running && (
        <form onSubmit={start} style={{ marginTop: 12 }}>
          <label style={{ display: "block", marginBottom: 10 }}>
            Business name
            <input required value={name} onChange={(e) => setName(e.target.value)} style={field} />
          </label>
          <label style={{ display: "block", marginBottom: 10 }}>
            What you sell (e.g. dentist, coffee roaster)
            <input required value={category} onChange={(e) => setCategory(e.target.value)} style={field} />
          </label>
          <label style={{ display: "block", marginBottom: 10 }}>
            City
            <input required value={city} onChange={(e) => setCity(e.target.value)} style={field} />
          </label>
          <label style={{ display: "block", marginBottom: 14 }}>
            Country code (e.g. US, GB)
            <input required maxLength={2} value={country} onChange={(e) => setCountry(e.target.value.toUpperCase())} style={field} />
          </label>
          <button
            type="submit"
            disabled={busy}
            style={{ background: "#F2641E", color: "#fff", border: 0, borderRadius: 8, padding: "10px 18px", fontWeight: 600, cursor: "pointer" }}
          >
            {busy ? "Starting…" : "Run my free AI visibility scan"}
          </button>
          {error && <p role="alert" style={{ color: "#b00020" }}>{error}</p>}
        </form>
      )}
    </section>
  );
}
