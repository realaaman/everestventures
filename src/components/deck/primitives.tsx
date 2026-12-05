"use client";

import { useState, type ReactNode } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { LogoMark } from "@/components/app/logo";
import { ENGINE_LABELS } from "@/lib/scan/types";
import type { EngineKey, Report } from "@/lib/report/types";
import { SAMPLE_LABEL } from "@/lib/report/types";

// Building blocks shared by every slide. Slides render inside an @container:
// at presentation size (1280px wide) the "@3xl:" layouts apply; on a phone the
// same slide stacks into a readable column.

export const engineName = (e: EngineKey) => (e === "copilot" ? "Microsoft Copilot" : ENGINE_LABELS[e]);

export function Slide({
  report,
  n,
  eyebrow,
  title,
  lead,
  children,
  tone = "light",
}: {
  report: Report;
  n: number;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className={`@container relative flex h-full min-h-full flex-col ${dark ? "bg-black text-white" : "bg-cream2 text-ink"}`}>
      <div className="flex flex-1 flex-col px-6 pt-7 pb-5 @3xl:px-16 @3xl:pt-12 @3xl:pb-6">
        <div className="flex items-center gap-3 text-[11px] font-bold tracking-[.18em] uppercase @3xl:text-xs">
          <span className="text-accent">{String(n).padStart(2, "0")}</span>
          <span className={dark ? "text-white/55" : "text-muted"}>{eyebrow}</span>
        </div>
        <h2 className="mt-3 max-w-[22ch] font-display text-[28px] leading-[1.05] font-bold @3xl:mt-4 @3xl:max-w-[26ch] @3xl:text-[46px]">{title}</h2>
        {lead && <p className={`mt-3 max-w-[64ch] text-[15px] leading-relaxed @3xl:text-[17px] ${dark ? "text-white/70" : "text-muted"}`}>{lead}</p>}
        <div className="mt-6 flex-1 @3xl:mt-8">{children}</div>
      </div>
      <Footer report={report} dark={dark} />
    </div>
  );
}

function Footer({ report, dark }: { report: Report; dark: boolean }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 border-t px-6 py-3 text-[11px] @3xl:px-16 ${dark ? "border-white/10 text-white/50" : "border-line text-faint"}`}>
      <span className="flex items-center gap-2">
        <LogoMark className="size-4" /> Visibloom · AI Visibility Intelligence Report · {report.prospect.name}
      </span>
      {report.sample ? (
        <span className={`rounded-full px-2.5 py-0.5 font-semibold ${dark ? "bg-white/10 text-white/80" : "bg-lilac text-ink/75"}`}>{SAMPLE_LABEL}</span>
      ) : (
        <span>{new Date(report.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
      )}
    </div>
  );
}

/** A big number with a label: one per idea, not a dashboard tile wall. */
export function Stat({ value, label, sub, accent, dark }: { value: ReactNode; label: string; sub?: string; accent?: boolean; dark?: boolean }) {
  return (
    <div>
      <div className={`font-display text-[34px] leading-none font-bold @3xl:text-[44px] ${accent ? "text-accent" : ""}`}>{value}</div>
      <div className={`mt-2 text-sm font-semibold ${dark ? "text-white" : ""}`}>{label}</div>
      {sub && <div className={`mt-0.5 text-xs ${dark ? "text-white/55" : "text-muted"}`}>{sub}</div>}
    </div>
  );
}

/** Horizontal bar, 0–1. */
export function Bar({ value, you, label, right, muted }: { value: number; you?: boolean; label: ReactNode; right?: ReactNode; muted?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5">
      <div className={`truncate text-sm ${you ? "font-bold" : ""}`}>{label}</div>
      <div className="text-sm font-semibold tabular-nums">{right}</div>
      <div className="col-span-2 h-2.5 overflow-hidden rounded-full bg-black/[.06]">
        <div className={`h-full rounded-full ${you ? "bg-accent" : muted ? "bg-black/20" : "bg-ink/70"}`} style={{ width: `${Math.max(1.5, Math.min(100, value * 100))}%` }} />
      </div>
    </div>
  );
}

/** Score ring 0–100. */
export function Ring({ score, size = 200, dark }: { score: number; size?: number; dark?: boolean }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke={dark ? "rgba(255,255,255,.1)" : "rgba(21,19,15,.07)"} strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="#D4500F" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display text-[56px] leading-none font-bold" style={{ fontSize: size * 0.3 }}>
            {score}
          </div>
          <div className={`text-xs ${dark ? "text-white/55" : "text-muted"}`}>out of 100</div>
        </div>
      </div>
    </div>
  );
}

export function EngineChip({ engine, measured = true, dark }: { engine: EngineKey; measured?: boolean; dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${dark ? "bg-white/10" : "bg-white"} ${measured ? "" : "opacity-55"}`}>
      <EngineLogo engine={engine} className="size-4" />
      {engineName(engine)}
      {!measured && <span className="font-normal">· not measured</span>}
    </span>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "accent" }) {
  const cls = { neutral: "bg-black/[.06] text-ink/75", good: "bg-[#E6F4EC] text-good", warn: "bg-[#FFF1DC] text-warn", bad: "bg-[#FBE7E4] text-bad", accent: "bg-accent/12 text-accent" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>{children}</span>;
}

/** A panel the presenter can open to show the evidence behind a claim. */
export function Evidence({ label = "Show the evidence", children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button onClick={() => setOpen((o) => !o)} className="text-xs font-bold text-accent hover:underline" aria-expanded={open}>
        {open ? "Hide evidence" : label} {open ? "−" : "+"}
      </button>
      {open && <div className="mt-2 rounded-2xl border border-line bg-white p-4 text-sm leading-relaxed">{children}</div>}
    </div>
  );
}

/** Text with brand names highlighted: the prospect in accent, competitors underlined. */
export function Highlighted({ text, you, rivals }: { text: string; you: string; rivals: string[] }) {
  const names = [you, ...rivals].filter(Boolean).sort((a, b) => b.length - a.length);
  if (!names.length) return <>{text}</>;
  const re = new RegExp(`(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return (
    <>
      {text.split(re).map((part, i) =>
        part === you ? (
          <mark key={i} className="rounded bg-accent/15 px-0.5 font-semibold text-accent">
            {part}
          </mark>
        ) : rivals.includes(part) ? (
          <span key={i} className="font-semibold underline decoration-black/30 underline-offset-2">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
