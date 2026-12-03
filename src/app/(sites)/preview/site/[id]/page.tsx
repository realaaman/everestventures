import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteView } from "@/components/sites/site-view";
import { overrides, previewPhotos, previewSite } from "./load";

export const metadata: Metadata = { title: "Site preview", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; p?: string }> };

export default function PreviewRoute(props: Props) {
  return (
    <Suspense>
      <Preview {...props} />
    </Suspense>
  );
}

async function Preview({ params, searchParams }: Props) {
  const { id } = await params;
  const raw = await previewSite(id);
  const { urls, site } = await previewPhotos(raw);
  return <SiteView site={site} base={`/preview/site/${id}`} photos={urls} badge {...overrides(await searchParams)} />;
}
