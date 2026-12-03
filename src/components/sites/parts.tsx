/* eslint-disable @next/next/no-img-element */
import { isHidden, lookOf, sectionOrder } from "@/lib/sites/sections";
import { CustomBlockView } from "./blocks";
import type { SectionId, SiteContent, SiteRow, TemplateId, TopicPage } from "@/lib/sites/types";
import { hoursRows, mapEmbed, mapsUrl, telHref } from "@/lib/sites/view";

/** What every template receives. */
export type SiteProps = {
  site: SiteRow;
  base: string;          // link prefix: "" on the site's own host, "/s/<slug>" on the app
  photos: string[];      // image URLs (already proxied)
  page?: TopicPage;      // a topic page instead of the home page
  badge: boolean;        // "Built with Visibloom"
};

export const href = (base: string, path = "") => `${base}${path}` || "/";
export const home = (base: string, hash = "") => `${base || ""}/${hash}`.replace(/\/\/+/g, "/");

export function Icon({ name, size = 18 }: { name: "phone" | "pin" | "clock" | "arrow" | "check" | "star" | "quote" | "menu" | "plus" | "spark"; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "phone": return <svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>;
    case "pin": return <svg {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>;
    case "clock": return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "arrow": return <svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case "check": return <svg {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
    case "star": return <svg {...p} fill="currentColor" stroke="none"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" /></svg>;
    case "quote": return <svg {...p} fill="currentColor" stroke="none"><path d="M4 18v-5.5C4 8 6.4 5.4 10 5l.6 1.9C8.6 7.6 7.6 9 7.5 11H10v7zm9.5 0v-5.5c0-4.5 2.4-7.1 6-7.5l.6 1.9c-2 .7-3 2.1-3.1 4.1H20v7z" /></svg>;
    case "menu": return <svg {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "plus": return <svg {...p}><path d="M12 5v14M5 12h14" /></svg>;
    case "spark": return <svg {...p}><path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6z" /></svg>;
  }
}

export function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="vb-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} style={{ opacity: rating >= i - 0.25 ? 1 : 0.25 }}><Icon name="star" size={size} /></span>
      ))}
    </span>
  );
}

export const initials = (name: string) => name.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
export const firstName = (author?: string) => (author ? author.split(/\s+/)[0] : "Google reviewer");

export function JsonLd({ data }: { data: unknown }) {
  // JSON-LD is data, not markup: escape "<" so a quote can't close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function CallButton({ c, className, label }: { c: SiteContent; className: string; label?: string }) {
  const tel = telHref(c.phone);
  return tel ? (
    <a className={className} href={tel}><Icon name="phone" /> {label ?? c.phone}</a>
  ) : (
    <a className={className} href={mapsUrl(c)} target="_blank" rel="noopener"><Icon name="pin" /> {label ?? "Get directions"}</a>
  );
}

export function HoursTable({ hours, className = "vb-hours" }: { hours?: string[]; className?: string }) {
  const rows = hoursRows(hours);
  if (!rows.length) return null;
  return (
    <table className={className}>
      <tbody>
        {rows.map((r) => (
          <tr key={r.day}><th scope="row">{r.day}</th><td>{r.time}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export function Faq({ items, className = "vb-faq", path }: { items: { q: string; a: string }[]; className?: string; path?: string }) {
  return (
    <div className={className}>
      {items.map((f, i) => (
        <details key={i} open={i === 0}>
          <summary><span {...(path ? ed(`${path}.${i}.q`) : {})}>{f.q}</span><i aria-hidden><Icon name="plus" /></i></summary>
          <p {...(path ? ed(`${path}.${i}.a`) : {})}>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function MapFrame({ c, className = "vb-map" }: { c: SiteContent; className?: string }) {
  return <iframe className={className} title={`Map to ${c.name}`} src={mapEmbed(c)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />;
}

export function Photo({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  return src ? <img className={className} src={src} alt={alt} loading="lazy" decoding="async" /> : null;
}

/** The mobile "call / directions" bar every template shares. */
export function MobileBar({ c }: { c: SiteContent }) {
  const tel = telHref(c.phone);
  return (
    <nav className="vb-mbar" aria-label="Quick actions">
      {tel && <a href={tel}><Icon name="phone" /> Call</a>}
      <a href={mapsUrl(c)} target="_blank" rel="noopener"><Icon name="pin" /> Directions</a>
    </nav>
  );
}

export function Credits({ site, badge }: { site: SiteRow; badge: boolean }) {
  const c = site.content;
  return (
    <p className="vb-credits">
      Reviews quoted word for word from Google.{c.showPhotos && c.photoCredits?.length ? ` Photos via Google: ${c.photoCredits.slice(0, 4).join(", ")}.` : ""}
      {badge && (
        <> · <a href="https://everestventures.vercel.app/?ref=site" rel="noopener">Built with Visibloom</a></>
      )}
    </p>
  );
}

/** Links to the AI answer pages, so people and crawlers can find them. */
export function PageLinks({ site, base, className = "vb-pagelinks", exclude }: { site: SiteRow; base: string; className?: string; exclude?: string }) {
  const pages = site.content.pages.filter((p) => p.slug !== exclude);
  if (!pages.length) return null;
  return (
    <ul className={className}>
      {pages.map((p) => (
        <li key={p.slug}><a href={href(base, `/${p.slug}`)}>{p.title}</a></li>
      ))}
    </ul>
  );
}

/** A topic page's body: short answer first (what AI quotes), then detail, FAQ and a way to act. */
export function TopicArticle({ site, base, page }: { site: SiteRow; base: string; page: TopicPage }) {
  const c = site.content;
  return (
    <article className="vb-article">
      <nav className="vb-crumbs" aria-label="Breadcrumb"><a href={home(base)}>{c.name}</a> <span>/</span> <span>{page.title}</span></nav>
      <h1>{page.title}</h1>
      <div className="vb-answer"><strong>Short answer</strong><p>{page.answer}</p></div>
      {page.sections.map((s, i) => (
        <section key={i}><h2>{s.heading}</h2>{s.body.split(/\n{2,}/).map((p, j) => <p key={j}>{p}</p>)}</section>
      ))}
      {c.reviews[0] && (
        <figure className="vb-article-quote"><blockquote>&ldquo;{c.reviews[0].quote}&rdquo;</blockquote><figcaption>{firstName(c.reviews[0].author)}, Google review · <Stars rating={c.reviews[0].rating} size={13} /></figcaption></figure>
      )}
      {page.faqs.length > 0 && (<><h2>Questions people ask</h2><Faq items={page.faqs} /></>)}
      <aside className="vb-article-cta">
        <div><strong>{c.name}</strong><span>{[c.address, c.phone].filter(Boolean).join(" · ")}</span></div>
        <CallButton c={c} className="vb-btn" label={c.phone ? `Call ${c.phone}` : undefined} />
      </aside>
      <PageLinks site={site} base={base} exclude={page.slug} />
      <p className="vb-updated">Updated {new Date(page.updatedAt ?? page.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
    </article>
  );
}

/**
 * The home page's sections in the client's order, minus hidden ones, plus the
 * blocks the client added. Each built-in block gets its position (1-based,
 * counting only what's shown) for numbered labels. The wrapper has no box of
 * its own unless the client gave the section a look; the studio uses it to
 * find a section.
 */
export function Sections({ site, template, blocks }: { site: SiteRow; template: TemplateId; blocks: Partial<Record<SectionId, (n: number) => React.ReactNode>> }) {
  const c = site.content;
  let n = 0;
  return (
    <>
      {sectionOrder(template, c).map((id) => {
        if (isHidden(c, id)) return null;
        let node: React.ReactNode;
        if (id.startsWith("b:")) {
          const i = (c.blocks ?? []).findIndex((b) => `b:${b.id}` === id);
          if (i < 0) return null;
          node = <CustomBlockView b={c.blocks![i]} path={`blocks.${i}`} cta={<CallButton c={c} className="vb-btn" label={c.cta} />} />;
        } else {
          node = blocks[id as SectionId]?.(n + 1);
        }
        if (!node) return null;
        n++;
        const look = lookOf(c, id);
        const styled = (look.bg && look.bg !== "default") || (look.space && look.space !== "normal");
        return styled ? (
          <div key={id} data-vb-section={id} className={`vb-look vb-bg-${look.bg ?? "default"} vb-space-${look.space ?? "normal"}`}>{node}</div>
        ) : (
          <div key={id} data-vb-section={id} style={{ display: "contents" }}>{node}</div>
        );
      })}
    </>
  );
}

/** The client's logo, or the design's own mark. */
export function BrandMark({ c, children }: { c: SiteContent; children: React.ReactNode }) {
  return c.media?.logo ? <img className="vb-logo" src={c.media.logo} alt={c.name} data-vb-media="media.logo" /> : <>{children}</>;
}

/** Edit handle for a text field in the studio (ignored on the live site). */
export const ed = (path: string, multiline?: boolean) => (multiline ? { "data-vb-edit": path, "data-vb-multiline": "" } : { "data-vb-edit": path });

/** Marks the hero so the studio can select it. */
export const heroMark = { "data-vb-section": "hero" } as const;

/** Counts a view of the live site (no cookies, nothing personal). Not used in previews. */
export function ViewBeacon({ siteId }: { siteId: string }) {
  const js = `(function(){try{if(navigator.webdriver)return;var u=new URLSearchParams(location.search).get("utm_source");navigator.sendBeacon("/api/t",new Blob([JSON.stringify({k:"s:${siteId}",p:location.pathname,r:document.referrer,u:u})],{type:"text/plain"}))}catch(e){}})()`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
