import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandHeader } from "@/components/app/brand-header";
import { EngineLogo } from "@/components/app/engine-logo";
import { AuditForm } from "../free-ai-audit/form";

// Public SEO page for "ChatGPT visibility tracker" and the ways people search for
// it ("does ChatGPT recommend my business", "ChatGPT rank tracker", "how to show up
// in ChatGPT"). Every claim here matches what the free scan measures today:
// mentions, ranking position, competitors, direct and third-party citations.

const PATH = "/chatgpt-visibility-tracker";
const TITLE = "ChatGPT Visibility Tracker (Free): Does ChatGPT Recommend Your Business?";
const DESCRIPTION =
  "Free ChatGPT visibility tracker. See if ChatGPT mentions and recommends your business, where you rank, which competitors it names instead, and which websites it cites. No card, no signup.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | Visibloom` },
  description: DESCRIPTION,
  keywords: [
    "ChatGPT visibility tracker",
    "ChatGPT rank tracker",
    "ChatGPT brand mentions",
    "does ChatGPT recommend my business",
    "how to show up in ChatGPT",
    "how to rank in ChatGPT",
    "ChatGPT SEO",
    "AI visibility checker",
    "generative engine optimization",
    "GEO tool",
  ],
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PATH, type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const FAQ: [string, string][] = [
  ["What is ChatGPT visibility?", "ChatGPT visibility is how often, and how prominently, your business shows up in ChatGPT’s answers when people ask questions your customers really ask, like “best plumber near me” or “which accountant is good for small businesses”."],
  ["How do I check if ChatGPT recommends my business?", "Enter your website above. Visibloom writes the questions your customers ask, puts each one to ChatGPT more than once, and shows you every answer that named you, every answer that named a competitor instead, and where you ranked."],
  ["Is the ChatGPT visibility tracker free?", "Yes. The check is free, with no credit card and no signup. We email the report to you. You can run up to 3 free checks a day."],
  ["Does the free check only cover ChatGPT?", "No. The same free report also covers Google AI Overviews, Google AI Mode, Gemini, Perplexity and Claude, so you can compare ChatGPT with the other AI assistants your customers use."],
  ["What is a direct citation?", "A direct citation is when ChatGPT links to or quotes your own website as a source in its answer."],
  ["What is an indirect (third-party) citation?", "An indirect citation is when ChatGPT cites another website, such as a review site, directory, publication or forum, that talks about businesses like yours. Those sites shape who ChatGPT recommends, so being listed on them matters."],
  ["Why is my ChatGPT visibility score 0%?", "A score of 0% means ChatGPT didn’t name your business in any of the answers we checked. It’s common for small and local businesses, and it usually points to fixable gaps: thin service pages, missing structured data, or no presence on the sites ChatGPT cites."],
  ["Can I see which competitors ChatGPT recommends instead of me?", "Yes. The report lists every business ChatGPT named for your questions, how often each one came up, and their share of the recommendations compared with yours."],
  ["How do I rank higher in ChatGPT?", "Answer your customers’ questions clearly on your own site, add structured data (schema.org), keep your business details the same everywhere, collect genuine reviews, and earn mentions on the sites ChatGPT already cites for your category. The report ranks these fixes for your business."],
  ["How do I get my business mentioned by ChatGPT?", "ChatGPT tends to recommend businesses it can find clear, consistent and trusted information about. Start with the questions where competitors are named and you aren’t; those are listed in your report with the sources ChatGPT used."],
  ["Does Visibloom guarantee ChatGPT rankings?", "No one can guarantee them. ChatGPT’s answers change between asks and over time. That’s why we ask each question more than once and show how sure each number is, then help you improve the odds."],
  ["How often do ChatGPT answers change?", "Often. The same question can get a different answer minutes later, and answers shift as ChatGPT’s models and web sources update. Checking once tells you where you stand; tracking over time tells you whether your fixes are working."],
  ["What is the difference between SEO and GEO?", "SEO (search engine optimization) helps your website rank in search results. GEO (generative engine optimization) helps your business get named and cited in AI answers from ChatGPT, Gemini, Perplexity and Google’s AI. Good GEO builds on good SEO."],
  ["Is ChatGPT SEO different from Google SEO?", "They overlap. Google rewards pages that rank for keywords; ChatGPT builds an answer from several sources and names the businesses it trusts. Clear answers, structured data, reviews and third-party mentions help with both."],
];

const QUESTIONS = [
  "What’s the best [your service] near me?",
  "Which [your service] company should I hire in [your city]?",
  "Who is the most trusted [your service] for small businesses?",
  "What are good alternatives to [your competitor]?",
  "Which [your service] offers the best value?",
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Visibloom ChatGPT Visibility Tracker",
      url: `https://www.visibloom.ai${PATH}`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any (web browser)",
      description: DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@type": "Organization", name: "Visibloom", url: "https://www.visibloom.ai" },
    },
    {
      "@type": "HowTo",
      name: "How to check your business’s visibility in ChatGPT",
      step: [
        { "@type": "HowToStep", name: "Enter your domain", text: "Enter your website so Visibloom can learn what you sell and who your customers are." },
        { "@type": "HowToStep", name: "Discover your visibility", text: "See your brand mentions, citations, ranking positions and competitor visibility across ChatGPT answers." },
        { "@type": "HowToStep", name: "Improve your rankings", text: "Use the ranked fixes to close the gaps where competitors are recommended and you aren’t." },
      ],
    },
    { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Visibloom", item: "https://www.visibloom.ai/" },
        { "@type": "ListItem", position: 2, name: "ChatGPT Visibility Tracker", item: `https://www.visibloom.ai${PATH}` },
      ],
    },
  ],
};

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

function Cta({ label }: { label: string }) {
  return (
    <a href="#check" className="mt-7 inline-flex h-12 items-center rounded-full bg-accent px-7 text-[15px] font-semibold text-white hover:bg-accent2">
      {label}
    </a>
  );
}

export default function ChatGPTVisibilityTrackerPage() {
  return (
    <div className="min-h-dvh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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
                / Free tools / ChatGPT visibility tracker
              </nav>
              <p className="mt-5 flex items-center gap-2 text-xs font-bold tracking-[.18em] text-accent uppercase">
                <EngineLogo engine="chatgpt" className="size-4" /> Free tool
              </p>
              <h1 className="mt-3 font-display text-[40px] leading-[1.02] font-bold sm:text-[56px]">
                ChatGPT Visibility <span className="text-accent">Tracker</span>
              </h1>
              <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-muted">
                Discover how visible your brand is in ChatGPT. Track brand mentions, website citations, ranking positions, and the questions that drive AI-powered recommendations.
              </p>
              <Checks items={["Does ChatGPT mention your business, and where does it rank you?", "Which competitors ChatGPT recommends instead of you", "Which websites ChatGPT cites when it answers"]} />
              <p className="mt-7 text-sm font-semibold">Track your visibility across other AI platforms:</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(
                  [
                    ["perplexity", "Perplexity"],
                    ["gemini", "Gemini"],
                    ["google_aio", "Google AI Overviews"],
                  ] as const
                ).map(([e, label]) => (
                  <Link key={e} href="/free-ai-audit" className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-semibold shadow-sm hover:text-accent">
                    <EngineLogo engine={e} className="size-4" /> {label}
                  </Link>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">All included in the same free report.</p>
            </div>

            <div id="check" className="scroll-mt-24 rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-35px_rgba(21,19,15,.35)] sm:p-8">
              <h2 className="font-display text-2xl font-bold">Run a free ChatGPT visibility check</h2>
              <p className="mt-1 text-sm text-muted">Find out whether ChatGPT recommends your business when customers search for what you sell.</p>
              <AuditForm cta="Run my free check" source="chatgpt-tracker" />
              <p className="mt-4 text-center text-xs font-semibold text-ink/70">100% free · No credit card · No signup required</p>
            </div>
          </div>
        </section>

        {/* How to use */}
        <section className={`${wrap} pb-16`}>
          <H2>How to use the ChatGPT visibility tracker</H2>
          <Steps
            items={[
              ["Enter your domain", "Enter your website URL. Visibloom reads your business, products, services and industry to work out the questions your customers ask ChatGPT."],
              ["Discover your visibility", "Get a breakdown of your brand mentions, citations, ranking positions and competitor visibility across ChatGPT’s answers."],
              ["Improve your rankings", "See the questions you’re missing, why competitors appear instead of you, and the fixes most likely to get you recommended."],
            ]}
          />
        </section>

        {/* Long-form guide */}
        <article className="bg-cream2 py-16 sm:py-20">
          <div className={prose}>
            <h2 className="font-display text-[32px] leading-[1.08] font-bold sm:text-[44px]">ChatGPT visibility tracker: how to measure and improve your brand’s presence in ChatGPT</h2>
            <div className="mt-6 grid gap-4 text-[17px] leading-relaxed text-ink/85">
              <p>The way customers find businesses is changing. Instead of only typing keywords into a search engine, people now ask ChatGPT for recommendations, product comparisons and help deciding who to buy from.</p>
              <p className="font-semibold text-ink">But do you know whether ChatGPT recommends your business?</p>
              <p>Visibloom shows you how your brand appears in AI-generated answers, how you compare with competitors, and what to do to be recommended more often.</p>
            </div>

            <div className="mt-14">
              <H2>What is a ChatGPT visibility tracker?</H2>
              <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
                The Visibloom ChatGPT visibility tracker is a free tool that measures your brand’s presence in ChatGPT’s answers. It reads your website, works out the questions your customers ask, and checks how often your business is named, and how highly, when ChatGPT answers them.
              </p>
              <h3 className="mt-8 font-display text-xl font-bold">Key metrics you’ll see</h3>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  ["AI visibility score", "One number, 0 to 100, for how visible you are across the ChatGPT questions that matter to you."],
                  ["Brand mentions", "How often ChatGPT names your business in its answers."],
                  ["Direct citations", "Answers that link to or quote your own website."],
                  ["Indirect citations", "Third-party sites ChatGPT cites that shape who it recommends in your category."],
                  ["Ranking position", "Where you appear in ChatGPT’s list of recommendations: first, third, or not at all."],
                  ["Competitor visibility", "Every business ChatGPT names instead of you, and their share of recommendations."],
                  ["How ChatGPT describes you", "The actual answers, word for word, so you can see what ChatGPT says about your business."],
                ].map(([t, d]) => (
                  <div key={t} className="rounded-2xl bg-white p-5">
                    <dt className="font-display font-bold">{t}</dt>
                    <dd className="mt-1 text-[15px] leading-relaxed text-muted">{d}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-14">
              <H2>Why monitoring ChatGPT visibility is important</H2>
              <p className="mt-4 text-[17px] leading-relaxed text-ink/85">Traditional search rankings no longer tell the whole story. Customers are asking AI questions like:</p>
              <ul className="mt-4 grid gap-2">
                {QUESTIONS.map((q) => (
                  <li key={q} className="rounded-xl bg-white px-4 py-3 text-[15px] italic">
                    “{q}”
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[17px] leading-relaxed text-ink/85">If your competitors appear in these answers and you don’t, you’re missing customers who were ready to buy. Monitoring your ChatGPT visibility helps you:</p>
              <Checks
                items={[
                  "Find new ways to win customers",
                  "See how AI describes your business",
                  "Spot wrong or outdated information about you",
                  "Keep an eye on competitors",
                  "Strengthen your online reputation",
                  "Find content and citation opportunities",
                  "Measure whether your AI search optimization is working",
                ]}
              />
            </div>

            <div className="mt-14">
              <H2>Why ChatGPT visibility matters in 2026</H2>
              <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
                Search is shifting from finding websites to getting direct answers. Businesses aren’t only competing for Google’s first page any more; they’re competing to be the name AI recommends.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  ["Customer acquisition", "Reach people while they’re actively researching what to buy and who to hire."],
                  ["Brand authority", "Find out whether AI treats your business as a relevant, credible choice."],
                  ["Competitive advantage", "See exactly where competitors get recommended and you don’t."],
                  ["Revenue opportunities", "Find the high-intent questions that could bring you new customers."],
                ].map(([t, d]) => (
                  <div key={t} className="rounded-2xl bg-white p-5">
                    <h3 className="font-display font-bold">{t}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted">{d}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-14 rounded-[28px] bg-black p-8 text-white sm:p-10">
              <h2 className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">ChatGPT rank tracker: monitor your ranking positions</h2>
              <p className="mt-4 text-[16px] leading-relaxed text-white/75">Being mentioned is only half of it. Where you appear compared with competitors tells you far more. Visibloom shows you:</p>
              <ul className="mt-4 grid gap-2 text-[15px] text-white/85">
                {["Your position in ChatGPT’s recommendations", "Which questions bring up your brand", "Which competitors appear ahead of you", "How your visibility changes over time (with a free account)", "What could move you up"].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="text-accent">→</span>
                    {t}
                  </li>
                ))}
              </ul>
              <Cta label="Check my ChatGPT rankings" />
            </div>
          </div>
        </article>

        {/* How it works */}
        <section className={`${wrap} py-16 sm:py-20`}>
          <H2>How Visibloom’s ChatGPT visibility tracker works</H2>
          <Steps
            items={[
              ["Website analysis", "We read your website to understand your business, products, services, customers and industry."],
              ["Business and topic identification", "We find the topics, problems and buying intentions that matter for your business, and you confirm them."],
              ["Customer question generation", "We write the questions real customers ask ChatGPT about businesses like yours, based on live research into how people ask."],
              ["AI response analysis", "Each question goes to ChatGPT more than once, because answers change. We record mentions, rank, citations and competitors."],
              ["Results and recommendations", "You get a visibility report with ranked, practical fixes, emailed to you and ready to share."],
            ]}
          />
        </section>

        {/* Platform */}
        <section className="bg-cream2 py-16 sm:py-20">
          <div className={wrap}>
            <H2>Visibloom: your AI search visibility platform</H2>
            <p className="mt-4 max-w-[64ch] text-[17px] leading-relaxed text-muted">Visibloom helps businesses understand, monitor and improve how they appear across AI-powered search, from ChatGPT to Google’s AI Overviews.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                ["Discover", "See what AI knows about your business and how often it recommends you."],
                ["Analyze", "Find your competitors, visibility gaps and citation opportunities."],
                ["Optimize", "Get practical fixes, and have Visibloom do many of them for you."],
                ["Monitor", "Track your AI visibility and see how it changes over time."],
              ].map(([t, d]) => (
                <div key={t} className="rounded-[22px] bg-white p-6">
                  <h3 className="font-display text-lg font-bold text-accent">{t}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How Visibloom helps */}
        <section className={`${prose} py-16 sm:py-20`}>
          <H2>How Visibloom helps you improve ChatGPT visibility</H2>
          {(
            [
              ["AI visibility score and competitor comparison", "See how visible you are, and how that compares with the businesses ChatGPT names instead.", ["Track brand mentions and website citations", "Understand your AI visibility score", "Compare your visibility with competitors", "Read exactly what ChatGPT says about you"]],
              ["Find direct citation opportunities", "Find the questions where ChatGPT cites competitors’ websites but not yours.", ["Spot missing content", "Find questions your website should answer", "See which sources ChatGPT references", "Plan how to earn direct citations"]],
              ["Find third-party citation opportunities", "See which outside websites influence who ChatGPT recommends in your industry.", ["Find relevant publications and directories", "See the sites that mention your competitors", "Find ways to strengthen your brand authority", "Improve your presence on trusted sources"]],
              ["Track the customer questions that matter", "See how you do on the questions that bring in customers.", ["Product and service recommendations", "Competitor comparisons", "Industry-specific questions", "Location-based searches (“near me”)", "High-intent buying questions"]],
              ["Monitor your AI visibility", "Find out whether your AI search optimization is actually working.", ["Watch changes in brand mentions", "Track citation performance", "Compare competitor visibility", "Spot new and lost opportunities"]],
              ["Understand your history", "With a free account, see how your AI visibility changes over time and which fixes moved it.", []],
            ] as [string, string, string[]][]
          ).map(([t, d, items], i) => (
            <div key={t} className="mt-10">
              <h3 className="font-display text-xl font-bold">
                <span className="text-accent">{i + 1}.</span> {t}
              </h3>
              <p className="mt-2 text-[16px] leading-relaxed text-ink/85">{d}</p>
              {items.length > 0 && <Checks items={items} />}
            </div>
          ))}
        </section>

        {/* Comparison */}
        <section className="bg-cream2 py-16 sm:py-20">
          <div className={prose}>
            <H2>ChatGPT visibility tracking vs. traditional SEO tools</H2>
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
          <H2 id="improve">How to improve your brand’s visibility in ChatGPT</H2>
          <ol className="mt-8 grid gap-6">
            {[
              ["Strengthen your brand identity", "Say clearly what you do, where, and for whom, on your website and everywhere your business is listed. Keep your name, address and phone number identical across the web."],
              ["Create authoritative content", "Publish accurate pages that directly answer your customers’ questions: one page per service, with prices, areas served and FAQs."],
              ["Build third-party authority", "Earn genuine mentions on reputable publications, industry directories, review platforms and local sites, especially the ones ChatGPT already cites."],
              ["Improve your website structure", "Make your site easy for search engines and AI to read: clear headings, schema.org structured data, fast pages, and nothing important hidden behind scripts."],
              ["Close competitor visibility gaps", "Find the questions where competitors are recommended and you’re missing, and use them to decide what to fix first."],
              ["Keep monitoring", "AI answers keep changing. Check your visibility, citations and competitors regularly so you catch new opportunities and losses early."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white">{i + 1}</span>
                <div>
                  <h3 className="font-display text-lg font-bold">{t}</h3>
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
              {FAQ.map(([q, a]) => (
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
            <h2 className="mx-auto max-w-[20ch] font-display text-[32px] leading-[1.05] font-bold sm:text-[46px]">Is ChatGPT recommending your competitors instead of you?</h2>
            <p className="mx-auto mt-4 max-w-[52ch] text-[17px] leading-relaxed text-white/85">
              See how AI sees your business, where competitors are winning, and what you can do about it. Start with your free ChatGPT visibility report.
            </p>
            <a href="#check" className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-7 text-[15px] font-semibold text-ink hover:bg-cream2">
              Check my AI visibility
            </a>
            <p className="mt-4 text-sm text-white/80">Free report · No credit card · No signup required</p>
          </div>
          <p className="mt-10 text-center font-display text-lg font-bold">
            Visibloom: be found, be mentioned, <span className="text-accent">be recommended.</span>
          </p>
          <p className="mt-6 text-center text-sm text-muted">
            Related: <Link href="/free-ai-audit" className="underline hover:text-accent">Free AI visibility audit</Link> ·{" "}
            <Link href="/report/sample" className="underline hover:text-accent">Sample AI visibility report</Link> ·{" "}
            <Link href="/plans" className="underline hover:text-accent">Plans and pricing</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
