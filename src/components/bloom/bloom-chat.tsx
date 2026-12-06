"use client";

import { useState } from "react";

// Bloom: a small chat box on the marketing site. Available 24/7; a person takes over when needed.

type Msg = { role: "visitor" | "bloom"; text: string };
const GREETING: Msg = { role: "bloom", text: "Hi, I'm Bloom. Ask me anything about Visibloom. I'm here 24/7, and if I can't help, I'll pass it to our team." };
const C = { accent: "#F2641E", ink: "#15130F", muted: "#6C695F", cream: "#F7F4EE", card: "#FFFFFF", line: "rgba(0,0,0,.08)" };

export function BloomChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (raw: string, wantsHuman = false) => {
    const t = raw.trim();
    if (!t || busy) return;
    const next: Msg[] = [...msgs, { role: "visitor", text: t }];
    setMsgs(next);
    setText("");
    setBusy(true);
    try {
      const res = await fetch("/api/bloom", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => m !== GREETING).slice(-20), email, wantsHuman }),
      });
      const data = await res.json().catch(() => ({}));
      setMsgs((m) => [...m, { role: "bloom", text: data.reply || data.error || "Sorry, something went wrong. Please try again." }]);
    } catch {
      setMsgs((m) => [...m, { role: "bloom", text: "Sorry, I couldn't connect. Please check your connection and try again." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ position: "fixed", right: 20, bottom: 20, zIndex: 60, fontFamily: "Inter, system-ui, sans-serif" }}>
      {open && (
        <div role="dialog" aria-label="Chat with Bloom" style={{ width: 340, maxWidth: "calc(100vw - 40px)", height: 460, background: C.card, borderRadius: 20, boxShadow: "0 20px 50px rgba(0,0,0,.18)", display: "flex", flexDirection: "column", overflow: "hidden", marginBottom: 12, border: `1px solid ${C.line}` }}>
          <div style={{ padding: "14px 16px", background: C.ink, color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 700 }}>Bloom</div>
              <div style={{ fontSize: 12, opacity: 0.8, display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: 99, background: "#2E9E6B", display: "inline-block" }} /> Available 24/7
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" style={{ background: "none", border: 0, color: "#fff", fontSize: 22, cursor: "pointer" }}>×</button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "grid", gap: 10, background: C.cream }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ justifySelf: m.role === "visitor" ? "end" : "start", maxWidth: "85%", background: m.role === "visitor" ? C.accent : C.card, color: m.role === "visitor" ? "#fff" : C.ink, padding: "9px 12px", borderRadius: 14, fontSize: 14, lineHeight: 1.45, whiteSpace: "pre-wrap" }}>
                {m.text}
              </div>
            ))}
            {busy && <div style={{ fontSize: 12, color: C.muted }}>Bloom is typing…</div>}
          </div>

          <div style={{ padding: 12, borderTop: `1px solid ${C.line}`, display: "grid", gap: 8 }}>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Your email (so we can reply)" aria-label="Your email" style={{ height: 36, borderRadius: 10, border: `1px solid ${C.line}`, padding: "0 10px", fontSize: 13 }} />
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} style={{ display: "flex", gap: 8 }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question…" aria-label="Message" maxLength={600} style={{ flex: 1, height: 40, borderRadius: 10, border: `1px solid ${C.line}`, padding: "0 10px", fontSize: 14 }} />
              <button type="submit" disabled={busy || !text.trim()} style={{ height: 40, padding: "0 14px", borderRadius: 10, border: 0, background: C.ink, color: "#fff", fontWeight: 600, cursor: "pointer", opacity: busy || !text.trim() ? 0.5 : 1 }}>Send</button>
            </form>
            <button onClick={() => send("I'd like to talk to a person", true)} disabled={busy} style={{ background: "none", border: 0, color: C.accent, fontSize: 13, fontWeight: 600, cursor: "pointer", textAlign: "left", padding: 0 }}>Talk to a person</button>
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
