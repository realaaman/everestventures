"use client";

import { useEffect, useRef, useState } from "react";

// Bloom: a small chat box on the marketing site. Available 24/7. Bloom answers first;
// when a person from the team joins, their replies appear here as they're sent.

type Msg = { id?: number; role: "visitor" | "bloom" | "staff"; text: string };
const GREETING: Msg = { role: "bloom", text: "Hi, I'm Bloom. Ask me anything about Visibloom. I'm here 24/7, and if I can't help, I'll pass it to our team." };
const C = { accent: "#F2641E", ink: "#15130F", muted: "#6C695F", cream: "#F7F4EE", card: "#FFFFFF", line: "rgba(0,0,0,.08)" };
const KEY = "bloom_conv";

export function BloomChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [conv, setConv] = useState<{ id: string; token: string } | null>(null);
  const [status, setStatus] = useState<"bot" | "waiting" | "live" | "closed">("bot");
  const [online, setOnline] = useState(false);
  const [lastId, setLastId] = useState(0);
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  // Restore an earlier conversation from this browser.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY) || "null");
        if (saved?.id && saved?.token) setConv(saved);
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // While a conversation is open, pull new messages every 3 seconds.
  useEffect(() => {
    if (!conv || !open) return;
    let after = lastId;
    const poll = async () => {
      const r = await fetch(`/api/bloom?conversationId=${conv.id}&token=${conv.token}&after=${after}`, { cache: "no-store" });
      if (r.status === 404) {
        localStorage.removeItem(KEY);
        setConv(null);
        return;
      }
      if (!r.ok) return;
      const d = await r.json();
      setStatus(d.status);
      setOnline(!!d.online);
      if (d.messages?.length) {
        after = d.messages[d.messages.length - 1].id;
        setLastId(after);
        setMsgs((m) => [...m, ...d.messages.filter((x: Msg) => !m.some((y) => y.id === x.id))]);
      }
    };
    poll();
    const t = setInterval(poll, 3000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conv?.id, open]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, open]);

  const send = async (raw: string, wantsHuman = false) => {
    const t = raw.trim();
    if (!t || busy) return;
    setBusy(true);
    setText("");
    try {
      const res = await fetch("/api/bloom", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: t, email, wantsHuman, conversationId: conv?.id, token: conv?.token }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsgs((m) => [...m, { role: "bloom", text: d.error || "Sorry, something went wrong. Please try again." }]);
        return;
      }
      const next = { id: d.conversationId, token: d.token };
      if (!conv || conv.id !== next.id) {
        localStorage.setItem(KEY, JSON.stringify(next));
        setConv(next);
        setLastId(0);
      }
      setStatus(d.status);
      const fresh: Msg[] = (d.messages ?? []).filter((x: Msg) => !msgs.some((y) => y.id === x.id));
      if (fresh.length) setMsgs((m) => [...m, ...fresh.filter((x) => !m.some((y) => y.id === x.id))]);
      if (d.messages?.length) setLastId((n) => Math.max(n, ...d.messages.map((x: Msg) => x.id ?? 0)));
    } catch {
      setMsgs((m) => [...m, { role: "bloom", text: "Sorry, I couldn't connect. Please check your connection and try again." }]);
    } finally {
      setBusy(false);
    }
  };

  const statusLine =
    status === "live" ? "A person from our team is chatting with you." : status === "waiting" ? (online ? "Connected to our team. A person will reply here shortly." : "Our team is away. You'll get a reply within 24 business hours.") : null;

  return (
    <div style={{ position: "fixed", right: 20, bottom: 20, zIndex: 60, fontFamily: "Inter, system-ui, sans-serif" }}>
      {open && (
        <div role="dialog" aria-label="Chat with Bloom" style={{ width: 340, maxWidth: "calc(100vw - 40px)", height: 480, background: C.card, borderRadius: 20, boxShadow: "0 20px 50px rgba(0,0,0,.18)", display: "flex", flexDirection: "column", overflow: "hidden", marginBottom: 12, border: `1px solid ${C.line}` }}>
          <div style={{ padding: "14px 16px", background: C.ink, color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 700 }}>Bloom</div>
              <div style={{ fontSize: 12, opacity: 0.8, display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: 99, background: "#2E9E6B", display: "inline-block" }} /> Available 24/7
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" style={{ background: "none", border: 0, color: "#fff", fontSize: 22, cursor: "pointer" }}>×</button>
          </div>

          {statusLine && <div style={{ padding: "8px 14px", background: "#FFF4EC", color: "#8A4A1C", fontSize: 12.5, borderBottom: `1px solid ${C.line}` }}>{statusLine}</div>}

          <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "grid", gap: 10, background: C.cream }}>
            {msgs.map((m, i) => (
              <div key={`${m.id ?? "local"}-${i}`} style={{ justifySelf: m.role === "visitor" ? "end" : "start", maxWidth: "85%", background: m.role === "visitor" ? C.accent : m.role === "staff" ? "#E4F4EA" : C.card, color: m.role === "visitor" ? "#fff" : C.ink, padding: "9px 12px", borderRadius: 14, fontSize: 14, lineHeight: 1.45, whiteSpace: "pre-wrap" }}>
                {m.role === "staff" && <div style={{ fontSize: 11, fontWeight: 700, color: "#2E9E6B", marginBottom: 2 }}>Team</div>}
                {m.text}
              </div>
            ))}
            {busy && <div style={{ fontSize: 12, color: C.muted }}>Sending…</div>}
            <div ref={end} />
          </div>

          <div style={{ padding: 12, borderTop: `1px solid ${C.line}`, display: "grid", gap: 8 }}>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Your email (so we can reply)" aria-label="Your email" style={{ height: 36, borderRadius: 10, border: `1px solid ${C.line}`, padding: "0 10px", fontSize: 13 }} />
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} style={{ display: "flex", gap: 8 }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question…" aria-label="Message" maxLength={600} style={{ flex: 1, height: 40, borderRadius: 10, border: `1px solid ${C.line}`, padding: "0 10px", fontSize: 14 }} />
              <button type="submit" disabled={busy || !text.trim()} style={{ height: 40, padding: "0 14px", borderRadius: 10, border: 0, background: C.ink, color: "#fff", fontWeight: 600, cursor: "pointer", opacity: busy || !text.trim() ? 0.5 : 1 }}>Send</button>
            </form>
            {status === "bot" && (
              <button onClick={() => send("I'd like to talk to a person", true)} disabled={busy} style={{ background: "none", border: 0, color: C.accent, fontSize: 13, fontWeight: 600, cursor: "pointer", textAlign: "left", padding: 0 }}>Talk to a person</button>
            )}
          </div>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Close Bloom" : "Chat with Bloom"} style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, height: 52, padding: "0 18px", borderRadius: 99, border: 0, background: C.ink, color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer", boxShadow: "0 10px 30px rgba(0,0,0,.25)" }}>
        <span style={{ width: 9, height: 9, borderRadius: 99, background: C.accent, display: "inline-block" }} />
        {open ? "Close" : "Chat with Bloom"}
      </button>
    </div>
  );
}
