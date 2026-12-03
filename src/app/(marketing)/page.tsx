import { readFileSync } from "node:fs";
import path from "node:path";
import Script from "next/script";
import "@/components/landing/landing.css";

// The landing page is ported as-is from the original design (markup + styles +
// vanilla JS for the tour, pricing toggle, scan demo and sound). It is read at
// build time and prerendered as static HTML.
const markup = readFileSync(
  path.join(process.cwd(), "src/components/landing/markup.html"),
  "utf8",
);

export default function Home() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      <Script src="/landing.js" strategy="afterInteractive" />
    </>
  );
}
