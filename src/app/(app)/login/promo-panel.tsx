"use client";

import { useEffect, useState } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { LogoMark } from "@/components/app/logo";
import { PROMO } from "@/lib/promo";
import type { EngineId } from "@/lib/scan/types";

const ENGINES: EngineId[] = ["chatgpt", "gemini", "perplexity", "google_aio", "claude"];

export function PromoPanel() {
  const [head, tail] = PROMO.headline.split(PROMO.highlight);
  return (
    <div className="relative flex h-full flex-col justify-center overflow-hidden bg-black px-10 py-14 text-[#FBF7F0] xl:px-16">
      <div className="pointer-events-none absolute -top-48 left-1/2 size-[680px] -translate-x-1/2 rounded-full bg-accent/25 blur-[120px]" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-[.07]"
        style={{ backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)", backgroundSize: "56px 56px" }}
        aria-hidden
      />
      <div className="relative mx-auto w-full max-w-[520px]">
        <p className="mx-auto flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-white/[.06] px-4 py-1.5 text-sm">
          <span className="size-2 animate-pulse rounded-full bg-accent" />
          <b className="font-semibold tracking-wide">{PROMO.badge}</b>
          {PROMO.endsAt && <Countdown to={PROMO.endsAt} />}
        </p>
        <h2 className="mt-7 text-center font-display text-[clamp(36px,3.6vw,54px)] leading-[1.02] font-bold tracking-[-.03em] text-balance">
          {head}
          {tail !== undefined ? (
            <>
              <span className="relative whitespace-nowrap">
                <span className="absolute inset-x-[-.12em] bottom-[.08em] h-[.42em] -skew-x-6 rounded bg-accent/80" aria-hidden />
                <span className="relative">{PROMO.highlight}</span>
              </span>
              {tail}
            </>
          ) : null}
        </h2>
        <p className="mx-auto mt-4 max-w-[46ch] text-center text-[16px] leading-relaxed text-white/65">{PROMO.sub}</p>

        <ChatDemo />

        {PROMO.code ? (
          <CodeTicket code={PROMO.code} note={PROMO.codeNote} />
        ) : (
          <ul className="mt-9 grid grid-cols-3 gap-3 text-center text-[13px] text-white/70">
            {[
              ["✦", "Free scan across every major AI"],
              ["◆", "A review-built website AI can quote"],
              ["↗", "Fixes done for you, tracked weekly"],
            ].map(([i, t]) => (
              <li key={t} className="rounded-2xl border border-white/10 bg-white/[.04] px-3 py-4">
                <span className="block text-lg text-accent">{i}</span>
                <span className="mt-1.5 block leading-snug">{t}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ChatDemo() {
  const [engine, setEngine] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setEngine((n) => (n + 1) % ENGINES.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="relative mt-9 rounded-[24px] border border-white/10 bg-white/[.06] p-5 shadow-[0_40px_80px_-40px_rgba(242,100,30,.55)] backdrop-blur">
      <div className="flex items-center justify-between">
        <div className="flex -space-x-1.5">
          {ENGINES.map((e, i) => (
            <span key={e} className={`grid size-8 place-items-center rounded-full border-2 border-black bg-white transition ${i === engine ? "z-10 scale-110 ring-2 ring-accent" : "opacity-70"}`}>
              <EngineLogo engine={e} className="size-4" />
            </span>
          ))}
        </div>
        <span className="text-xs text-white/45">Illustration</span>
      </div>
      <p className="mt-4 ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-sm text-ink">
        Who&rsquo;s the best place near me that people actually trust?
      </p>
      <div className="mt-3 max-w-[92%] rounded-2xl rounded-bl-md bg-white/[.08] px-4 py-3 text-sm">
        <p className="text-white/60">Here are the most recommended options:</p>
        <p className="mt-2 flex items-center gap-2 rounded-xl bg-accent/20 px-2.5 py-1.5 font-semibold">
          <LogoMark className="h-4 w-5" /> 1. Your business <span className="ml-auto text-xs font-normal text-accent">★ Most recommended</span>
        </p>
        <p className="mt-1.5 px-2.5 text-white/40">2. ▬▬▬▬▬▬▬</p>
        <p className="mt-1 px-2.5 text-white/40">3. ▬▬▬▬▬</p>
      </div>
    </div>
  );
}

function CodeTicket({ code, note }: { code: string; note?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-9 flex items-center gap-4 rounded-2xl border border-white/15 bg-white/[.05] p-4 pl-6">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold tracking-[.16em] text-white/50 uppercase">Promo code</p>
        <p className="mt-1 font-display text-2xl font-bold tracking-[.14em]">{code}</p>
        {note && <p className="mt-1 text-xs text-white/55">{note}</p>}
      </div>
      <button
        onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(true))}
        className="h-11 shrink-0 rounded-xl bg-white px-5 text-sm font-bold text-ink transition hover:bg-accent hover:text-white"
      >
        {copied ? "Copied ✓" : "Copy code"}
      </button>
    </div>
  );
}

function Countdown({ to }: { to: string }) {
  const end = Date.parse(to);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  if (!now || !Number.isFinite(end) || end <= now) return null;
  const s = Math.floor((end - now) / 1000);
  const d = Math.floor(s / 86400);
  const hms = [Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return (
    <span className="border-l border-white/20 pl-2.5 text-white/70 tabular-nums">
      Ends in <b className="text-white">{d > 0 ? `${d}d ` : ""}{hms}</b>
    </span>
  );
}
