import { readFileSync } from "node:fs";
import path from "node:path";
import Script from "next/script";
import { getPricing } from "@/lib/billing/pricing";
import { pricingHtml, promoBar } from "@/components/landing/pricing-html";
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

// Logos of the AI platforms we track, reused from the homepage's trust row.
const LOGOS = ["ChatGPT", "Gemini", "Google AI Overviews", "Perplexity", "Claude"]
  .map((name) => markup.split('<span class="eng">').find((part) => part.includes(`<b>${name}</b>`))?.match(/<svg class="eng-logo"[\s\S]*?<\/svg>/)?.[0])
  .filter((x): x is string => Boolean(x));

export default async function Home() {
  // Pricing comes from the live pricing settings (admin-editable).
  const pricing = await getPricing();
  const html = markup.replace("<!--PRICING-->", pricingHtml(pricing, LOGOS)).replace("<header id=\"hdr\">", `<header id="hdr">${promoBar(pricing)}`);
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <Script src="/landing.js" strategy="afterInteractive" />
      <Script src="/ad-film.js" strategy="afterInteractive" />
      <Script src="/lively.js" strategy="afterInteractive" />
      {/* Signed-in visitors see Dashboard instead of Sign in / Sign up, so the logo and nav never look like a logout. */}
      <Script id="vb-session-nav" strategy="afterInteractive">
        {`(function(){try{if(!/sb-[^=]+-auth-token/.test(document.cookie))return;document.querySelectorAll('a[href="/login"]').forEach(function(a){a.setAttribute('href','/dashboard');a.textContent='Dashboard';});document.querySelectorAll('a[href="/signup"]').forEach(function(a){a.style.display='none';});}catch(e){}})();`}
      </Script>
    </>
  );
}
