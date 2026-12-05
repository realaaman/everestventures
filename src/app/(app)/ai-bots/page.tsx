import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, DirectoryShell, FaqList, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { ADVICE, BOTS, PURPOSE, type Purpose } from "@/lib/tools/bots";

const TITLE = "AI Crawler List: Every AI Bot & How to Block It";
const DESC = "Directory of AI crawlers and user agents: GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended and more. What each does, and whether to allow or block it.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | Visibloom` },
  description: DESC,
  keywords: ["AI crawler list", "AI bots list", "AI user agents", "list of AI crawlers", "block AI bots", "AI bot directory", "GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "LLM crawlers", "AI scrapers robots.txt"],
  alternates: { canonical: "/ai-bots" },
  openGraph: { title: TITLE, description: DESC, url: "/ai-bots", type: "website", siteName: "Visibloom", images: [{ url: "/og/ai-bots", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og/ai-bots"] },
};

const FAQ: [string, string][] = [
  ["What is an AI crawler?", "A program that visits web pages on behalf of an AI company: to index them for AI search, to fetch them when a user asks, or to collect them for training AI models."],
  ["Which AI bots should I allow?", "If you want to be recommended by AI assistants, allow the search and user bots (such as OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot and Claude-User), and never block Googlebot or Bingbot. Training bots are your choice."],
  ["Does blocking GPTBot remove me from ChatGPT?", "Not from ChatGPT search, according to OpenAI: search uses OAI-SearchBot. GPTBot is for training."],
  ["How do I block an AI bot?", "Add its name to robots.txt with “Disallow: /”. Each bot page has a copy-paste snippet, or build a whole file with our robots.txt generator."],
  ["Do all AI bots obey robots.txt?", "The major AI companies say their crawlers do, though some user-triggered fetchers may not apply robots.txt the same way. Bots that ignore it can only be stopped at your firewall or CDN."],
  ["How do I know if my site blocks AI bots by accident?", "Run the free AI crawler checker. It tests your robots.txt and whether your server actually lets each bot through."],
];

const ORDER: Purpose[] = ["search", "user", "training", "token"];

export default function AiBotsPage() {
  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["Free tools", "/free-tools"], ["AI crawler directory"]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "CollectionPage", name: TITLE, description: DESC, url: `${SITE}/ai-bots`, inLanguage: "en" },
          { "@type": "ItemList", name: "AI crawlers", itemListElement: BOTS.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.token, url: `${SITE}/ai-bots/${b.slug}` })) },
          { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
          crumbsLd([["Visibloom", "/"], ["Free tools", "/free-tools"], ["AI crawler directory", "/ai-bots"]]),
        ],
      })}
      <p className="mt-5 text-xs font-bold tracking-[.18em] text-accent uppercase">Directory</p>
      <h1 className="mt-2 max-w-[22ch] font-display text-[40px] leading-[1.02] font-bold sm:text-[56px]">
        The AI crawler <span className="text-accent">directory</span>
      </h1>
      <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-muted">
        Every major AI bot that may visit your website: who runs it, what it does, what happens if you block it, and the robots.txt line to allow or block it. {BOTS.length} bots from {new Set(BOTS.map((b) => b.operator)).size} companies.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/ai-crawler-checker" className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-white hover:bg-accent2">
          Check which bots can reach my site
        </Link>
        <Link href="/robots-txt-generator" className="inline-flex h-11 items-center rounded-full border border-black/10 bg-white px-5 text-sm font-semibold hover:border-accent">
          Build my robots.txt
        </Link>
      </div>

      <section className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {ORDER.map((p) => (
          <div key={p} className="rounded-[20px] bg-white p-5">
            <p className="font-display text-lg font-bold">{PURPOSE[p].label}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{PURPOSE[p].sub}</p>
          </div>
        ))}
      </section>

      <div className="mt-10 overflow-x-auto rounded-[24px] bg-white">
        <table className="w-full min-w-[720px] text-left text-[15px]">
          <thead className="bg-cream2 text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-5 py-3">Bot (robots.txt name)</th>
              <th className="px-5 py-3">Company</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Our advice for businesses</th>
            </tr>
          </thead>
          <tbody>
            {ORDER.flatMap((p) => BOTS.filter((b) => b.purpose === p)).map((b) => (
              <tr key={b.slug} className="border-t border-black/5">
                <td className="px-5 py-3">
                  <Link href={`/ai-bots/${b.slug}`} className="font-mono font-semibold hover:text-accent">
                    {b.token}
                  </Link>
                </td>
                <td className="px-5 py-3">{b.operator}</td>
                <td className="px-5 py-3 text-muted">{PURPOSE[b.purpose].label}</td>
                <td className="px-5 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${ADVICE[b.advice].tone === "good" ? "bg-[#E6F4EC] text-good" : "bg-black/[.06] text-ink/75"}`}>{ADVICE[b.advice].label}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">Descriptions follow each company’s own documentation where it exists. AI companies add and rename bots; check the linked documentation for the latest.</p>

      <section className="mt-16 max-w-[760px]">
        <h2 className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">Search, user and training bots: why the difference matters</h2>
        <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
          Most AI companies now run separate bots for separate jobs. Search bots decide whether you can be found and cited in AI answers. User bots read your page when someone asks about it. Training bots collect content for future models. That means you can keep your content out of AI training without disappearing from AI search, as long as you block the right names.
        </p>
        <p className="mt-4 text-[17px] leading-relaxed text-ink/85">
          The most common mistake we see is a blanket block, from a security plugin, a CDN “block AI bots” switch or an old robots.txt, that stops the search bots too. The{" "}
          <Link href="/ai-crawler-checker" className="font-semibold text-accent hover:underline">
            AI crawler checker
          </Link>{" "}
          finds it in seconds.
        </p>
      </section>

      <section className="mt-14 max-w-[860px]">
        <h2 className="font-display text-[28px] leading-[1.1] font-bold sm:text-[34px]">Frequently asked questions</h2>
        <FaqList faq={FAQ} />
      </section>
      <CtaBand title="Are AI bots getting into your site?" lead="Check robots.txt and your firewall against every AI bot, free." href="/ai-crawler-checker" label="Check my site" />
    </DirectoryShell>
  );
}
