import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand, DirectoryShell, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { TERMS, termBySlug, type Term } from "@/lib/tools/glossary";
import { TOOLS_UPDATED } from "@/lib/tools/types";

export function generateStaticParams() {
  return TERMS.map((t) => ({ term: t.slug }));
}

const name = (t: Term) => t.term.replace(/\s*\(.*\)$/, "");
const title = (t: Term) => `What Is ${t.term}? Definition & Examples`;
const desc = (t: Term) => (t.short.length <= 158 ? t.short : `${t.short.slice(0, 155)}…`);

export async function generateMetadata({ params }: { params: Promise<{ term: string }> }): Promise<Metadata> {
  const t = termBySlug((await params).term);
  if (!t) return {};
  const path = `/geo-glossary/${t.slug}`;
  return {
    title: { absolute: `${title(t)} | Visibloom` },
    description: desc(t),
    keywords: [t.term, `what is ${name(t)}`, `${name(t)} meaning`, `${name(t)} definition`, ...(t.aka ?? [])],
    alternates: { canonical: path },
    openGraph: { title: title(t), description: desc(t), url: path, type: "article", siteName: "Visibloom", images: [{ url: "/og/geo-glossary", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: title(t), description: desc(t), images: ["/og/geo-glossary"] },
  };
}

export default async function TermPage({ params }: { params: Promise<{ term: string }> }) {
  const t = termBySlug((await params).term);
  if (!t) notFound();
  const related = t.related.map(termBySlug).filter((x): x is Term => Boolean(x));
  const sameCat = TERMS.filter((o) => o.cat === t.cat && o.slug !== t.slug && !t.related.includes(o.slug)).slice(0, 4);
  const path = `/geo-glossary/${t.slug}`;

  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["GEO glossary", "/geo-glossary"], [name(t)]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "DefinedTerm", "@id": `${SITE}${path}#term`, name: t.term, alternateName: t.aka, description: t.short, url: `${SITE}${path}`, inDefinedTermSet: `${SITE}/geo-glossary#set` },
          { "@type": "WebPage", name: title(t), url: `${SITE}${path}`, dateModified: TOOLS_UPDATED, mainEntity: { "@id": `${SITE}${path}#term` }, publisher: { "@type": "Organization", name: "Visibloom", url: SITE } },
          crumbsLd([["Visibloom", "/"], ["GEO glossary", "/geo-glossary"], [name(t), path]]),
        ],
      })}
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_320px]">
        <article className="max-w-[720px]">
          <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">GEO glossary · {t.cat}</p>
          <h1 className="mt-2 font-display text-[36px] leading-[1.05] font-bold sm:text-[48px]">What is {t.term}?</h1>
          {t.aka && t.aka.length > 0 && <p className="mt-3 text-sm text-muted">Also called: {t.aka.join(", ")}</p>}
          <p className="mt-6 rounded-[20px] border-l-4 border-accent bg-white px-5 py-4 text-lg leading-relaxed font-medium">{t.short}</p>
          {t.body.map((p) => (
            <p key={p} className="mt-5 text-[17px] leading-relaxed text-ink/85">
              {p}
            </p>
          ))}
          {t.tool && (
            <div className="mt-8 rounded-[20px] bg-cream2 p-5">
              <p className="text-sm font-semibold">Try it free</p>
              <Link href={t.tool[1]} className="mt-1 inline-block font-display text-xl font-bold text-accent hover:underline">
                {t.tool[0]} →
              </Link>
            </div>
          )}
        </article>
        <aside className="grid content-start gap-4">
          {related.length > 0 && (
            <div className="rounded-[24px] bg-white p-6">
              <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">Related terms</p>
              <ul className="mt-3 grid gap-3">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/geo-glossary/${r.slug}`} className="font-semibold hover:text-accent">
                      {r.term}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {sameCat.length > 0 && (
            <div className="rounded-[24px] bg-white p-6">
              <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">More in {t.cat}</p>
              <ul className="mt-3 grid gap-3">
                {sameCat.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/geo-glossary/${r.slug}`} className="font-semibold hover:text-accent">
                      {r.term}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/geo-glossary" className="text-sm font-semibold text-accent hover:underline">
            ← All terms
          </Link>
        </aside>
      </div>
      <CtaBand title="Is AI recommending your business?" lead="Check ChatGPT, Perplexity and Google’s AI for the questions your customers ask. Free." href="/geo-rank-tracker" label="Check my AI rankings" />
    </DirectoryShell>
  );
}
