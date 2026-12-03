import { describe, expect, it } from "vitest";
import { auditChecks, nameFromTitle, parsePage } from "@/lib/scan/website";
import { buildFixes } from "@/lib/scan/fixes";

const GOOD = `<!doctype html><html><head>
<title>Lone Star Realty | Real Estate Agent in Austin, TX</title>
<meta name="description" content="Lone Star Realty helps families buy and sell homes across Austin, Round Rock and Cedar Park.">
<meta name="viewport" content="width=device-width"><meta property="og:title" content="Lone Star Realty">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"x"},
{"@type":"RealEstateAgent","name":"Lone Star Realty","telephone":"(512) 555-0142","url":"https://lonestar.example",
"address":{"@type":"PostalAddress","streetAddress":"123 Congress Ave","addressLocality":"Austin","addressRegion":"TX","postalCode":"78701","addressCountry":"US"},
"geo":{},"openingHours":"Mo-Fr 09:00-17:00","aggregateRating":{},"sameAs":[]}]}</script>
</head><body><h1>Austin homes, sold with care</h1><a href="tel:+15125550142">Call</a>
<a href="/services/buying">Buying</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/areas-we-serve">Areas</a>
<h2>Frequently asked questions</h2><p>How long does it take? About 30 days. Do you charge buyers? No. Can I sell and buy at once? Yes.</p>
<p>What our clients say ★★★★★</p><img src="a.jpg" alt="Our team">
${"<p>We help Austin families buy and sell homes with honest advice and local knowledge. </p>".repeat(30)}
</body></html>`;

describe("website reader", () => {
  it("reads identity from schema.org, including the business type", () => {
    const { identity, page, links } = parsePage("https://lonestar.example/", GOOD);
    expect(identity).toMatchObject({ name: "Lone Star Realty", city: "Austin", region: "TX", street: "123 Congress Ave", category: "Real estate agent" });
    expect(page.hasFaq).toBe(true);
    expect(page.h1).toHaveLength(1);
    expect(links).toContain("https://lonestar.example/about");
  });

  it("falls back to the page title for the name", () => {
    expect(nameFromTitle("Home | The Residential Address")).toBe("The Residential Address");
    expect(nameFromTitle("Acme Dental – Dentist in Austin")).toBe("Acme Dental");
  });

  it("a good site passes nearly everything; a bare site fails the important checks", () => {
    const p = parsePage("https://lonestar.example/", GOOD);
    const base = { origin: "https://lonestar.example", blockedBots: [], hasSitemap: true, llms: false, homeMs: 400, maxScripts: 2, services: ["Buying", "Selling", "Relocation"] };
    const good = auditChecks({ ...base, links: p.links, pages: [p.page], identity: p.identity, schemaComplete: p.schemaComplete, google: { googlePhone: "+1 512-555-0142", googleStreet: "123 Congress Ave, Austin" } });
    expect(good.filter((c) => !c.ok).map((c) => c.id)).toEqual(["llms-txt"]);

    const bare = parsePage("http://bare.example/", "<html><head><title>Home</title></head><body><div id=root></div></body></html>");
    const bad = auditChecks({ ...base, origin: "http://bare.example", pages: [bare.page], identity: bare.identity, schemaComplete: 0, maxScripts: 12, services: [], blockedBots: ["GPTBot"] });
    const failed = bad.filter((c) => !c.ok).map((c) => c.id);
    expect(failed).toEqual(expect.arrayContaining(["https", "ai-crawlers", "js-only", "schema-local", "faq", "areas", "viewport", "phone-visible"]));
  });

  it("mismatched phone between site and Google is flagged", () => {
    const p = parsePage("https://lonestar.example/", GOOD);
    const checks = auditChecks({ origin: "https://lonestar.example", pages: [p.page], blockedBots: [], hasSitemap: true, llms: true, identity: p.identity, schemaComplete: 8, homeMs: 300, maxScripts: 1, services: [], google: { googlePhone: "(512) 555-9999" } });
    expect(checks.find((c) => c.id === "nap")?.ok).toBe(false);
  });

  it("failed checks become fixes, most important first", () => {
    const bare = parsePage("http://bare.example/", "<html><head><title>Home</title></head><body><div id=root></div></body></html>");
    const checks = auditChecks({ origin: "http://bare.example", pages: [bare.page], blockedBots: ["GPTBot"], hasSitemap: false, llms: false, identity: {}, schemaComplete: 0, homeMs: 300, maxScripts: 12, services: [] });
    const fixes = buildFixes(
      { name: "Bare", category: "Plumber", city: "Austin", country: "US", website: "http://bare.example", reviewCount: 500, rating: 4.9,
        site: { origin: "http://bare.example", pagesRead: 1, blockedBots: ["GPTBot"], schemaTypes: [], checks } },
      { score: 80, engineScores: {}, namedCount: 1, answeredCount: 1, prompts: [], competitors: [], sources: [] },
    );
    expect(fixes[0].key).toBe("site:ai-crawlers");
    expect(fixes.map((f) => f.key)).toContain("site:schema-local");
    expect(fixes.filter((f) => f.key === "technical:robots")).toHaveLength(0);
  });
});

describe("identity from page text", () => {
  it("finds the city from an address on the page", () => {
    const { identity } = parsePage("https://x.example/", "<html><head><title>Acme Homes</title></head><body><footer>Acme Homes · 500 Main St, Round Rock, TX 78664</footer></body></html>");
    expect(identity).toMatchObject({ city: "Round Rock", region: "TX", postalCode: "78664" });
  });
});
