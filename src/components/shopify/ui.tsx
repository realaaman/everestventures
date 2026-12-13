"use client";

import type { CSSProperties, ReactNode } from "react";

// Small, consistent building blocks for the embedded app (matches Shopify admin spacing).

export const C = { ink: "#14120f", muted: "#616161", line: "#e3e3e3", soft: "#f7f7f7", accent: "#F2641E", bad: "#b00020", good: "#2E9E6B", warn: "#B26A00" };

export const input: CSSProperties = { display: "block", width: "100%", boxSizing: "border-box", padding: "8px 10px", marginTop: 4, border: `1px solid ${C.line}`, borderRadius: 8, font: "inherit", background: "#fff" };

export function Button({ children, onClick, kind = "primary", disabled, type = "button", small }: { children: ReactNode; onClick?: () => void; kind?: "primary" | "secondary" | "danger" | "plain"; disabled?: boolean; type?: "button" | "submit"; small?: boolean }) {
  const look: Record<string, CSSProperties> = {
    primary: { background: C.ink, color: "#fff", border: 0 },
    secondary: { background: "#fff", color: C.ink, border: `1px solid ${C.line}` },
    danger: { background: "#fff", color: C.bad, border: `1px solid ${C.line}` },
    plain: { background: "transparent", color: C.ink, border: 0, textDecoration: "underline" },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{ ...look[kind], borderRadius: 8, padding: small ? "5px 10px" : "8px 14px", fontWeight: 600, fontSize: small ? 13 : 14, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.55 : 1, whiteSpace: "nowrap" }}
    >
      {children}
    </button>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 12, padding: 16, ...style }}>{children}</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label style={{ display: "block", marginBottom: 12, fontSize: 14 }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      {hint && <span style={{ color: C.muted, fontWeight: 400 }}> · {hint}</span>}
      {children}
    </label>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const bg = { neutral: "#ececec", good: "#d9f2e6", warn: "#fdecc8", bad: "#fde0e0" }[tone];
  const fg = { neutral: C.ink, good: "#11643f", warn: "#7a4a00", bad: "#8e1b1b" }[tone];
  return <span style={{ background: bg, color: fg, borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>{children}</span>;
}

export function Alert({ children, tone = "bad" }: { children: ReactNode; tone?: "bad" | "good" | "info" }) {
  const s = { bad: { bg: "#fde0e0", fg: "#8e1b1b" }, good: { bg: "#d9f2e6", fg: "#11643f" }, info: { bg: "#eef3ff", fg: "#1d3a8a" } }[tone];
  return (
    <p role={tone === "bad" ? "alert" : "status"} style={{ background: s.bg, color: s.fg, borderRadius: 8, padding: "10px 12px", margin: "12px 0" }}>
      {children}
    </p>
  );
}

export function scoreTone(n: number): "good" | "warn" | "bad" {
  return n >= 80 ? "good" : n >= 50 ? "warn" : "bad";
}
