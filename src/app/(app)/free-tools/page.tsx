import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader } from "@/components/app/brand-header";
import { SiteFooter } from "@/components/app/site-footer";
import { EngineLogo } from "@/components/app/engine-logo";
import { TOOL_PAGES } from "@/lib/tools";

export const metadata: Metadata = {
  title: { absolute: "Free AI Visibility Tools: ChatGPT, Perplexity, Gemini & Google AI Overviews | Visibloom" },
  description: "Free tools to check how AI search sees your business: ChatGPT, Perplexity, Gemini and Google AI Overviews visibility trackers, AI competitor analysis, a GEO rank tracker, an AI readiness checker, AI crawler checker, llms.txt, schema and robots.txt generators, and a full AI visibility audit.",
  alternates: { canonical: "/free-tools" },
};

const SITE = "https://www.visibloom.ai";
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ItemList",
      name: "Visibloom free AI visibility tools",
      itemListElement: [...TOOL_PAGES.map((t) => ({ slug: t.slug, name: t.label })), { slug: "free-ai-audit", name: "Free AI Visibility Audit" }].map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `${SITE}/${t.slug}` })),
    },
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
          <Link href="/login" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
            Sign in
          </Link>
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
          {TOOL_PAGES.filter((t) => t.kind === "utility").map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="inline-grid h-7 min-w-7 place-items-center rounded-full bg-black px-2 font-mono text-[11px] font-bold text-white">{t.badge}</span>
              <h3 className="mt-3 font-display text-xl font-bold group-hover:text-accent">{t.label}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.lead}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-accent">Open the tool →</span>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
