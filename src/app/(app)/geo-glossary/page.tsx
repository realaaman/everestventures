import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, DirectoryShell, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { CATS, TERMS } from "@/lib/tools/glossary";

const TITLE = "GEO Glossary: AI Search & AI Visibility Terms";
const DESC = "Plain-English GEO glossary: generative engine optimization, AI Overviews, AI share of voice, llms.txt, query fan-out, AI crawlers and more, defined for business owners.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | Visibloom` },
  description: DESC,
  keywords: ["GEO glossary", "AI search glossary", "generative engine optimization terms", "AI SEO glossary", "LLM SEO terms", "AI visibility glossary", "what is GEO", "AEO vs GEO"],
  alternates: { canonical: "/geo-glossary" },
  openGraph: { title: TITLE, description: DESC, url: "/geo-glossary", type: "website", siteName: "Visibloom", images: [{ url: "/og/geo-glossary", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og/geo-glossary"] },
};

export default function GlossaryPage() {
  const sorted = [...TERMS].sort((a, b) => a.term.localeCompare(b.term));
  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["Free tools", "/free-tools"], ["GEO glossary"]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "DefinedTermSet", "@id": `${SITE}/geo-glossary#set`, name: "Visibloom GEO glossary", description: DESC, url: `${SITE}/geo-glossary`, hasDefinedTerm: TERMS.map((t) => ({ "@type": "DefinedTerm", name: t.term, description: t.short, url: `${SITE}/geo-glossary/${t.slug}` })) },
          crumbsLd([["Visibloom", "/"], ["Free tools", "/free-tools"], ["GEO glossary", "/geo-glossary"]]),
        ],
      })}
      <p className="mt-5 text-xs font-bold tracking-[.18em] text-accent uppercase">Glossary</p>
      <h1 className="mt-2 max-w-[22ch] font-display text-[40px] leading-[1.02] font-bold sm:text-[56px]">
        GEO &amp; AI search <span className="text-accent">glossary</span>
      </h1>
      <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-muted">
        The words behind AI visibility, explained in plain English for business owners. {TERMS.length} terms, from generative engine optimization to query fan-out.
      </p>

      <nav aria-label="Categories" className="mt-8 flex flex-wrap gap-2">
        {CATS.map((c) => (
          <a key={c} href={`#${c.toLowerCase().replace(/[^a-z]+/g, "-")}`} className="inline-flex h-9 items-center rounded-full bg-white px-4 text-sm font-semibold hover:text-accent">
            {c}
          </a>
        ))}
      </nav>

      {CATS.map((c) => (
        <section key={c} id={c.toLowerCase().replace(/[^a-z]+/g, "-")} className="mt-12 scroll-mt-6">
          <h2 className="font-display text-[26px] font-bold">{c}</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sorted
              .filter((t) => t.cat === c)
              .map((t) => (
                <Link key={t.slug} href={`/geo-glossary/${t.slug}`} className="group rounded-[20px] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                  <h3 className="font-display text-lg font-bold group-hover:text-accent">{t.term}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.short}</p>
                </Link>
              ))}
          </div>
        </section>
      ))}
      <CtaBand title="See your AI visibility, not just the theory" lead="Ask ChatGPT, Perplexity and Google’s AI what your customers ask. Free." href="/geo-rank-tracker" label="Check my AI rankings" />
    </DirectoryShell>
  );
}
