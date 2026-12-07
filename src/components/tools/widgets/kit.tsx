"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Small shared pieces for the instant free tools: inputs, the run button,
// results rendered full width under the hero (#tool-results), copy/download.

export const field = "mt-1.5 h-12 w-full rounded-2xl border border-black/10 bg-cream2 px-4 text-[15px] outline-none transition focus:border-accent focus:bg-white";
export const area = "mt-1.5 w-full rounded-2xl border border-black/10 bg-cream2 px-4 py-3 text-[15px] leading-relaxed outline-none transition focus:border-accent focus:bg-white";
export const label = "block text-sm font-semibold";

export function Field({ name, hint, children }: { name: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={label}>{name}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Run({ busy, children, busyText = "Checking…" }: { busy?: boolean; children: ReactNode; busyText?: string }) {
  return (
    <button type="submit" disabled={busy} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-7 text-[15px] font-semibold text-white transition hover:bg-accent2 disabled:opacity-70">
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
      {busy ? busyText : children}
    </button>
  );
}

export function Err({ children }: { children?: ReactNode }) {
  return children ? (
    <p role="alert" className="mt-3 rounded-xl bg-[#FBE7E4] px-4 py-2.5 text-sm text-bad">
      {children}
    </p>
  ) : null;
}

/** Results, full width under the hero; scrolls into view when they first appear. */
export function Results({ children, title, sub, actions }: { children: ReactNode; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const target = document.getElementById("tool-results");
      setEl(target);
      setTimeout(() => target?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }, 0);
    return () => clearTimeout(t);
  }, []);
  if (!el) return null;
  return createPortal(
    <section aria-live="polite" className="scroll-mt-4 border-y border-black/5 bg-white">
      <div className="mx-auto max-w-[1180px] animate-[vb-rise_.4s_ease-out] px-5 py-12 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Your results</p>
            <h2 className="mt-2 font-display text-[28px] leading-[1.1] font-bold sm:text-[36px]">{title}</h2>
            {sub && <p className="mt-2 max-w-[70ch] text-[15px] leading-relaxed text-muted">{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
        <div className="mt-8">{children}</div>
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[24px] bg-black p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="font-display text-xl font-bold">Fixed the basics? See if AI actually recommends you.</p>
            <p className="mt-1 text-sm text-white/70">Ask ChatGPT, Perplexity and Google’s AI the questions your customers ask, free.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/geo-rank-tracker" className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold hover:bg-accent2">
              Check my AI rankings
            </a>
            <a href="/free-ai-audit" className="inline-flex h-11 items-center rounded-full bg-white/10 px-5 text-sm font-semibold hover:bg-white/20">
              Full free audit
            </a>
          </div>
        </div>
      </div>
    </section>,
    el,
  );
}

export function save(name: string, content: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CopyButton({ text, children = "Copy", dark }: { text: string; children?: ReactNode; dark?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {}
      }}
      className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition ${dark ? "bg-white/10 text-white hover:bg-white/20" : "border border-black/10 bg-white hover:border-accent"}`}
    >
      {done ? "Copied ✓" : children}
    </button>
  );
}

export function SmallButton({ onClick, children, primary }: { onClick: () => void; children: ReactNode; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition ${primary ? "bg-accent text-white hover:bg-accent2" : "border border-black/10 bg-white hover:border-accent"}`}>
      {children}
    </button>
  );
}

/** A code block with copy and download. */
export function Code({ code, file, lang }: { code: string; file?: string; lang?: string }) {
  return (
    <div className="overflow-hidden rounded-[20px] bg-[#15130F] text-white">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
        <span className="font-mono text-xs text-white/60">{file ?? lang}</span>
        <div className="flex gap-2">
          <CopyButton text={code} dark />
          {file && (
            <button type="button" onClick={() => save(file, code)} className="inline-flex h-10 items-center rounded-full bg-accent px-4 text-sm font-semibold hover:bg-accent2">
              Download
            </button>
          )}
        </div>
      </div>
      <pre className="max-h-[520px] overflow-auto p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-white/90">{code}</pre>
    </div>
  );
}

export function Tone({ tone, children }: { tone: "good" | "warn" | "bad" | "neutral"; children: ReactNode }) {
  const cls = { good: "bg-[#E6F4EC] text-good", warn: "bg-[#FFF1DC] text-warn", bad: "bg-[#FBE7E4] text-bad", neutral: "bg-black/[.06] text-ink/75" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${cls}`}>{children}</span>;
}

export async function post<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}
