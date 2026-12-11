import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd, ViewBeacon } from "@/components/sites/parts";
import { AudienceChoice } from "@/components/sites/audience-choice";
import { SiteView } from "@/components/sites/site-view";
import { homeJsonLd } from "@/lib/sites/view";
import { publicSite, publicUrl } from "@/lib/sites/store";
import { loadSite, photosFor } from "./load";

type Params = { params: Promise<{ site: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { site: key } = await params;
  const site = await publicSite(decodeURIComponent(key).toLowerCase().replace(/^www\./, ""));
  if (!site) return { title: "Not found", robots: { index: false } };
  const c = site.content;
  const url = publicUrl(site);
  return {
    title: c.seo.title,
    description: c.seo.description,
    alternates: { canonical: url },
    openGraph: { title: c.seo.title, description: c.seo.description, url, siteName: c.name, type: "website" },
    twitter: { card: "summary_large_image", title: c.seo.title, description: c.seo.description },
  };
}

export default function SiteHome({ params }: Params) {
  return (
    <Suspense>
      <Home params={params} />
    </Suspense>
  );
}

async function Home({ params }: Params) {
  const { site: key } = await params;
  const live = await loadSite(key);
  if (!live) notFound();
  const { urls, site } = await photosFor(live.site, live.base);
  return (
    <>
      <JsonLd data={homeJsonLd(site, live.url)} />
      <AudienceChoice />
      <SiteView site={site} base={live.base} photos={urls} badge={live.tier !== "growth" && live.tier !== "agency"} />
      <ViewBeacon siteId={site.id} />
    </>
  );
}
