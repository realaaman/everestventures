import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, DirectoryShell, SITE, crumbsLd, ld } from "@/components/tools/directory";
import { INDUSTRIES, INDUSTRY_UPDATED } from "@/lib/industries";

const TITLE = "AI visibility by industry | Visibloom";
const DESC = "How plumbers, dentists, roofers, lawyers, HVAC companies and other local businesses get recommended by ChatGPT, Google AI and Gemini.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESC,
  alternates: { canonical: "/for" },
  openGraph: { title: TITLE, description: DESC, url: "/for", type: "website", siteName: "Visibloom", images: [{ url: "/og/compare", width: 1200, height: 630 }] },
};

export default function IndustriesHub() {
  return (
    <DirectoryShell crumbs={[["Visibloom", "/"], ["Industries"]]}>
      {ld({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "CollectionPage", name: TITLE, description: DESC, url: `${SITE}/for`, dateModified: INDUSTRY_UPDATED, hasPart: INDUSTRIES.map((i) => ({ "@type": "WebPage", name: `AI visibility for ${i.name}`, url: `${SITE}/for/${i.slug}` })) },
          crumbsLd([["Visibloom", "/"], ["Industries", "/for"]]),
        ],
      })}
      <div className="mt-6 max-w-[820px]">
        <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Industries</p>
        <h1 className="mt-2 font-display text-[36px] leading-[1.05] font-bold sm:text-[52px]">AI visibility for your trade</h1>
        <p className="mt-5 text-[17px] leading-relaxed text-ink/85">
          Customers ask AI for a specific trade in a specific city. Pick yours to see the questions people ask, what helps a business get recommended, and how Visibloom helps.
        </p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {INDUSTRIES.map((i) => (
          <Link key={i.slug} href={`/for/${i.slug}`} className="group rounded-[24px] bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
            <p className="font-display text-2xl font-bold capitalize">{i.name}</p>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">{i.asks[0]}</p>
            <p className="mt-4 text-sm font-semibold text-accent group-hover:underline">See how AI recommends {i.name} →</p>
          </Link>
        ))}
      </div>
      <CtaBand title="See if AI recommends your business" lead="Free AI visibility scan. No card. About a minute." href="/scan" label="Run my free scan" />
    </DirectoryShell>
  );
}
