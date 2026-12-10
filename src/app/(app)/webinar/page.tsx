import type { Metadata } from "next";
import { BrandHeader } from "@/components/app/brand-header";
import { SiteFooter } from "@/components/app/site-footer";
import { Reveal } from "@/components/app/motion";
import { WebinarForm } from "./webinar-form";

export const metadata: Metadata = {
  title: { absolute: "Free Dentist Webinar: Get Found on AI Search | Visibloom" },
  description:
    "Watch this free 52-minute webinar and learn why patients now ask ChatGPT, Gemini and Google AI before choosing a dentist — and what to do about it.",
  alternates: { canonical: "/webinar" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "Visibloom",
    url: "/webinar",
    title: "Free Dentist Webinar: Are Your Patients Finding You on AI?",
    description:
      "52 minutes that could change how patients discover your practice. Real case studies, proven system, actionable fixes.",
    images: [{ url: "/og/webinar", width: 1200, height: 630, alt: "Visibloom dentist webinar" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Dentist Webinar: Get Found on AI Search",
    description: "Learn why 60% of patients now ask AI before choosing a dentist — and what to do about it.",
    images: ["/og/webinar"],
  },
};

const CHAPTERS = [
  { num: "01", title: "The Problem", desc: "Why your practice is invisible to AI — and the patients you're losing without knowing it." },
  { num: "02", title: "Why It Happens", desc: "How Google, ChatGPT and Gemini changed the way patients find a dentist." },
  { num: "03", title: "The Fix", desc: "Visibloom's 4-part system: AI scan, Answer Pages, Schema Markup and GBP optimization." },
  { num: "04", title: "Real Results", desc: "3 real businesses that went from invisible to recommended by AI." },
  { num: "05", title: "Your Options", desc: "Plans and pricing that fit any practice — from $49/mo autopilot to done-for-you." },
];

const CASES = [
  { name: "Nepali Thakai Chulo", type: "Restaurant, New York", result: "Ranked #1 on Google — AI now recommends them by name" },
  { name: "Residential Services Co.", type: "Home Services", result: "#1 in their category despite massive local competition" },
  { name: "Healthy Teeth Dentistry", type: "Dental Practice", result: "Invisible to AI → ranked #4 across all AI platforms" },
];

const STATS = [
  { value: "4", label: "AI platforms scanned" },
  { value: "52 min", label: "of proven strategies" },
  { value: "90-day", label: "money-back guarantee" },
];

const FAQS: { q: string; a: string }[] = [
  { q: "Is this really free?", a: "Yes — completely free, no credit card needed. The webinar teaches the full system. If you want Visibloom to do the work for you, we'll show your options at the end." },
  { q: "How long is the webinar?", a: "52 minutes. It covers the problem, the cause, the fix, three real case studies, and your options — no filler." },
  { q: "Do I need to be tech-savvy?", a: "Not at all. The webinar is built for practice owners, not developers. Visibloom handles the technical work for you." },
  { q: "When can I watch?", a: "Right away. Register and you'll get instant access to watch at your own pace." },
  { q: "Will this work for my practice?", a: "If patients in your area search for a dentist on Google or ask AI, yes. The system works for any local business — the case studies in the webinar prove it." },
];

export default function WebinarPage() {
  return (
    <div className="min-h-dvh">
      <BrandHeader />

      <main>
        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-cream py-12 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-accent/8 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-32 size-[380px] rounded-full bg-lilac/20 blur-3xl" />

          <div className="relative mx-auto grid max-w-[1180px] items-start gap-10 px-5 lg:grid-cols-[1.15fr_.85fr] lg:gap-14">
            <div>
              <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Free webinar for dentists</p>
              <h1 className="mt-4 font-display text-[36px] leading-[1.08] font-bold sm:text-[52px]">
                Are Your Patients Finding You on <span className="text-accent">AI</span>?
              </h1>
              <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-ink/80">
                52 minutes that could change how patients discover your practice. Learn why patients now ask ChatGPT,
                Gemini and Google AI <em>before</em> choosing a dentist&nbsp;&mdash; and what to do about it.
              </p>

              <div className="mt-8 flex flex-wrap gap-5 text-[13px] font-semibold text-muted">
                <span className="flex items-center gap-1.5"><Check /> Free — no credit card</span>
                <span className="flex items-center gap-1.5"><Check /> Instant access</span>
                <span className="flex items-center gap-1.5"><Check /> 52 min, no filler</span>
              </div>

              {/* Mobile form (shows below hero text on small screens) */}
              <div className="mt-10 lg:hidden">
                <FormCard />
              </div>
            </div>

            {/* Desktop form card */}
            <div className="hidden lg:block">
              <FormCard />
            </div>
          </div>
        </section>

        {/* ── Stats bar ── */}
        <section className="border-y border-line bg-cream2">
          <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-center gap-8 px-5 py-6 sm:gap-16 sm:py-8">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="font-display text-2xl font-bold text-accent sm:text-3xl">{s.value}</p>
                <p className="mt-0.5 text-xs font-semibold tracking-wide text-muted uppercase">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── What you'll learn ── */}
        <section className="bg-cream py-16 sm:py-24">
          <div className="mx-auto max-w-[1180px] px-5">
            <Reveal>
              <p className="text-center text-xs font-bold tracking-[.18em] text-accent uppercase">What you&rsquo;ll learn</p>
              <h2 className="mx-auto mt-3 max-w-[640px] text-center font-display text-3xl font-bold sm:text-4xl">
                Five chapters. Zero fluff. <span className="text-accent">Real results.</span>
              </h2>
            </Reveal>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CHAPTERS.map((ch, i) => (
                <Reveal key={ch.num} delay={i * 80}>
                  <div className="flex h-full flex-col rounded-[22px] border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                    <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent/10 text-sm font-bold text-accent">{ch.num}</span>
                    <h3 className="mt-3 font-display text-lg font-bold">{ch.title}</h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-muted">{ch.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Case studies ── */}
        <section className="border-y border-line bg-cream2 py-16 sm:py-24">
          <div className="mx-auto max-w-[1180px] px-5">
            <Reveal>
              <p className="text-center text-xs font-bold tracking-[.18em] text-accent uppercase">Featured in the webinar</p>
              <h2 className="mx-auto mt-3 max-w-[560px] text-center font-display text-3xl font-bold sm:text-4xl">
                Real businesses. <span className="text-accent">Real results.</span>
              </h2>
            </Reveal>

            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              {CASES.map((c, i) => (
                <Reveal key={c.name} delay={i * 100}>
                  <div className="rounded-[22px] border border-line bg-white p-6">
                    <p className="text-xs font-semibold text-muted">{c.type}</p>
                    <h3 className="mt-2 font-display text-lg font-bold">{c.name}</h3>
                    <div className="mt-4 flex items-start gap-2.5">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-good/10 text-xs text-good">&#10003;</span>
                      <p className="text-[14px] leading-relaxed text-ink/80">{c.result}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Who this is for ── */}
        <section className="bg-cream py-16 sm:py-24">
          <div className="mx-auto max-w-[720px] px-5 text-center">
            <Reveal>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                Built for dentists who want <span className="text-accent">more patients</span>
              </h2>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">
                Whether you run a solo practice or a multi-location group, this webinar shows you exactly how AI search works,
                why your competitors might already be ahead, and the step-by-step system to get your practice recommended by
                ChatGPT, Gemini, Perplexity and Google AI Overviews.
              </p>
            </Reveal>

            <Reveal delay={100}>
              <div className="mt-10 grid gap-4 text-left sm:grid-cols-2">
                {[
                  "Solo practitioners looking for more new patients",
                  "Multi-location groups scaling visibility",
                  "Practice managers handling marketing",
                  "Any dentist tired of paying for ads that don't convert",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/10 text-xs text-accent">&#10003;</span>
                    <span className="text-[14px] leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="border-t border-line bg-cream2 py-16 sm:py-24">
          <div className="mx-auto max-w-[720px] px-5">
            <Reveal>
              <h2 className="text-center font-display text-3xl font-bold sm:text-4xl">Frequently asked questions</h2>
            </Reveal>

            <div className="mt-10 space-y-3">
              {FAQS.map((f, i) => (
                <Reveal key={f.q} delay={i * 60}>
                  <details className="group rounded-2xl border border-line bg-white">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-[15px] font-semibold select-none">
                      {f.q}
                      <span className="shrink-0 text-lg text-muted transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <div className="px-5 pb-5 text-[14px] leading-relaxed text-muted">{f.a}</div>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="bg-accent py-16 sm:py-20">
          <div className="mx-auto max-w-[600px] px-5 text-center text-white">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">Ready to get found by AI?</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-white/80">
              Register now and get instant access to the full 52-minute webinar. Free, no credit card, no commitment.
            </p>
            <a
              href="#register"
              className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-8 text-[15px] font-semibold text-accent shadow-lg transition hover:bg-cream"
            >
              Watch the free webinar &rarr;
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

/* ── Helpers ── */

function FormCard() {
  return (
    <div id="register" className="rounded-[24px] border border-line bg-white p-6 shadow-[0_24px_60px_-34px_rgba(21,19,15,.35)] sm:p-7">
      <WebinarForm />
    </div>
  );
}

function Check() {
  return (
    <svg className="size-4 text-good" fill="none" viewBox="0 0 16 16">
      <circle cx="8" cy="8" r="8" fill="currentColor" fillOpacity=".12" />
      <path d="M5 8.5l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
