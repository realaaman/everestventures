import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, DirectoryShell, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { COMPARE_CHECKED_LABEL, COMPETITORS, VISIBLOOM } from "@/lib/compare";

const TITLE = "Visibloom Alternatives & Comparisons (2026)";
const DESC = "How Visibloom compares with Wellows, BrightLocal, Local Falcon, Otterly.AI, Peec AI and Birdeye on price, AI engines, website and reviews.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | Visibloom` },
  description: DESC,
  alternates: { canonical: "/compare" },
  openGraph: { title: TITLE, description: DESC, url: "/compare", type: "website", siteName: "Visibloom", images: [{ url: "/og/compare", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og/compare"] },
};

export default function CompareHub() {
  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["Compare"]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "CollectionPage", name: TITLE, description: DESC, url: `${SITE}/compare`, hasPart: COMPETITORS.map((c) => ({ "@type": "WebPage", name: `Visibloom vs ${c.name}`, url: `${SITE}/compare/${c.slug}` })) },
          crumbsLd([["Visibloom", "/"], ["Compare", "/compare"]]),
        ],
      })}
      <div className="mt-6 max-w-[820px]">
        <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Compare</p>
        <h1 className="mt-2 font-display text-[36px] leading-[1.05] font-bold sm:text-[52px]">How Visibloom compares</h1>
        <p className="mt-5 text-[17px] leading-relaxed text-ink/85">
          Most AI visibility tools tell you where you stand. Visibloom shows you, then does the fixing for a local business: a website built from your Google reviews, pages that answer what customers ask AI, review replies and Google profile fixes. Here’s an honest look at how it stacks up, including where the others are the better pick.
        </p>
        <p className="mt-3 text-sm text-muted">Updated {COMPARE_CHECKED_LABEL}. Facts about other tools come from their own websites.</p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {COMPETITORS.map((c) => (
          <Link key={c.slug} href={`/compare/${c.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
            <p className="font-display text-2xl font-bold">
              Visibloom <span className="text-muted">vs</span> {c.name}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">{c.takeaways[0]}</p>
            <p className="mt-4 text-sm font-semibold text-accent group-hover:underline">Read the comparison →</p>
          </Link>
        ))}
      </div>
      <div className="mt-12 max-w-[820px] rounded-[22px] bg-cream2 p-6">
        <p className="font-display text-xl font-bold">What every Visibloom plan includes</p>
        <ul className="mt-3 grid gap-2 text-[15px] leading-relaxed">
          <li>• AI engines checked: {VISIBLOOM.engines}</li>
          <li>• {VISIBLOOM.site}</li>
          <li>• {VISIBLOOM.content}</li>
          <li>• {VISIBLOOM.reviews}</li>
          <li>• Publishing to {VISIBLOOM.publishing}</li>
          <li>• {VISIBLOOM.trial}; {VISIBLOOM.guarantee}</li>
        </ul>
      </div>
      <CtaBand title="See if ChatGPT recommends your business" lead="Free AI visibility scan. No card. About a minute." href="/scan" label="Run my free scan" />
    </DirectoryShell>
  );
}
