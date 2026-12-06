import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand, DirectoryShell, FaqList, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { INDUSTRIES, INDUSTRY_UPDATED, industryBySlug, type Industry } from "@/lib/industries";
import { VISIBLOOM } from "@/lib/compare";

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ industry: i.slug }));
}

const title = (i: Industry) => `AI visibility for ${i.name}: how customers find you | Visibloom`;
const desc = (i: Industry) => `How ${i.name} get recommended by ChatGPT, Google AI and Gemini: the questions customers ask, what helps, and a free AI visibility scan.`.slice(0, 160);

export async function generateMetadata({ params }: { params: Promise<{ industry: string }> }): Promise<Metadata> {
  const i = industryBySlug((await params).industry);
  if (!i) return {};
  const path = `/for/${i.slug}`;
  return {
    title: { absolute: title(i) },
    description: desc(i),
    alternates: { canonical: path },
    openGraph: { title: title(i), description: desc(i), url: path, type: "article", siteName: "Visibloom", images: [{ url: "/og/compare", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: title(i), description: desc(i), images: ["/og/compare"] },
  };
}

export default async function IndustryPage({ params }: { params: Promise<{ industry: string }> }) {
  const i = industryBySlug((await params).industry);
  if (!i) notFound();
  const path = `/for/${i.slug}`;
  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["Industries", "/for"], [i.name]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "Article", headline: title(i), description: desc(i), url: `${SITE}${path}`, dateModified: INDUSTRY_UPDATED, datePublished: INDUSTRY_UPDATED, author: { "@type": "Organization", name: "Visibloom", url: SITE }, publisher: { "@type": "Organization", name: "Visibloom", url: SITE } },
          { "@type": "FAQPage", mainEntity: i.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
          crumbsLd([["Visibloom", "/"], ["Industries", "/for"], [i.name, path]]),
        ],
      })}
      <div className="mt-6 max-w-[820px]">
        <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">For {i.name}</p>
        <h1 className="mt-2 font-display text-[36px] leading-[1.05] font-bold sm:text-[52px]">How AI recommends {i.name}</h1>
        <p className="mt-5 text-[17px] leading-relaxed text-ink/85">{i.intro}</p>
        <p className="mt-3 text-sm text-muted">Updated {INDUSTRY_UPDATED}. Visibloom checks {VISIBLOOM.engines}.</p>

        <h2 className="mt-12 font-display text-3xl font-bold">What customers ask AI</h2>
        <ul className="mt-4 grid gap-2 text-[17px] leading-relaxed text-ink/85">
          {i.asks.map((q) => (
            <li key={q} className="flex gap-3">
              <span className="text-accent">“</span>
              {q}
            </li>
          ))}
        </ul>

        <h2 className="mt-12 font-display text-3xl font-bold">What helps a {i.singular} get recommended</h2>
        <ul className="mt-4 grid gap-3 text-[17px] leading-relaxed text-ink/85">
          {i.helps.map((h) => (
            <li key={h} className="flex gap-3">
              <span className="mt-1 text-good">✓</span>
              {h}
            </li>
          ))}
        </ul>

        <h2 className="mt-12 font-display text-3xl font-bold">How Visibloom helps</h2>
        <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
          Visibloom checks what AI says about your {i.singular} today, then builds the pages and profile fixes above from your own website and reviews, so you can review them before anything goes live. <Link href="/scan" className="font-semibold text-accent hover:underline">Run the free scan</Link> to see where you stand.
        </p>

        <h2 className="mt-12 font-display text-3xl font-bold">Questions {i.name} ask</h2>
        <FaqList faq={i.faq} />
      </div>
      <div className="mt-12 max-w-[820px] text-sm">
        <p className="font-semibold">Other industries</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {INDUSTRIES.filter((o) => o.slug !== i.slug).map((o) => (
            <li key={o.slug}>
              <Link href={`/for/${o.slug}`} className="inline-block rounded-full bg-white px-3 py-1.5 hover:text-accent">
                {o.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <CtaBand title={`See if AI recommends your ${i.singular}`} lead="Free AI visibility scan. No card. About a minute." href="/scan" label="Run my free scan" />
    </DirectoryShell>
  );
}
