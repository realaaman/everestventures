import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { AuditForm } from "@/app/(app)/free-ai-audit/form";
import { BrandHeader } from "@/components/app/brand-header";
import { SiteFooter } from "@/components/app/site-footer";
import { EngineLogo } from "@/components/app/engine-logo";
import { TOOL_PAGES, WRITER_SLUGS } from "@/lib/tools";
import { TOOLS_PUBLISHED, TOOLS_UPDATED, type Block, type ToolPage } from "@/lib/tools/types";

// The layout every free tool page shares: hero with the free-check form, a
// table of contents (sticky beside the article on desktop, collapsible on
// mobile), the guide's sections, FAQ and a closing call to action. Content
// lives in src/lib/tools/pages/*. Everything renders on the server.

const SITE = "https://www.visibloom.ai";
const ALL_ENGINES = ["chatgpt", "google_aio", "google_ai_mode", "gemini", "perplexity", "claude"] as const;
const LINK = /\[([^\]]+)\]\((\/[^)]*)\)/g;

/** Text with [words](/path) links turned into real links. */
function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    out.push(text.slice(last, m.index));
    out.push(
      <Link key={m.index} href={m[2]} className="font-semibold text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent">
        {m[1]}
      </Link>,
    );
    last = (m.index ?? 0) + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}
const plain = (text: string) => text.replace(LINK, "$1");

export function toolMetadata(t: ToolPage): Metadata {
  const path = `/${t.slug}`;
  return {
    title: { absolute: `${t.title} | Visibloom` },
    description: t.description,
    keywords: t.keywords,
    alternates: { canonical: path },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 } },
    openGraph: { title: t.title, description: t.description, url: path, type: "website", siteName: "Visibloom", locale: "en_US", images: [{ url: `/og/${t.slug}`, width: 1200, height: 630, alt: t.label }] },
    twitter: { card: "summary_large_image", title: t.title, description: t.description, images: [`/og/${t.slug}`] },
    other: { "article:modified_time": t.updated ?? TOOLS_UPDATED },
  };
}

function jsonLd(t: ToolPage) {
  const url = `${SITE}/${t.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE}/#organization`,
        name: "Visibloom",
        url: SITE,
        logo: { "@type": "ImageObject", url: `${SITE}/brand/visibloom-logo.png`, width: 352, height: 88 },
      },
      { "@type": "WebSite", "@id": `${SITE}/#website`, name: "Visibloom", url: SITE, publisher: { "@id": `${SITE}/#organization` } },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: t.title,
        description: t.description,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        primaryImageOfPage: { "@type": "ImageObject", url: `${SITE}/og/${t.slug}`, width: 1200, height: 630 },
        datePublished: TOOLS_PUBLISHED,
        dateModified: t.updated ?? TOOLS_UPDATED,
        author: { "@id": `${SITE}/#organization` },
        publisher: { "@id": `${SITE}/#organization` },
        mainEntity: { "@id": `${url}#app` },
        keywords: t.keywords.join(", "),
        hasPart: t.sections.map((x) => ({ "@type": "WebPageElement", name: x.title, url: `${url}#${x.id}` })),
      },
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: `Visibloom ${t.label}`,
        url,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any (web browser)",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        description: t.description,
        featureList: t.heroChecks,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@id": `${SITE}/#organization` },
      },
      { "@type": "FAQPage", mainEntity: t.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: plain(a) } })) },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Visibloom", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Free tools", item: `${SITE}/free-tools` },
          { "@type": "ListItem", position: 3, name: t.label, item: url },
        ],
      },
    ],
  };
}

const wordsIn = (t: ToolPage) =>
  [t.lead, ...t.takeaways, ...t.sections.flatMap((x) => [x.title, ...x.blocks.map((b) => JSON.stringify(b))]), ...t.faq.flat()].join(" ").split(/\s+/).length;
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

function Check() {
  return <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">✓</span>;
}

function BlockView({ b }: { b: Block }) {
  if ("p" in b)
    return (
      <p className="text-[17px] leading-relaxed text-ink/85">
        <Rich text={b.p} />
      </p>
    );
  if ("h3" in b) return <h3 className="mt-3 font-display text-xl font-bold">{b.h3}</h3>;
  if ("note" in b)
    return (
      <p className="rounded-2xl border-l-4 border-accent bg-white px-5 py-4 text-[15px] leading-relaxed">
        <Rich text={b.note} />
      </p>
    );
  if ("cta" in b)
    return (
      <div>
        <a href="#check" className="inline-flex h-12 items-center rounded-full bg-accent px-7 text-[15px] font-semibold text-white hover:bg-accent2">
          {b.cta} →
        </a>
      </div>
    );
  if ("list" in b) {
    if (b.ordered)
      return (
        <ol className="grid gap-4">
          {b.list.map((x, i) => (
            <li key={i} className="flex gap-4 text-[16px] leading-relaxed">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white">{i + 1}</span>
              <span className="pt-1">
                <Rich text={x} />
              </span>
            </li>
          ))}
        </ol>
      );
    return (
      <ul className="grid gap-3">
        {b.list.map((x, i) => (
          <li key={i} className="flex gap-3 text-[16px] leading-relaxed">
            <Check />
            <span>
              <Rich text={x} />
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if ("cards" in b)
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {b.cards.map(([k, d]) => (
          <div key={k} className="rounded-2xl bg-white p-5">
            <h3 className="font-display text-[17px] font-bold">{k}</h3>
            <p className="mt-1 text-[15px] leading-relaxed text-muted">
              <Rich text={d} />
            </p>
          </div>
        ))}
      </div>
    );
  if ("steps" in b)
    return (
      <div className="grid gap-3">
        {b.steps.map(([k, d], i) => (
          <div key={k} className="flex gap-4 rounded-2xl bg-white p-5">
            <div className="font-display text-sm font-bold text-accent">{String(i + 1).padStart(2, "0")}</div>
            <div>
              <h3 className="font-display text-[17px] font-bold">{k}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">
                <Rich text={d} />
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div className="overflow-x-auto rounded-2xl bg-white">
      <table className="w-full min-w-[520px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-line">
            {b.table.head.map((h, i) => (
              <th key={i} className={`p-4 font-semibold ${i === b.table.head.length - 1 && b.table.head.length > 2 ? "text-accent" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.table.rows.map((r, i) => (
            <tr key={i} className="border-b border-line align-top last:border-0">
              {r.map((c, j) => (
                <td key={j} className={`p-4 ${j === 0 ? "font-semibold" : "text-ink/80"}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Toc({ t }: { t: ToolPage }) {
  const items = [...t.sections.map((s) => [s.id, s.title] as const), [t.faqId, "Frequently asked questions"] as const];
  return (
    <ol className="grid gap-0.5 text-[14px]">
      {items.map(([id, title], i) => (
        <li key={id}>
          <a href={`#${id}`} className="flex gap-2.5 rounded-lg px-2 py-1.5 leading-snug text-ink/75 hover:bg-white hover:text-accent">
            <span className="w-5 shrink-0 font-display text-xs font-bold text-accent tabular-nums">{i + 1}</span>
            {title}
          </a>
        </li>
      ))}
    </ol>
  );
}

export function ToolPageView({ t, form }: { t: ToolPage; form?: ReactNode }) {
  const others = TOOL_PAGES.filter((o) => o.slug !== t.slug);
  const kind = t.kind ?? "tracker";
  const writer = (o: ToolPage) => WRITER_SLUGS.includes(o.slug);
  // Same kind of tool first; writers list the other writers before the checkers.
  const near = others.filter((o) => (o.kind ?? "tracker") === kind).sort((a, b) => Number(writer(b) === writer(t)) - Number(writer(a) === writer(t)));

  return (
    <div className="min-h-dvh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(t)).replace(/</g, "\\u003c") }} />
      <BrandHeader
        right={
          <div className="flex items-center gap-2">
            <Link href="/free-tools" className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold hover:text-accent sm:inline-flex">
              Free tools
            </Link>
            <Link href="/report/sample" className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold hover:text-accent md:inline-flex">
              Sample report
            </Link>
            <Link href="/login" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
              Sign in
            </Link>
            <Link href="/signup" className="inline-flex h-10 items-center rounded-full bg-black px-4 text-white hover:bg-accent text-sm font-semibold">
              Sign up
            </Link>
          </div>
        }
      />

      <main>
        {/* Hero + form */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-accent/10 blur-3xl" />
          <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-12 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:py-20">
            <div>
              <nav aria-label="Breadcrumb" className="text-xs text-muted">
                <Link href="/" className="hover:text-accent">
                  Visibloom
                </Link>
                {" / "}
                <Link href="/free-tools" className="hover:text-accent">
                  Free tools
                </Link>
                {" / "}
                <span aria-current="page">{t.label}</span>
              </nav>
              <p className="mt-5 flex items-center gap-2 text-xs font-bold tracking-[.18em] text-accent uppercase">
                {t.engine && <EngineLogo engine={t.engine} className="size-4" />} Free tool
              </p>
              <h1 className="mt-3 font-display text-[40px] leading-[1.02] font-bold sm:text-[56px]">
                {t.h1[0]} <span className="text-accent">{t.h1[1]}</span>
              </h1>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-muted">{t.lead}</p>
              <ul className="mt-6 grid gap-3 text-[16px]">
                {t.heroChecks.map((x) => (
                  <li key={x} className="flex gap-3">
                    <Check />
                    {x}
                  </li>
                ))}
              </ul>
              {!t.engine && kind === "tracker" && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {ALL_ENGINES.map((e) => (
                    <span key={e} className="grid size-10 place-items-center rounded-full bg-white shadow-sm">
                      <EngineLogo engine={e} className="size-5" />
                    </span>
                  ))}
                </div>
              )}
              <p className="mt-7 text-sm font-semibold">{kind === "utility" ? "More free tools for your website:" : t.engine ? "Track your visibility across other AI platforms:" : "Go deeper on one platform:"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {near.slice(0, 6).map((o) => (
                  <Link key={o.slug} href={`/${o.slug}`} className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-semibold shadow-sm hover:text-accent">
                    {o.engine && <EngineLogo engine={o.engine} className="size-4" />} {o.label}
                  </Link>
                ))}
              </div>
            </div>

            <div id="check" className="scroll-mt-24 rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-35px_rgba(21,19,15,.35)] sm:p-8">
              <h2 className="font-display text-2xl font-bold">{t.formTitle}</h2>
              <p className="mt-1 text-sm text-muted">{t.formLead}</p>
              {form ?? <AuditForm cta="Run my free check" source={t.source} />}
              <p className="mt-4 text-center text-xs font-semibold text-ink/70">100% free · No credit card · No signup required</p>
            </div>
          </div>
        </section>

        {/* Instant tools show their results here, full width under the hero. */}
        <div id="tool-results" />

        {/* Guide with table of contents */}
        <div className="bg-cream2">
          <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-14 lg:grid-cols-[280px_minmax(0,1fr)] lg:py-20">
            <aside className="lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto">
              {/* Mobile: collapsed by default */}
              <details className="group rounded-2xl bg-white p-4 lg:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between font-display font-bold">
                  Table of contents
                  <span className="text-xl text-accent transition group-open:rotate-45">+</span>
                </summary>
                <nav aria-label="Table of contents" className="mt-3">
                  <Toc t={t} />
                </nav>
              </details>
              {/* Desktop: always open */}
              <nav aria-label="Table of contents" className="hidden lg:block">
                <p className="px-2 text-xs font-bold tracking-[.16em] text-muted uppercase">Table of contents</p>
                <div className="mt-3">
                  <Toc t={t} />
                </div>
                <a href="#check" className="mt-5 ml-2 inline-flex h-10 items-center rounded-full bg-black px-5 text-sm font-semibold text-white hover:bg-accent">
                  Run a free check
                </a>
              </nav>
            </aside>

            <article className="min-w-0 max-w-[760px]">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                <span className="font-semibold text-ink">By the Visibloom team</span>
                <span aria-hidden>·</span>
                <span>
                  Updated <time dateTime={t.updated ?? TOOLS_UPDATED}>{longDate(t.updated ?? TOOLS_UPDATED)}</time>
                </span>
                <span aria-hidden>·</span>
                <span>{Math.max(5, Math.round(wordsIn(t) / 230))} min read</span>
              </p>
              <aside aria-labelledby="key-takeaways-h" className="mt-5 mb-14 rounded-[24px] border border-accent/20 bg-white p-6 sm:p-7">
                <h2 id="key-takeaways-h" className="font-display text-xl font-bold">
                  Key takeaways
                </h2>
                <ul className="mt-4 grid gap-3">
                  {t.takeaways.map((x, i) => (
                    <li key={i} className="flex gap-3 text-[16px] leading-relaxed">
                      <Check />
                      <span>
                        <Rich text={x} />
                      </span>
                    </li>
                  ))}
                </ul>
              </aside>
              {t.sections.map((s, i) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className={`scroll-mt-6 ${i ? "mt-16" : ""}`}>
                  <h2 id={`${s.id}-h`} className="group font-display text-[28px] leading-[1.12] font-bold sm:text-[34px]">
                    <span className="mr-2 text-accent">{i + 1}.</span>
                    {s.title}
                    <a href={`#${s.id}`} aria-label={`Link to “${s.title}”`} className="ml-2 align-middle text-xl text-faint no-underline opacity-0 transition group-hover:opacity-100 hover:text-accent focus:opacity-100">
                      #
                    </a>
                  </h2>
                  <div className="mt-5 grid gap-5">
                    {s.blocks.map((b, j) => (
                      <Fragment key={j}>
                        <BlockView b={b} />
                      </Fragment>
                    ))}
                  </div>
                </section>
              ))}

              <section id={t.faqId} aria-labelledby={`${t.faqId}-h`} className="mt-16 scroll-mt-6">
                <h2 id={`${t.faqId}-h`} className="font-display text-[28px] leading-[1.12] font-bold sm:text-[34px]">
                  <span className="mr-2 text-accent">{t.sections.length + 1}.</span>
                  Frequently asked questions
                </h2>
                <div className="mt-6 grid gap-3">
                  {t.faq.map(([q, a]) => (
                    <details key={q} className="group rounded-2xl bg-white p-5 open:shadow-sm">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                        <h3 className="font-display text-[17px] font-bold">{q}</h3>
                        <span className="text-xl text-accent transition group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-3 text-[15px] leading-relaxed text-muted">
                        <Rich text={a} />
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            </article>
          </div>
        </div>

        {/* Related tools: descriptive internal links */}
        <section aria-labelledby="related-tools-h" className="mx-auto max-w-[1180px] px-5 pt-16 sm:pt-20">
          <h2 id="related-tools-h" className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">
            Related free tools
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...near, ...others.filter((o) => !near.includes(o))].slice(0, 6).map((o) => (
              <Link key={o.slug} href={`/${o.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                <h3 className="font-display text-lg font-bold group-hover:text-accent">{o.label}</h3>
                <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-muted">{o.lead}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-accent">Open the free tool →</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-[1180px] px-5 py-16 sm:py-24">
          <div className="rounded-[32px] bg-accent px-6 py-14 text-center text-white sm:px-12">
            <h2 className="mx-auto max-w-[22ch] font-display text-[32px] leading-[1.05] font-bold sm:text-[46px]">{t.final.title}</h2>
            <p className="mx-auto mt-4 max-w-[52ch] text-[17px] leading-relaxed text-white/85">{t.final.lead}</p>
            <a href="#check" className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-7 text-[15px] font-semibold text-ink hover:bg-cream2">
              Run my free check
            </a>
            <p className="mt-4 text-sm text-white/80">Free report · No credit card · No signup required</p>
          </div>
          <p className="mt-10 text-center font-display text-lg font-bold">
            Visibloom: be found, be mentioned, <span className="text-accent">be recommended.</span>
          </p>
          <nav aria-label="More free tools" className="mt-6 text-center text-sm leading-loose text-muted">
            More free tools:{" "}
            {others.map((o) => (
              <Fragment key={o.slug}>
                <Link href={`/${o.slug}`} className="underline hover:text-accent">
                  {o.label}
                </Link>
                {" · "}
              </Fragment>
            ))}
            <Link href="/free-ai-audit" className="underline hover:text-accent">
              Free AI visibility audit
            </Link>
            {" · "}
            <Link href="/report/sample" className="underline hover:text-accent">
              Sample report
            </Link>
          </nav>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
