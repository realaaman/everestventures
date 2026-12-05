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
// "Book a strategy call" goes to NEXT_PUBLIC_BOOKING_URL (e.g. a Calendly link);
// without one the button is left out rather than pointing nowhere.
const bookUrl = process.env.NEXT_PUBLIC_BOOKING_URL?.trim();
const withBooking = (html: string) =>
  bookUrl && /^https:\/\//.test(bookUrl)
    ? html.replace("{{BOOK_URL}}", bookUrl.replace(/"/g, "%22")).replace("data-book-call>", 'data-book-call target="_blank" rel="noopener">')
    : html.replace(/<a href="\{\{BOOK_URL\}\}"[\s\S]*?<\/a>\n?/, "");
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
