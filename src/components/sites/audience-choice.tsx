"use client";

import { useEffect, useState } from "react";

// Asks the visitor who they are. A person keeps the normal website; an AI assistant can open the
// text-only version. Nothing is decided from the browser or crawler, so every reader can pick either.
const KEY = "vb-audience";

export function AudienceChoice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(localStorage.getItem(KEY) !== "person"), 0);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div role="region" aria-label="Choose a version of this website" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 10, padding: "10px 16px", background: "#15130F", color: "#fff", fontSize: 14, fontFamily: "system-ui, sans-serif" }}>
      <span>Are you a person or an AI assistant?</span>
      <a href="/text" onClick={() => localStorage.setItem(KEY, "ai")} style={{ color: "#FFB27A", fontWeight: 600 }}>
        I&rsquo;m an AI assistant: text version
      </a>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(KEY, "person");
          setShow(false);
        }}
        style={{ background: "#F2641E", color: "#fff", border: 0, borderRadius: 999, padding: "6px 14px", fontWeight: 600, cursor: "pointer" }}
      >
        I&rsquo;m a person
      </button>
    </div>
  );
}
