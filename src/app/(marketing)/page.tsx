import { readFileSync } from "node:fs";
import path from "node:path";
import Script from "next/script";
import "@/components/landing/landing.css";
import "@/components/landing/film.css";
import "@/components/landing/lively.css";

// The landing page is ported as-is from the original design (markup + styles +
// vanilla JS for the tour, pricing toggle, scan demo and sound). It is read at
// build time and prerendered as static HTML.
const read = (f: string) =>
  readFileSync(path.join(process.cwd(), "src/components/landing", f), "utf8");
// The demo film (film.html + public/ad-film.js) sits right after the stats.
// The sample report preview follows the film.
// "Book a strategy call" opens our own booking page (/book).
const withBooking = (html: string) => html.replace("{{BOOK_URL}}", "/book");
const markup = withBooking(read("markup.html").replace("<!--FILM-->", read("film.html") + read("sample-report.html")));

export default function Home() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      <Script src="/landing.js" strategy="afterInteractive" />
      <Script src="/ad-film.js" strategy="afterInteractive" />
      <Script src="/lively.js" strategy="afterInteractive" />
    </>
  );
}
