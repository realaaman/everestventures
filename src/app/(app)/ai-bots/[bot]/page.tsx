import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand, DirectoryShell, FaqList, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { ADVICE, BOTS, PURPOSE, botBySlug, robotsSnippet, type Bot } from "@/lib/tools/bots";
import { TOOLS_UPDATED } from "@/lib/tools/types";

export function generateStaticParams() {
  return BOTS.map((b) => ({ bot: b.slug }));
}

const title = (b: Bot) => `${b.token}: What It Is & How to Allow or Block It`;
const desc = (b: Bot) => `${b.token} is ${b.operator}’s ${PURPOSE[b.purpose].label.toLowerCase()}. What it does, what blocking it changes, and the robots.txt lines to allow or block ${b.token}.`.slice(0, 160);

export async function generateMetadata({ params }: { params: Promise<{ bot: string }> }): Promise<Metadata> {
  const b = botBySlug((await params).bot);
  if (!b) return {};
  const path = `/ai-bots/${b.slug}`;
  return {
    title: { absolute: `${title(b)} | Visibloom` },
    description: desc(b),
    keywords: [b.token, `${b.token} user agent`, `block ${b.token}`, `${b.token} robots.txt`, `what is ${b.token}`, `${b.operator} crawler`, `allow ${b.token}`],
    alternates: { canonical: path },
    openGraph: { title: title(b), description: desc(b), url: path, type: "article", siteName: "Visibloom", images: [{ url: "/og/ai-bots", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: title(b), description: desc(b), images: ["/og/ai-bots"] },
  };
}

function faq(b: Bot): [string, string][] {
  const out: [string, string][] = [
    [`What is ${b.token}?`, b.what],
    [`Should I block ${b.token}?`, `${ADVICE[b.advice].text} ${b.block}`],
    [`How do I block ${b.token}?`, `Add “User-agent: ${b.token}” followed by “Disallow: /” to the robots.txt file at the root of your domain.`],
    [`How do I allow ${b.token}?`, `Make sure no rule in robots.txt blocks it (or add “User-agent: ${b.token}” and “Allow: /”), and check that your firewall or CDN doesn’t block it either.`],
  ];
  if (b.purpose !== "token") out.push([`How do I know if ${b.token} can reach my site?`, "Run the free AI crawler checker. It reads your robots.txt and tests whether your server lets the bot through."]);
  else out.push([`Does ${b.token} visit my site?`, `No. ${b.token} is a robots.txt name only; ${b.operator}’s normal crawlers do the visiting.`]);
  return out;
}

export default async function BotPage({ params }: { params: Promise<{ bot: string }> }) {
  const b = botBySlug((await params).bot);
  if (!b) notFound();
  const same = BOTS.filter((o) => o.operator === b.operator && o.slug !== b.slug);
  const similar = BOTS.filter((o) => o.purpose === b.purpose && o.operator !== b.operator).slice(0, 6);
  const q = faq(b);
  const advice = ADVICE[b.advice];
  const path = `/ai-bots/${b.slug}`;

  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["AI crawler directory", "/ai-bots"], [b.token]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "TechArticle", headline: title(b), description: desc(b), url: `${SITE}${path}`, dateModified: TOOLS_UPDATED, inLanguage: "en", author: { "@type": "Organization", name: "Visibloom", url: SITE }, publisher: { "@type": "Organization", name: "Visibloom", url: SITE }, about: { "@type": "SoftwareApplication", name: b.token, applicationCategory: "Web crawler", creator: { "@type": "Organization", name: b.operator } } },
          { "@type": "FAQPage", mainEntity: q.map(([n, a]) => ({ "@type": "Question", name: n, acceptedAnswer: { "@type": "Answer", text: a } })) },
          crumbsLd([["Visibloom", "/"], ["AI crawler directory", "/ai-bots"], [b.token, path]]),
        ],
      })}
      <p className="mt-5 text-xs font-bold tracking-[.18em] text-accent uppercase">
        {b.operator} · {PURPOSE[b.purpose].label}
      </p>
      <h1 className="mt-2 max-w-[24ch] font-display text-[38px] leading-[1.04] font-bold sm:text-[52px]">
        {b.token}: <span className="text-accent">allow or block?</span>
      </h1>
      <p className="mt-5 max-w-[66ch] text-lg leading-relaxed text-ink/85">{b.what}</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-6">
          <section className="rounded-[24px] bg-white p-6">
            <h2 className="font-display text-2xl font-bold">What happens if you block {b.token}?</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink/85">{b.block}</p>
            <p className="mt-4 rounded-2xl bg-cream2 px-4 py-3 text-[15px]">
              <strong>Our advice for most businesses: {advice.label}.</strong> {advice.text}
            </p>
            {b.notes?.map((n) => (
              <p key={n} className="mt-3 text-[15px] leading-relaxed text-muted">
                {n}
              </p>
            ))}
          </section>

          <section className="rounded-[24px] bg-white p-6">
            <h2 className="font-display text-2xl font-bold">robots.txt for {b.token}</h2>
            <p className="mt-2 text-[15px] text-muted">Add one of these to the robots.txt file at the root of your domain (and each subdomain).</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[true, false].map((allow) => (
                <div key={String(allow)}>
                  <p className="text-sm font-semibold">{allow ? `Allow ${b.token}` : `Block ${b.token}`}</p>
                  <pre className="mt-2 rounded-2xl bg-[#15130F] p-4 font-mono text-[13px] text-white/90">{robotsSnippet(b.token, allow)}</pre>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[15px] text-muted">
              robots.txt is a request, not a lock. A firewall, CDN or security plugin can still block a bot you allow, so{" "}
              <Link href="/ai-crawler-checker" className="font-semibold text-accent hover:underline">
                check your site
              </Link>{" "}
              after any change. To set every AI bot at once, use the{" "}
              <Link href="/robots-txt-generator" className="font-semibold text-accent hover:underline">
                robots.txt generator
              </Link>
              .
            </p>
          </section>

          {b.ua && (
            <section className="rounded-[24px] bg-white p-6">
              <h2 className="font-display text-2xl font-bold">{b.token} user agent</h2>
              <p className="mt-2 text-[15px] text-muted">The user agent string it sends, as published by {b.operator}. Version numbers change over time; match on “{b.token}” rather than the whole string.</p>
              <pre className="mt-4 overflow-x-auto rounded-2xl bg-cream2 p-4 font-mono text-[13px] whitespace-pre-wrap break-all">{b.ua}</pre>
              <p className="mt-3 text-sm text-muted">Anyone can fake a user agent. To be sure a visit is genuine, check it against the IP ranges or verification method the operator publishes.</p>
            </section>
          )}

          <section>
            <h2 className="font-display text-2xl font-bold">Frequently asked questions</h2>
            <FaqList faq={q} />
          </section>
        </div>

        <aside className="grid content-start gap-4">
          <div className="rounded-[24px] bg-white p-6">
            <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">At a glance</p>
            <dl className="mt-3 grid gap-3 text-[15px]">
              <div>
                <dt className="text-xs text-muted">robots.txt name</dt>
                <dd className="font-mono font-semibold">{b.token}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Operated by</dt>
                <dd className="font-semibold">{b.operator}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Type</dt>
                <dd className="font-semibold">{PURPOSE[b.purpose].label}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Advice</dt>
                <dd className="font-semibold">{advice.label}</dd>
              </div>
              {b.info && (
                <div>
                  <dt className="text-xs text-muted">Official information</dt>
                  <dd>
                    <a href={b.info} rel="noopener nofollow" target="_blank" className="font-semibold break-all text-accent hover:underline">
                      {b.operator} documentation ↗
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
          {same.length > 0 && (
            <div className="rounded-[24px] bg-white p-6">
              <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">Other {b.operator} bots</p>
              <ul className="mt-3 grid gap-2">
                {same.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/ai-bots/${o.slug}`} className="font-mono text-[15px] font-semibold hover:text-accent">
                      {o.token}
                    </Link>
                    <span className="block text-xs text-muted">{PURPOSE[o.purpose].label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {similar.length > 0 && (
            <div className="rounded-[24px] bg-white p-6">
              <p className="text-xs font-bold tracking-[.16em] text-muted uppercase">Similar bots</p>
              <ul className="mt-3 grid gap-2">
                {similar.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/ai-bots/${o.slug}`} className="font-mono text-[15px] font-semibold hover:text-accent">
                      {o.token}
                    </Link>
                    <span className="block text-xs text-muted">{o.operator}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/ai-bots" className="text-sm font-semibold text-accent hover:underline">
            ← All AI crawlers
          </Link>
        </aside>
      </div>
      <CtaBand title={`Can ${b.token} reach your website?`} lead="Check your robots.txt and firewall against every AI bot, free, in seconds." href="/ai-crawler-checker" label="Check my site" />
    </DirectoryShell>
  );
}
