import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AuditForm } from "@/app/(app)/free-ai-audit/form";
import { BrandHeader } from "@/components/app/brand-header";
import { EngineLogo } from "@/components/app/engine-logo";
import { TRACKERS, type Tracker } from "@/lib/tools/trackers";

// One long-form SEO page per AI platform ("ChatGPT visibility tracker" and so on).
// Content lives in src/lib/tools/trackers.ts; this is only the layout.

const SITE = "https://www.visibloom.ai";

export function trackerMetadata(t: Tracker): Metadata {
  const path = `/${t.slug}`;
  return {
    title: { absolute: `${t.title} | Visibloom` },
    description: t.description,
    keywords: t.keywords,
    alternates: { canonical: path },
    openGraph: { title: t.title, description: t.description, url: path, type: "website" },
    twitter: { card: "summary_large_image", title: t.title, description: t.description },
  };
}

function jsonLd(t: Tracker) {
  const url = `${SITE}/${t.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `Visibloom ${t.label}`,
        url,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any (web browser)",
        description: t.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@type": "Organization", name: "Visibloom", url: SITE },
      },
      {
        "@type": "HowTo",
        name: `How to check your business’s visibility in ${t.name}`,
        step: [
          { "@type": "HowToStep", name: "Enter your domain", text: "Enter your website so Visibloom can learn what you sell and who your customers are." },
          { "@type": "HowToStep", name: "Discover your visibility", text: `See your brand mentions, citations, ranking positions and competitor visibility in ${t.name}.` },
          { "@type": "HowToStep", name: "Improve your rankings", text: "Use the ranked fixes to close the gaps where competitors are recommended and you aren’t." },
        ],
      },
      { "@type": "FAQPage", mainEntity: t.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Visibloom", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: t.label, item: url },
        ],
      },
    ],
  };
}

const wrap = "mx-auto max-w-[1180px] px-5";
const prose = "mx-auto max-w-[760px] px-5";

function H2({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="scroll-mt-24 font-display text-[30px] leading-[1.1] font-bold sm:text-[38px]">
      {children}
    </h2>
  );
}

function Checks({ items }: { items: ReactNode[] }) {
  return (
    <ul className="mt-5 grid gap-3 text-[16px] leading-relaxed">
      {items.map((t, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">✓</span>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Steps({ items }: { items: [string, string][] }) {
  return (
    <div className={`mt-8 grid gap-4 ${items.length > 3 ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-3"}`}>
      {items.map(([t, d], i) => (
        <div key={t} className="rounded-[22px] bg-white p-6">
          <div className="font-display text-sm font-bold text-accent">{String(i + 1).padStart(2, "0")}</div>
          <h3 className="mt-1 font-display text-lg font-bold">{t}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{d}</p>
        </div>
      ))}
    </div>
  );
}

export function TrackerPage({ t }: { t: Tracker }) {
  const n = t.name;
  const others = TRACKERS.filter((o) => o.slug !== t.slug);
  const helps: [string, string, string[]][] = [
    ["AI visibility score and competitor comparison", `See how visible you are in ${n}, and how that compares with the businesses it names instead.`, ["Track brand mentions and website citations", "Understand your AI visibility score", "Compare your visibility with competitors", `Read exactly what ${n} says about you`]],
    ["Find direct citation opportunities", `Find the questions where ${n} cites competitors’ websites but not yours.`, ["Spot missing content", "Find questions your website should answer", `See which sources ${n} references`, "Plan how to earn direct citations"]],
    ["Find third-party citation opportunities", `See which outside websites influence who ${n} recommends in your industry.`, ["Find relevant publications and directories", "See the sites that mention your competitors", "Find ways to strengthen your brand authority", "Improve your presence on trusted sources"]],
    ["Track the customer questions that matter", "See how you do on the questions that bring in customers.", ["Product and service recommendations", "Competitor comparisons", "Industry-specific questions", "Location-based searches (“near me”)", "High-intent buying questions"]],
    ["Monitor your AI visibility", "Find out whether your AI search optimization is actually working.", ["Watch changes in brand mentions", "Track citation performance", "Compare competitor visibility", "Spot new and lost opportunities"]],
    ["Understand your history", "With a free account, see how your AI visibility changes over time and which fixes moved it.", []],
  ];

  return (
    <div className="min-h-dvh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(t)).replace(/</g, "\\u003c") }} />
      <BrandHeader
        right={
          <div className="flex items-center gap-2">
            <Link href="/report/sample" className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold hover:text-accent sm:inline-flex">
              Sample report
            </Link>
            <Link href="/login" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
              Sign in
            </Link>
          </div>
        }
      />

      <main>
        {/* Hero + form */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-accent/10 blur-3xl" />
          <div className={`${wrap} grid gap-10 py-12 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:py-20`}>
            <div>
              <nav aria-label="Breadcrumb" className="text-xs text-muted">
                <Link href="/" className="hover:text-accent">
                  Visibloom
                </Link>{" "}
                / Free tools / {t.label}
              </nav>
              <p className="mt-5 flex items-center gap-2 text-xs font-bold tracking-[.18em] text-accent uppercase">
                <EngineLogo engine={t.engine} className="size-4" /> Free tool
              </p>
              <h1 className="mt-3 font-display text-[40px] leading-[1.02] font-bold sm:text-[56px]">
                {t.label.replace(/ Tracker$/, "")} <span className="text-accent">Tracker</span>
              </h1>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-muted">{t.lead}</p>
              <Checks items={t.heroChecks} />
              <p className="mt-7 text-sm font-semibold">Track your visibility across other AI platforms:</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {others.map((o) => (
                  <Link key={o.slug} href={`/${o.slug}`} className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-semibold shadow-sm hover:text-accent">
                    <EngineLogo engine={o.engine} className="size-4" /> {o.label}
                  </Link>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Every free report covers all of them.</p>
            </div>

            <div id="check" className="scroll-mt-24 rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-35px_rgba(21,19,15,.35)] sm:p-8">
              <h2 className="font-display text-2xl font-bold">Run a free {n} visibility check</h2>
              <p className="mt-1 text-sm text-muted">{t.formLead}</p>
              <AuditForm cta="Run my free check" source={t.source} />
              <p className="mt-4 text-center text-xs font-semibold text-ink/70">100% free · No credit card · No signup required</p>
            </div>
          </div>
        </section>

        {/* How to use */}
        <section className={`${wrap} pb-16`}>
          <H2>How to use the {t.label}</H2>
          <Steps
            items={[
              ["Enter your domain", `Enter your website URL. Visibloom reads your business, products, services and industry to work out what your customers ask ${n}.`],
              ["Discover your visibility", `Get a breakdown of your brand mentions, citations, ranking positions and competitor visibility in ${n}.`],
              ["Improve your rankings", "See the questions you’re missing, why competitors appear instead of you, and the fixes most likely to get you recommended."],
            ]}
          />
        </section>

        {/* Long-form guide */}
        <article className="bg-cream2 py-16 sm:py-20">
          <div className={prose}>
            <h2 className="font-display text-[32px] leading-[1.08] font-bold sm:text-[44px]">
              {t.label}: how to measure and improve your brand’s presence in {n}
            </h2>
            <div className="mt-6 grid gap-4 text-[17px] leading-relaxed text-ink/85">
              {t.intro.map((p, i) => (
                <p key={i} className={p.endsWith("?") ? "font-semibold text-ink" : ""}>
                  {p}
                </p>
              ))}
            </div>

            <div className="mt-14">
              <H2>What is a {t.label}?</H2>
              <p className="mt-4 text-[17px] leading-relaxed text-ink/85">{t.whatIs}</p>
              <h3 className="mt-8 font-display text-xl font-bold">Key metrics you’ll see</h3>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {t.metrics.map(([k, d]) => (
                  <div key={k} className="rounded-2xl bg-white p-5">
                    <dt className="font-display font-bold">{k}</dt>
                    <dd className="mt-1 text-[15px] leading-relaxed text-muted">{d}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-14">
              <H2>{t.how.title}</H2>
              <div className="mt-4 grid gap-4 text-[17px] leading-relaxed text-ink/85">
                {t.how.paras.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {t.how.points.map(([k, d]) => (
                  <div key={k} className="rounded-2xl bg-white p-5">
                    <h3 className="font-display font-bold">{k}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted">{d}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-14">
              <H2>Why monitoring {n} visibility is important</H2>
              <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
                {t.engine === "google_aio" ? "Your customers type searches like:" : `Your customers ask ${n} questions like:`}
              </p>
              <ul className="mt-4 grid gap-2">
                {t.asks.map((q) => (
                  <li key={q} className="rounded-xl bg-white px-4 py-3 text-[15px] italic">
                    “{q}”
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[17px] leading-relaxed text-ink/85">
                If your competitors appear in these answers and you don’t, you’re missing customers who were ready to buy. Monitoring your {n} visibility helps you:
              </p>
              <Checks
                items={[
                  "Find new ways to win customers",
                  `See how ${n} describes your business`,
                  "Spot wrong or outdated information about you",
                  "Keep an eye on competitors",
                  "Strengthen your online reputation",
                  "Find content and citation opportunities",
                  "Measure whether your AI search optimization is working",
                ]}
              />
            </div>

            <div className="mt-14">
              <H2>Why {n} visibility matters in 2026</H2>
              <p className="mt-4 text-[17px] leading-relaxed text-ink/85">{t.matters.lead}</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {t.matters.cards.map(([k, d]) => (
                  <div key={k} className="rounded-2xl bg-white p-5">
                    <h3 className="font-display font-bold">{k}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted">{d}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-14 rounded-[28px] bg-black p-8 text-white sm:p-10">
              <h2 className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">{t.rank.title}</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-white/75">{t.rank.lead}</p>
              <ul className="mt-4 grid gap-2 text-[15px] text-white/85">
                {t.rank.items.map((x) => (
                  <li key={x} className="flex gap-3">
                    <span className="text-accent">→</span>
                    {x}
                  </li>
                ))}
              </ul>
              <a href="#check" className="mt-7 inline-flex h-12 items-center rounded-full bg-accent px-7 text-[15px] font-semibold text-white hover:bg-accent2">
                {t.rank.cta}
              </a>
            </div>
          </div>
        </article>

        {/* How it works */}
        <section className={`${wrap} py-16 sm:py-20`}>
          <H2>How Visibloom’s {n} tracker works</H2>
          <Steps items={t.steps} />
        </section>

        {/* Platform */}
        <section className="bg-cream2 py-16 sm:py-20">
          <div className={wrap}>
            <H2>Visibloom: your AI search visibility platform</H2>
            <p className="mt-4 max-w-[64ch] text-[17px] leading-relaxed text-muted">
              Visibloom helps businesses understand, monitor and improve how they appear across AI-powered search: ChatGPT, Google AI Overviews and AI Mode, Gemini, Perplexity and Claude.
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                ["Discover", "See what AI knows about your business and how often it recommends you."],
                ["Analyze", "Find your competitors, visibility gaps and citation opportunities."],
                ["Optimize", "Get practical fixes, and have Visibloom do many of them for you."],
                ["Monitor", "Track your AI visibility and see how it changes over time."],
              ].map(([k, d]) => (
                <div key={k} className="rounded-[22px] bg-white p-6">
                  <h3 className="font-display text-lg font-bold text-accent">{k}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How Visibloom helps */}
        <section className={`${prose} py-16 sm:py-20`}>
          <H2>How Visibloom helps you improve {n} visibility</H2>
          {helps.map(([k, d, items], i) => (
            <div key={k} className="mt-10">
              <h3 className="font-display text-xl font-bold">
                <span className="text-accent">{i + 1}.</span> {k}
              </h3>
              <p className="mt-2 text-[16px] leading-relaxed text-ink/85">{d}</p>
              {items.length > 0 && <Checks items={items} />}
            </div>
          ))}
        </section>

        {/* Comparison */}
        <section className="bg-cream2 py-16 sm:py-20">
          <div className={prose}>
            <H2>{n} visibility tracking vs. traditional SEO tools</H2>
            <div className="mt-8 overflow-x-auto rounded-[22px] bg-white">
              <table className="w-full min-w-[560px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-line">
                    <th className="p-4 font-semibold">Metric</th>
                    <th className="p-4 font-semibold text-muted">Traditional SEO tools</th>
                    <th className="p-4 font-semibold text-accent">Visibloom</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Main focus", "Search engine rankings", "AI search visibility"],
                    ["Search behavior", "Keywords", "Conversational questions"],
                    ["Brand mentions", "Usually limited", "Every AI answer checked"],
                    ["AI citations", "Often limited or unavailable", "Direct and third-party citations"],
                    ["Competitor analysis", "Search rankings", "Who AI recommends"],
                    ["Free visibility check", "Varies", "Yes"],
                  ].map(([m, a, b]) => (
                    <tr key={m} className="border-b border-line last:border-0">
                      <td className="p-4 font-semibold">{m}</td>
                      <td className="p-4 text-muted">{a}</td>
                      <td className="p-4">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-5 text-[17px] leading-relaxed text-ink/85">Traditional SEO helps customers find your website. Visibloom tells you whether AI finds and recommends your business.</p>
          </div>
        </section>

        {/* How to improve */}
        <section className={`${prose} py-16 sm:py-20`}>
          <H2 id="improve">How to improve your brand’s visibility in {n}</H2>
          <ol className="mt-8 grid gap-6">
            {t.improve.map(([k, d], i) => (
              <li key={k} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white">{i + 1}</span>
                <div>
                  <h3 className="font-display text-lg font-bold">{k}</h3>
                  <p className="mt-1 text-[16px] leading-relaxed text-muted">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section className="bg-cream2 py-16 sm:py-20">
          <div className={prose}>
            <H2 id="faq">Frequently asked questions</H2>
            <div className="mt-8 grid gap-3">
              {t.faq.map(([q, a]) => (
                <details key={q} className="group rounded-2xl bg-white p-5 open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[17px] font-bold">
                    <h3>{q}</h3>
                    <span className="text-xl text-accent transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className={`${wrap} py-16 sm:py-24`}>
          <div className="rounded-[32px] bg-accent px-6 py-14 text-center text-white sm:px-12">
            <h2 className="mx-auto max-w-[20ch] font-display text-[32px] leading-[1.05] font-bold sm:text-[46px]">{t.final.title}</h2>
            <p className="mx-auto mt-4 max-w-[52ch] text-[17px] leading-relaxed text-white/85">{t.final.lead}</p>
            <a href="#check" className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-7 text-[15px] font-semibold text-ink hover:bg-cream2">
              Check my AI visibility
            </a>
            <p className="mt-4 text-sm text-white/80">Free report · No credit card · No signup required</p>
          </div>
          <p className="mt-10 text-center font-display text-lg font-bold">
            Visibloom: be found, be mentioned, <span className="text-accent">be recommended.</span>
          </p>
          <p className="mt-6 text-center text-sm leading-loose text-muted">
            More free tools:{" "}
            {others.map((o) => (
              <span key={o.slug}>
                <Link href={`/${o.slug}`} className="underline hover:text-accent">
                  {o.label}
                </Link>{" "}
                ·{" "}
              </span>
            ))}
            <Link href="/free-ai-audit" className="underline hover:text-accent">
              Free AI visibility audit
            </Link>{" "}
            ·{" "}
            <Link href="/report/sample" className="underline hover:text-accent">
              Sample report
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
