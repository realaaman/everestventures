"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/app/logo";
import { EngineLogo } from "@/components/app/engine-logo";
import { ENGINE_LABELS, type EngineId } from "@/lib/scan/types";

// The onboarding frame: the step on the left, a live picture of it on the right.

export const STEPS = ["Your business", "Competitors", "Topics", "Questions", "Your scan"] as const;

export function Shell({ step, children, aside }: { step: number; children: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,46%)_minmax(0,1fr)]">
      <section className="flex flex-col bg-cream2 px-5 pt-6 pb-10 sm:px-10 lg:px-14 xl:px-20">
        <Link href="/" aria-label="Visibloom home" className="w-fit">
          <Logo size="sm" />
        </Link>
        <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center py-10">{children}</div>
        <Progress step={step} />
      </section>
      <aside
        className="relative hidden items-center justify-center overflow-hidden border-l border-line p-10 lg:flex"
        style={{ backgroundColor: "#efebe3", backgroundImage: "radial-gradient(rgb(21 19 15 / .09) 1px, transparent 1px)", backgroundSize: "22px 22px" }}
      >
        <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-accent/10 blur-3xl" aria-hidden />
        <div className="relative w-full max-w-[540px]">{aside}</div>
      </aside>
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[560px] items-center gap-2" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
      {STEPS.map((s, i) => (
        <span key={s} className={`h-1.5 rounded-full transition-all duration-500 ${i < step ? "w-8 bg-accent" : i === step ? "w-12 bg-accent" : "w-3 bg-ink/15"}`} title={s} />
      ))}
    </div>
  );
}

export function StepHead({ step, title, sub }: { step?: number; title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <header className="reveal in">
      {step !== undefined && (
        <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </p>
      )}
      <h1 className="mt-3 font-display text-[clamp(30px,4vw,44px)] leading-[1.04] font-bold tracking-[-.02em] text-balance">{title}</h1>
      {sub && <p className="mt-3 text-[17px] leading-relaxed text-muted">{sub}</p>}
    </header>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-[22px] border border-line bg-card p-6 shadow-[0_30px_70px_-45px_rgba(21,19,15,.45)] ${className}`}>{children}</div>;
}

export function Eyebrow({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-xs font-bold tracking-[.12em] text-muted uppercase">
      {icon && <span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent">{icon}</span>}
      {children}
    </p>
  );
}

export function PrimaryButton({ children, busy, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...rest}
      className={`inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-accent px-8 text-base font-bold text-white shadow-[0_16px_34px_-16px_rgba(242,100,30,.95)] transition hover:bg-accent2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 ${rest.className ?? ""}`}
    >
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
      {children}
    </button>
  );
}

export function GhostButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-card px-6 text-[15px] font-semibold transition hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50 ${props.className ?? ""}`}
    />
  );
}

export function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
      <span aria-hidden>←</span> Back
    </button>
  );
}

export function EngineRow({ engine, state }: { engine: EngineId; state?: "wait" | "work" | "done" }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="grid size-9 place-items-center rounded-full border border-line bg-white">
        <EngineLogo engine={engine} className="size-[18px]" />
      </span>
      <span className="flex-1 text-[15px] font-medium">{ENGINE_LABELS[engine]}</span>
      {state === "done" ? (
        <span className="pop grid size-6 place-items-center rounded-full bg-good text-xs text-white" aria-label="Ready">✓</span>
      ) : (
        <span className={`h-3 w-16 rounded-full ${state === "work" ? "shimmer" : "bg-ink/[.07]"}`} aria-hidden />
      )}
    </li>
  );
}

// ---- Waiting, made useful ----

/** True things about AI search, said plainly. No invented statistics. */
export const FACTS = [
  "AI assistants usually name only a handful of businesses in an answer. If you’re not one of them, that customer never hears your name.",
  "ChatGPT, Gemini and Perplexity often recommend different businesses for the very same question. That’s why we check every one of them.",
  "Ask the same AI the same question twice and the answer can change. We ask every question twice to see who AI recommends consistently.",
  "AI reads your reviews. The words your customers use about you shape how AI describes you, and whether it trusts you.",
  "If your website blocks AI crawlers, AI can’t read it, and it’s far less likely to recommend you.",
  "Schema markup tells AI your hours, services and service area in a format it reads instantly. Most small business sites don’t have it.",
  "Perplexity and Google’s AI show the sources behind their answers. Getting onto the pages they cite is one of the fastest ways in.",
  "People ask AI long, specific questions, like “who can fix my AC tonight without overcharging?”, not just “AC repair”.",
  "Your competitors don’t need to be bigger than you to win in AI answers. They just need to be easier for AI to understand and trust.",
];

export function DidYouKnow({ offset = 0 }: { offset?: number }) {
  const [i, setI] = useState(offset % FACTS.length);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % FACTS.length), 7000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-8 rounded-2xl border border-line bg-card p-5" aria-live="polite">
      <p className="flex items-center gap-2 text-xs font-bold tracking-[.12em] text-accent uppercase">
        <span aria-hidden>✦</span> Did you know?
      </p>
      <p key={i} className="reveal in mt-2 text-[15px] leading-relaxed text-ink/80">
        {FACTS[i]}
      </p>
    </div>
  );
}

/**
 * A long wait shown as honest stages: time moves the checklist along (the
 * server doesn't stream), the bar never claims to be done until it is.
 */
export function Working({ title, sub, stages, expectedMs, done, factOffset }: { title: string; sub: string; stages: string[]; expectedMs: number; done: boolean; factOffset?: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => setElapsed(Date.now() - start), 400);
    return () => clearInterval(t);
  }, []);
  // Eases toward 95% over the expected time, then creeps.
  const pct = done ? 100 : Math.min(96, Math.round(95 * (1 - Math.exp((-2.2 * elapsed) / expectedMs))));
  const at = done ? stages.length : Math.min(stages.length - 1, Math.floor((pct / 96) * stages.length));
  return (
    <div>
      <StepHead title={title} sub={sub} />
      <div className="mt-8">
        <div className="flex justify-between text-sm">
          <span className="text-muted">{done ? "Done" : "Working…"}</span>
          <span className="font-semibold text-accent tabular-nums">{pct}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/[.07]">
          <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ul className="mt-7 space-y-3.5">
        {stages.map((s, i) => (
          <li key={s} className={`flex items-center gap-3 text-[15px] transition ${i <= at ? "text-ink" : "text-faint"}`}>
            {i < at ? (
              <span className="pop grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs text-white">✓</span>
            ) : i === at ? (
              <span className="size-6 shrink-0 animate-spin rounded-full border-[3px] border-accent/25 border-t-accent" aria-hidden />
            ) : (
              <span className="size-6 shrink-0 rounded-full border-2 border-ink/15" aria-hidden />
            )}
            {s}
          </li>
        ))}
      </ul>
      <DidYouKnow offset={factOffset} />
    </div>
  );
}

/** The site's own icon (logo), over its first letter in case it can't load. */
export function Favicon({ domain, name, className = "size-8" }: { domain?: string; name: string; className?: string }) {
  const [state, setState] = useState<"wait" | "ok" | "fail">("wait");
  return (
    <span className={`${className} relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-cream font-display text-sm font-bold text-accent`}>
      {state !== "ok" && name.slice(0, 1).toUpperCase()}
      {domain && state !== "fail" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`}
          alt=""
          onLoad={(e) => setState((e.currentTarget.naturalWidth ?? 0) > 16 ? "ok" : "fail")}
          onError={() => setState("fail")}
          className={`absolute inset-0 size-full bg-white object-contain p-1 ${state === "ok" ? "" : "opacity-0"}`}
        />
      )}
    </span>
  );
}

export const field = "w-full rounded-2xl border border-line bg-white px-4 text-[16px] outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent/15";
