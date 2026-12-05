import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand, DirectoryShell, FaqList, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { COMPARE_CHECKED, COMPARE_CHECKED_LABEL, COMPETITORS, VISIBLOOM, competitorBySlug, type Competitor } from "@/lib/compare";

export function generateStaticParams() {
  return COMPETITORS.map((c) => ({ slug: c.slug }));
}

const title = (c: Competitor) => `Visibloom vs ${c.name}: Which Is Better in 2026?`;
const desc = (c: Competitor) => `Visibloom vs ${c.name} compared: price, AI engines tracked, website builder, content and reviews. An honest look at which fits a local business.`.slice(0, 160);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = competitorBySlug((await params).slug);
  if (!c) return {};
  const path = `/compare/${c.slug}`;
  return {
    title: { absolute: `${title(c)} | Visibloom` },
    description: desc(c),
    keywords: [`visibloom vs ${c.name.toLowerCase()}`, `${c.name.toLowerCase()} alternative`, `${c.name.toLowerCase()} alternatives`, `${c.name.toLowerCase()} pricing`, `${c.name.toLowerCase()} review`, "ai visibility tool for local business"],
    alternates: { canonical: path },
    openGraph: { title: title(c), description: desc(c), url: path, type: "article", siteName: "Visibloom", images: [{ url: "/og/compare", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: title(c), description: desc(c), images: ["/og/compare"] },
  };
}

const TOC: [string, string][] = [
  ["at-a-glance", "At a glance"],
  ["what-it-does-well", "What it does well"],
  ["how-visibloom-is-different", "How Visibloom is different"],
  ["pricing", "Pricing compared"],
  ["who-should-choose", "Who should choose which"],
  ["faq", "FAQ"],
  ["sources", "Sources"],
];

export default async function ComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = competitorBySlug((await params).slug);
  if (!c) notFound();
  const path = `/compare/${c.slug}`;
  const rows: [string, string, string][] = [
    ["Starting price", VISIBLOOM.price, c.price],
    ["Try it", VISIBLOOM.trial, c.trial],
    ["AI engines checked", VISIBLOOM.engines, c.engines],
    ["Website built from your reviews", VISIBLOOM.site, c.site],
    ["SEO pages written for you", VISIBLOOM.content, c.content],
    ["Reviews and Google profile", VISIBLOOM.reviews, c.reviews],
    ["Best for", VISIBLOOM.bestFor, c.bestFor],
  ];
  const others = COMPETITORS.filter((o) => o.slug !== c.slug);

  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["Compare", "/compare"], [`Visibloom vs ${c.name}`]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "Article", headline: title(c), description: desc(c), url: `${SITE}${path}`, dateModified: COMPARE_CHECKED, datePublished: COMPARE_CHECKED, author: { "@type": "Organization", name: "Visibloom", url: SITE }, publisher: { "@type": "Organization", name: "Visibloom", url: SITE }, about: [{ "@type": "SoftwareApplication", name: "Visibloom", url: SITE }, { "@type": "SoftwareApplication", name: c.name, url: c.url }] },
          { "@type": "FAQPage", mainEntity: c.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
          crumbsLd([["Visibloom", "/"], ["Compare", "/compare"], [`Visibloom vs ${c.name}`, path]]),
        ],
      })}
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_280px]">
        <article className="min-w-0 max-w-[820px]">
          <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Compare</p>
          <h1 className="mt-2 font-display text-[36px] leading-[1.05] font-bold sm:text-[52px]">
            Visibloom vs {c.name}
          </h1>
          <p className="mt-3 text-sm text-muted">
            Updated {COMPARE_CHECKED_LABEL} · Facts about {c.name} come from its own website (sources below)
          </p>
          <p className="mt-6 text-[17px] leading-relaxed text-ink/85">
            {c.name} is {c.what}. Visibloom gets local businesses recommended by ChatGPT, Gemini, Perplexity and Google’s AI: it checks what AI says about you, then builds a website from your Google reviews, writes pages that answer customer questions, and helps with reviews and your Google profile.
          </p>

          <div className="mt-8 rounded-[20px] border-l-4 border-accent bg-white px-6 py-5">
            <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">Key takeaways</p>
            <ul className="mt-3 grid gap-2 text-[16px] leading-relaxed">
              {c.takeaways.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="text-accent">•</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <h2 id="at-a-glance" className="mt-12 scroll-mt-24 font-display text-3xl font-bold">
            Visibloom vs {c.name} at a glance
          </h2>
          <div className="mt-5 overflow-x-auto rounded-[22px] border border-line bg-card">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-line bg-cream">
                  <th className="px-5 py-4" />
                  <th className="px-5 py-4 font-display text-lg text-accent">Visibloom</th>
                  <th className="px-5 py-4 font-display text-lg">{c.name}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([k, v, o]) => (
                  <tr key={k} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="px-5 py-4 font-semibold">
                      {k}
                    </th>
                    <td className="px-5 py-4 text-ink/90">{v}</td>
                    <td className="px-5 py-4 text-muted">{o}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 id="what-it-does-well" className="mt-12 scroll-mt-24 font-display text-3xl font-bold">
            What {c.name} does well
          </h2>
          <ul className="mt-4 grid gap-3 text-[17px] leading-relaxed text-ink/85">
            {c.strengths.map((s) => (
              <li key={s} className="flex gap-3">
                <span className="mt-1 text-good">✓</span>
                {s}
              </li>
            ))}
          </ul>

          <h2 id="how-visibloom-is-different" className="mt-12 scroll-mt-24 font-display text-3xl font-bold">
            How Visibloom is different
          </h2>
          <ul className="mt-4 grid gap-3 text-[17px] leading-relaxed text-ink/85">
            {c.differences.map((s) => (
              <li key={s} className="flex gap-3">
                <span className="mt-1 text-accent">→</span>
                {s}
              </li>
            ))}
          </ul>

          <h2 id="pricing" className="mt-12 scroll-mt-24 font-display text-3xl font-bold">
            Pricing compared
          </h2>
          <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
            <strong>{c.name}:</strong> {c.price}. {c.trial}.
          </p>
          <p className="mt-3 text-[17px] leading-relaxed text-ink/85">
            <strong>Visibloom:</strong> Starter $49, Pro $99 and Growth $249 a month (or two months free yearly), with a 7-day free trial and a {VISIBLOOM.guarantee}. The AI visibility scan is free with no card. <Link href="/plans" className="font-semibold text-accent hover:underline">See plans</Link>.
          </p>

          <h2 id="who-should-choose" className="mt-12 scroll-mt-24 font-display text-3xl font-bold">
            Who should choose which
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[22px] bg-white p-6">
              <p className="font-display text-xl font-bold">Choose {c.name} if…</p>
              <ul className="mt-3 grid gap-2 text-[15px] leading-relaxed text-ink/85">
                {c.chooseThem.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[22px] bg-black p-6 text-white">
              <p className="font-display text-xl font-bold">Choose Visibloom if…</p>
              <ul className="mt-3 grid gap-2 text-[15px] leading-relaxed text-white/85">
                {c.chooseUs.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>
          </div>

          <h2 id="faq" className="mt-12 scroll-mt-24 font-display text-3xl font-bold">
            Visibloom vs {c.name}: FAQ
          </h2>
          <FaqList faq={c.faq} />

          <h2 id="sources" className="mt-12 scroll-mt-24 font-display text-2xl font-bold">
            Sources
          </h2>
          <p className="mt-2 text-sm text-muted">Checked {COMPARE_CHECKED_LABEL}. Prices and features change, so check {c.name}’s site before you decide.</p>
          <ul className="mt-3 grid gap-1 text-sm">
            {c.sources.map(([label, url]) => (
              <li key={url}>
                <a href={url} rel="nofollow noopener" target="_blank" className="text-accent hover:underline">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </article>

        <aside className="grid content-start gap-4 lg:sticky lg:top-6">
          <nav className="rounded-[24px] bg-white p-6" aria-label="On this page">
            <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">On this page</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {TOC.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="font-semibold hover:text-accent">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="rounded-[24px] bg-white p-6">
            <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">More comparisons</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={`/compare/${o.slug}`} className="font-semibold hover:text-accent">
                    Visibloom vs {o.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[24px] bg-cream2 p-6">
            <p className="text-sm font-semibold">Free tools</p>
            <ul className="mt-2 grid gap-2 text-sm">
              <li><Link href="/geo-rank-tracker" className="hover:text-accent">GEO rank tracker</Link></li>
              <li><Link href="/chatgpt-visibility-tracker" className="hover:text-accent">ChatGPT visibility tracker</Link></li>
              <li><Link href="/ai-competitor-analysis" className="hover:text-accent">AI competitor analysis</Link></li>
            </ul>
          </div>
        </aside>
      </div>
      <CtaBand title="See if ChatGPT recommends your business" lead="Free AI visibility scan. No card. About a minute." href="/scan" label="Run my free scan" />
    </DirectoryShell>
  );
}
