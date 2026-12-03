import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd, ViewBeacon } from "@/components/sites/parts";
import { SiteView } from "@/components/sites/site-view";
import { pageJsonLd } from "@/lib/sites/view";
import { publicSite, publicUrl } from "@/lib/sites/store";
import { loadSite, photosFor } from "../load";

type Params = { params: Promise<{ site: string; page: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { site: key, page: slug } = await params;
  const site = await publicSite(decodeURIComponent(key).toLowerCase().replace(/^www\./, ""));
  const page = site?.content.pages.find((p) => p.slug === slug);
  if (!site || !page) return { title: "Not found", robots: { index: false } };
  const url = `${publicUrl(site)}/${page.slug}`;
  return {
    title: `${page.title} · ${site.content.name}`,
    description: page.answer.slice(0, 160),
    alternates: { canonical: url },
    openGraph: { title: page.title, description: page.answer.slice(0, 160), url, siteName: site.content.name, type: "article" },
  };
}

export default function TopicRoute({ params }: Params) {
  return (
    <Suspense>
      <Topic params={params} />
    </Suspense>
  );
}

async function Topic({ params }: Params) {
  const { site: key, page: slug } = await params;
  const live = await loadSite(key);
  const page = live?.site.content.pages.find((p) => p.slug === slug);
  if (!live || !page) notFound();
  const { site } = await photosFor(live.site, live.base);
  return (
    <>
      <JsonLd data={pageJsonLd(site, live.url, page)} />
      <SiteView site={site} base={live.base} photos={[]} page={page} badge={live.tier !== "growth" && live.tier !== "agency"} />
      <ViewBeacon siteId={site.id} />
    </>
  );
}
