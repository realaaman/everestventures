import type { Metadata } from "next";
import { Suspense } from "react";
import { previewPhotos, previewSite } from "../load";
import { LiveSite } from "./live-site";

export const metadata: Metadata = { title: "Studio canvas", robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }> };

// The studio's canvas: the site rendered from the editor's unsaved draft.
export default function CanvasRoute(props: Props) {
  return (
    <Suspense>
      <Canvas {...props} />
    </Suspense>
  );
}

async function Canvas({ params }: Props) {
  const { id } = await params;
  const raw = await previewSite(id);
  const { urls, site } = await previewPhotos(raw);
  return <LiveSite initial={site} photos={urls} base={`/preview/site/${id}`} />;
}
