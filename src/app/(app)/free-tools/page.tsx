import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader } from "@/components/app/brand-header";
import { SiteFooter } from "@/components/app/site-footer";
import { EngineLogo } from "@/components/app/engine-logo";
import { REVIEW_SLUGS, TOOL_PAGES, WRITER_SLUGS } from "@/lib/tools";

export const metadata: Metadata = {
  title: { absolute: "Free AI SEO & GEO Tools for Your Business | Visibloom" },
  description: "Free AI SEO and GEO tools: ChatGPT, Perplexity, Gemini and Google AI Overviews trackers, AI readiness and crawler checkers, llms.txt, schema and robots.txt generators.",
  alternates: { canonical: "/free-tools" },
  openGraph: { title: "Free AI SEO & GEO Tools for Your Business", url: "/free-tools", type: "website", siteName: "Visibloom", images: [{ url: "/og/free-tools", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og/free-tools"] },
};

const FAQ: [string, string][] = [
  ["Are these AI visibility tools really free?", "Yes. Every tool on this page is free to use with no credit card and no signup. Some have fair daily or hourly limits so everyone gets fast results."],
  ["Which tool should I start with?", "Start with the free AI visibility audit for the full picture, or the GEO rank tracker if you already know the questions customers ask. If AI never mentions you, run the AI readiness checker to see whether your website is holding you back."],
  ["What is GEO (generative engine optimization)?", "GEO is the work of getting your business mentioned, recommended and cited in AI answers from ChatGPT, Gemini, Perplexity, Claude and Google’s AI Overviews and AI Mode. It builds on SEO but measures answers, not rankings."],
  ["How is AI visibility different from SEO?", "SEO tools measure where your pages rank in a list of links. AI visibility tools measure whether AI assistants name you in their answers, how they describe you and which sources they cite."],
  ["Which AI platforms do the trackers cover?", "ChatGPT, Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude."],
  ["Do the website tools change anything on my site?", "No. The checkers only read public pages, and the generators give you files and code to add yourself."],
  ["How do I improve my AI visibility after a check?", "Fix anything blocking AI crawlers, add clear pages for each service and common question, keep your business details consistent, and earn mentions on the review sites and directories AI cites. Visibloom’s plans track this weekly and help with the fixes."],
];

const SITE = "https://www.visibloom.ai";
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ItemList",
      name: "Visibloom free AI visibility tools",
      itemListElement: [...TOOL_PAGES.map((t) => ({ slug: t.slug, name: t.label })), { slug: "free-ai-audit", name: "Free AI Visibility Audit" }].map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `${SITE}/${t.slug}` })),
    },
    { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Visibloom", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Free tools", item: `${SITE}/free-tools` },
      ],
    },
  ],
};

export default function FreeToolsPage() {
  return (
    <div className="min-h-dvh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <BrandHeader
        right={
          <div className="flex items-center gap-2">
            <Link href="/login" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
              Sign in
            </Link>
            <Link href="/signup" className="inline-flex h-10 items-center rounded-full bg-black px-4 text-white hover:bg-accent text-sm font-semibold">
              Sign up
            </Link>
          </div>
        }
      />
      <main className="mx-auto max-w-[1180px] px-5 py-12 lg:py-20">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-accent">
            Visibloom
          </Link>
          {" / "}
          <span aria-current="page">Free tools</span>
        </nav>
        <h1 className="mt-5 max-w-[20ch] font-display text-[40px] leading-[1.02] font-bold sm:text-[56px]">
          Free AI visibility tools <span className="text-accent">for your business</span>
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted">
          Find out whether ChatGPT, Perplexity, Gemini and Google’s AI recommend your business, who they recommend instead, and what to fix. Every tool is free, with no card and no signup, and every report covers all six AI platforms we track.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Link href="/free-ai-audit" className="group rounded-[24px] bg-black p-6 text-white transition hover:-translate-y-0.5">
            <p className="text-xs font-bold tracking-[.16em] text-accent uppercase">Start here</p>
            <h2 className="mt-2 font-display text-xl font-bold">Free AI Visibility Audit</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-white/70">The full picture: your score on every AI platform, competitors, sources and a ranked fix list.</p>
            <span className="mt-4 inline-block text-sm font-semibold text-accent">Run the audit →</span>
          </Link>
          {TOOL_PAGES.filter((t) => t.kind !== "utility").map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center gap-2">{t.engine ? <EngineLogo engine={t.engine} className="size-6" /> : <span className="grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-white">{t.badge ?? "vs"}</span>}</div>
              <h2 className="mt-3 font-display text-xl font-bold group-hover:text-accent">{t.label}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.lead}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-accent">Open the tool →</span>
            </Link>
          ))}
        </div>

        <h2 className="mt-16 font-display text-[28px] leading-[1.1] font-bold sm:text-[36px]">
          Make your website <span className="text-accent">AI-ready</span>
        </h2>
        <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-muted">Instant checks and generators for the files and markup AI relies on. Results in seconds, right on the page.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TOOL_PAGES.filter((t) => t.kind === "utility" && !WRITER_SLUGS.includes(t.slug) && !REVIEW_SLUGS.includes(t.slug)).map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="inline-grid h-7 min-w-7 place-items-center rounded-full bg-black px-2 font-mono text-[11px] font-bold text-white">{t.badge}</span>
              <h3 className="mt-3 font-display text-xl font-bold group-hover:text-accent">{t.label}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.lead}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-accent">Open the tool →</span>
            </Link>
          ))}
        </div>

        <h2 className="mt-16 font-display text-[28px] leading-[1.1] font-bold sm:text-[36px]">
          Write content <span className="text-accent">AI can quote</span>
        </h2>
        <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-muted">Free AI writers for the pages, replies and profiles customers and AI read. They only use the facts you give them; anything missing becomes a [placeholder].</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TOOL_PAGES.filter((t) => WRITER_SLUGS.includes(t.slug)).map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="inline-grid h-7 min-w-7 place-items-center rounded-full bg-black px-2 font-mono text-[11px] font-bold text-white">{t.badge}</span>
              <h3 className="mt-3 font-display text-xl font-bold group-hover:text-accent">{t.label}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.lead}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-accent">Open the tool →</span>
            </Link>
          ))}
        </div>

        <h2 className="mt-16 font-display text-[28px] leading-[1.1] font-bold sm:text-[36px]">
          Win locally: <span className="text-accent">listings &amp; reviews</span>
        </h2>
        <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-muted">Your Google listing and reviews shape what customers and AI say about you. Audit the listing, keep your details consistent and get more reviews the right way.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TOOL_PAGES.filter((t) => REVIEW_SLUGS.includes(t.slug)).map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="inline-grid h-7 min-w-7 place-items-center rounded-full bg-black px-2 font-mono text-[11px] font-bold text-white">{t.badge}</span>
              <h3 className="mt-3 font-display text-xl font-bold group-hover:text-accent">{t.label}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.lead}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-accent">Open the tool →</span>
            </Link>
          ))}
        </div>

        <h2 className="mt-16 font-display text-[28px] leading-[1.1] font-bold sm:text-[36px]">
          Free <span className="text-accent">references</span>
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Link href="/ai-bots" className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
            <h3 className="font-display text-xl font-bold group-hover:text-accent">AI crawler directory</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">Every major AI bot, from GPTBot to Google-Extended: who runs it, what it does, and whether to allow or block it.</p>
            <span className="mt-4 inline-block text-sm font-semibold text-accent">Browse the bots →</span>
          </Link>
          <Link href="/geo-glossary" className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
            <h3 className="font-display text-xl font-bold group-hover:text-accent">GEO &amp; AI search glossary</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">Plain-English definitions of the terms behind AI visibility, from AI Overviews to query fan-out.</p>
            <span className="mt-4 inline-block text-sm font-semibold text-accent">Read the glossary →</span>
          </Link>
        </div>

        <section aria-labelledby="what-are-ai-visibility-tools" className="mt-20 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 id="what-are-ai-visibility-tools" className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">
              What are AI visibility tools?
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
              More customers now ask ChatGPT, Gemini, Perplexity or Google’s AI who to choose instead of scrolling through search results. AI visibility tools show whether those answers mention your business, how they describe you, which competitors they recommend instead and which websites they trust as sources.
            </p>
            <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
              Visibloom’s free tools come in two kinds. <strong>Trackers</strong> ask the AI platforms real customer questions and measure the answers. <strong>Website tools</strong> check and fix the technical side: whether AI crawlers can get in, whether your content is readable, and the files and markup AI relies on.
            </p>
          </div>
          <div>
            <h2 className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">A simple order to use them in</h2>
            <ol className="mt-4 grid gap-3 text-[16px] leading-relaxed">
              {[
                ["Measure", "Run the free audit or the GEO rank tracker to see where you stand today."],
                ["Unblock", "Use the AI crawler checker and the robots.txt generator so AI bots can read your site."],
                ["Clarify", "Run the AI readiness checker, then add schema markup and an llms.txt."],
                ["Compete", "Use AI competitor analysis to find the sources and questions where rivals beat you."],
                ["Track", "Re-check monthly, or let Visibloom track and improve it every week."],
              ].map(([k, d], i) => (
                <li key={k} className="flex gap-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white">{i + 1}</span>
                  <span className="pt-1">
                    <strong>{k}.</strong> {d}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="free-tools-faq" className="mt-20 max-w-[860px]">
          <h2 id="free-tools-faq" className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">
            Frequently asked questions
          </h2>
          <div className="mt-6 grid gap-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-2xl bg-white p-5 open:shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                  <h3 className="font-display text-[17px] font-bold">{q}</h3>
                  <span className="text-xl text-accent transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
