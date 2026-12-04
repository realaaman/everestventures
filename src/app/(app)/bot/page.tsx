import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal/legal";

export const metadata: Metadata = { title: "VisibloomBot · Visibloom" };

// The page our crawler's user agent points to.
export default function BotPage() {
  return (
    <LegalPage title="VisibloomBot" updated="December 5, 2026">
      <p>VisibloomBot is the crawler Visibloom uses to read a business&rsquo;s public website when that business, or someone working for it, asks us to scan it. It identifies itself as <code>VisibloomBot/1.0</code>.</p>

      <h2>What it does</h2>
      <ul>
        <li>Reads up to about 15 public pages of the site, the way AI assistants&rsquo; crawlers do: plain HTML, no logins, no forms.</li>
        <li>Checks <code>robots.txt</code>, the sitemap and <code>llms.txt</code>, and reports which AI crawlers the site blocks.</li>
        <li>Uses what it reads to describe the business back to its owner and to suggest fixes.</li>
      </ul>

      <h2>What it doesn&rsquo;t do</h2>
      <ul>
        <li>It never crawls sites nobody asked us to scan, and it never submits forms or signs in.</li>
        <li>It reads a handful of pages, a few at a time, so it puts no real load on your server.</li>
      </ul>

      <h2>Blocking it</h2>
      <p>VisibloomBot follows <code>robots.txt</code>. To keep it out of your whole site, add:</p>
      <pre>User-agent: VisibloomBot{"\n"}Disallow: /</pre>
      <p>Questions or concerns: <Contact />.</p>
    </LegalPage>
  );
}
