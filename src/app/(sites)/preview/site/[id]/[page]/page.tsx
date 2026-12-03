import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteView } from "@/components/sites/site-view";
import { overrides, previewSite } from "../load";

export const metadata: Metadata = { title: "Page preview", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string; page: string }>; searchParams: Promise<{ t?: string; p?: string }> };

export default function PreviewPageRoute(props: Props) {
  return (
    <Suspense>
      <PreviewPage {...props} />
    </Suspense>
  );
}

async function PreviewPage({ params, searchParams }: Props) {
  const { id, page: slug } = await params;
  const site = await previewSite(id);
  const page = site.content.pages.find((p) => p.slug === slug);
  if (!page) notFound();
  return <SiteView site={site} base={`/preview/site/${id}`} photos={[]} page={page} badge {...overrides(await searchParams)} />;
}
