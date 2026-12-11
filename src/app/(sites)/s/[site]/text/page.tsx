import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { loadSite } from "../load";

// The text-only version of a business website: the same facts and pages as the main site,
// as plain semantic HTML that AI assistants can read in one request. It links back to the
// main site, and the main site links here, so nothing is hidden from anyone.

type Params = { params: Promise<{ site: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const live = await loadSite((await params).site);
  if (!live) return { title: "Not found", robots: { index: false } };
  const c = live.site.content;
  // Canonical points at the main site so search engines index one version of the content.
  return { title: `${c.name}: text version`, description: c.seo.description, alternates: { canonical: live.url } };
}

export default function TextVersion({ params }: Params) {
  return (
    <Suspense>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Params) {
  const live = await loadSite((await params).site);
  if (!live) notFound();
  const c = live.site.content;
  const home = live.url;
  const address = [c.address, c.city, c.region].filter(Boolean).join(", ");
  const base = { maxWidth: 760, margin: "0 auto", padding: "24px 18px", fontFamily: "system-ui, sans-serif", lineHeight: 1.6, color: "#15130F" } as const;

  return (
    <main style={base}>
      <p>
        <a href={home}>Back to the {c.name} website</a>
      </p>
      <h1>{c.name}</h1>
      <p>{c.subheadline}</p>
      <ul>
        <li>Category: {c.category}</li>
        {address && <li>Location: {address}</li>}
        {c.phone && <li>Phone: {c.phone}</li>}
        {c.rating && (
          <li>
            Google rating: {c.rating}/5 from {c.reviewCount ?? "many"} reviews
          </li>
        )}
        {c.areas.length > 0 && <li>Areas served: {c.areas.join(", ")}</li>}
        {c.hours?.length ? <li>Hours: {c.hours.join("; ")}</li> : null}
      </ul>

      <section>
        <h2>About</h2>
        {c.about.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>

      {c.services.length > 0 && (
        <section>
          <h2>Services</h2>
          <ul>
            {c.services.map((s) => (
              <li key={s.name}>
                <strong>{s.name}:</strong> {s.description}
              </li>
            ))}
          </ul>
        </section>
      )}

      {c.reviews.length > 0 && (
        <section>
          <h2>What customers say</h2>
          <ul>
            {c.reviews.map((r, i) => (
              <li key={i}>
                &ldquo;{r.quote}&rdquo; ({r.rating}★, {r.author ?? "Google reviewer"})
              </li>
            ))}
          </ul>
        </section>
      )}

      {c.faqs.length > 0 && (
        <section>
          <h2>Frequently asked questions</h2>
          {c.faqs.map((f) => (
            <div key={f.q}>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
      )}

      {c.pages.length > 0 && (
        <section>
          <h2>Pages</h2>
          <ul>
            {c.pages.map((p) => (
              <li key={p.slug}>
                <a href={`${home}/${p.slug}`}>{p.title}</a>: {p.answer}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
