import type { Metadata } from "next";
import { BrandHeader } from "@/components/app/brand-header";
import { WebinarForm } from "./webinar-form";

export const metadata: Metadata = {
  title: "Free webinar: how local businesses get recommended by AI",
  description: "A free live session on getting your local business recommended by Google and AI search.",
  alternates: { canonical: "/webinar" },
};

// Set the session time here when it is booked. Until then the page says it is to be confirmed.
export const WEBINAR = {
  title: "How local businesses get recommended by AI",
  when: "Date and time to be confirmed",
  points: ["What ChatGPT, Gemini and Google AI say about local businesses", "The four fixes that move a business up", "Live Q&A on your own business"],
};

export default function WebinarPage() {
  return (
    <div className="min-h-dvh">
      <BrandHeader />
      <main className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[480px] rounded-full bg-accent/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-[1040px] gap-10 px-5 py-10 sm:py-16 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">Free live webinar</p>
            <h1 className="mt-3 font-display text-4xl leading-tight font-bold sm:text-5xl">{WEBINAR.title}</h1>
            <p className="mt-4 text-lg font-semibold">{WEBINAR.when}</p>
            <ul className="mt-6 space-y-3 text-[15px]">
              {WEBINAR.points.map((p) => (
                <li key={p} className="flex gap-3">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-good/10 text-xs text-good">✓</span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[24px] border border-line bg-white p-6 shadow-[0_24px_60px_-34px_rgba(21,19,15,.35)] sm:p-7">
            <WebinarForm />
          </div>
        </div>
      </main>
    </div>
  );
}
