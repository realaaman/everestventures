/* eslint-disable @next/next/no-img-element */
import { isHidden, titleOf } from "@/lib/sites/sections";
import { RECIPES, type PresetId, type Variants } from "@/lib/sites/presets";
import type { SectionId, SiteContent } from "@/lib/sites/types";
import { mapsUrl } from "@/lib/sites/view";
import { BrandMark, CallButton, Credits, Faq, HoursTable, Icon, MapFrame, MobileBar, PageLinks, Sections, Stars, TopicArticle, ed, firstName, heroMark, home, initials, type SiteProps } from "./parts";

// One engine, twenty designs. Each design is a recipe (presets.ts): which
// layout every part of the page uses, plus type, shapes and colour. The
// client can also swap a single section's layout (content.style.variants).

export function variantsOf(template: PresetId, c: SiteContent): Variants {
  return { ...RECIPES[template].v, ...(c.style?.variants ?? {}) } as Variants;
}

const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s);
const pad = (n: number) => String(n).padStart(2, "0");
const cssVars = (v: Record<string, string | number>) => v as React.CSSProperties;
/** Repeat a short list so a 3D ring has enough faces; repeats are marked so they aren't read twice. */
function fill<T>(list: T[], min: number, max: number) {
  const out: { item: T; i: number; dup: boolean }[] = [];
  for (let k = 0; list.length && (out.length < min || k < list.length) && out.length < max; k++) out.push({ item: list[k % list.length], i: k % list.length, dup: k >= list.length });
  return out;
}

/** Cards lean toward the pointer (3D designs only; skipped on touch screens and for reduced motion). */
const TILT = `(function(){if(!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(hover: hover)').matches)return;var S='.cx-3d [data-tilt],.cx-3d .cx-svc-cards .cx-card,.cx-3d .cx-rev-grid .cx-review,.cx-3d .cx-rev-wall .cx-review,.cx-3d .cx-spot-side .cx-review,.cx-3d .cx-highs-chips article,.cx-3d .cx-svc-tiles article',last=null;document.addEventListener('pointermove',function(e){var el=e.target&&e.target.closest?e.target.closest(S):null;if(last&&last!==el){last.style.removeProperty('--rx');last.style.removeProperty('--ry')}last=el;if(!el)return;var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,m=el.hasAttribute('data-tilt')?12:7;el.style.setProperty('--rx',(-y*m).toFixed(2)+'deg');el.style.setProperty('--ry',(x*m).toFixed(2)+'deg')},{passive:true})})();`;

function Eyebrow({ n, children }: { n?: number; children: React.ReactNode }) {
  return (
    <p className="cx-eb">
      {n ? <i>{pad(n)}</i> : null}
      <span>{children}</span>
    </p>
  );
}

function Head({ n, eyebrow, title, path, center, children }: { n?: number; eyebrow: string; title: string; path: string; center?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`cx-head${center ? " cx-center" : ""}`}>
      <Eyebrow n={n}>{eyebrow}</Eyebrow>
      <h2 {...ed(path)}>{title}</h2>
      {children}
    </div>
  );
}

function RatingLine({ c }: { c: SiteContent }) {
  if (!c.rating) return <p className="cx-tag">{c.tagline}</p>;
  return (
    <p className="cx-tag">
      <Stars rating={c.rating} size={14} /> <b>{c.rating}</b>
      {c.reviewCount ? <span> · {c.reviewCount} Google reviews</span> : null}
    </p>
  );
}

function Ctas({ c, invert }: { c: SiteContent; invert?: boolean }) {
  return (
    <div className="cx-ctas">
      <CallButton c={c} className={`cx-btn${invert ? " cx-btn-inv" : ""}`} label={c.cta} />
      <a className={`cx-btn cx-btn-ghost${invert ? " cx-btn-ghost-inv" : ""}`} href={mapsUrl(c)} target="_blank" rel="noopener">
        <Icon name="pin" /> Directions
      </a>
    </div>
  );
}

/** No photo yet: a designed panel instead of an empty box. */
function Placeholder({ c, media = "media.hero", className = "" }: { c: SiteContent; media?: string; className?: string }) {
  return (
    <div className={`cx-ph ${className}`} data-vb-media={media}>
      <span className="cx-ph-mark">{initials(c.name)}</span>
      {c.services.length > 0 && (
        <ul>
          {c.services.slice(0, 3).map((s, i) => (
            <li key={i}>
              <Icon name="check" size={15} /> {s.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HeroImg({ src, c, className = "" }: { src?: string; c: SiteContent; className?: string }) {
  return src ? <img className={`cx-hero-img ${className}`} src={src} alt={c.name} data-vb-media="media.hero" /> : <Placeholder c={c} className={className} />;
}

/* ------------------------------------------------------------------ header */

function Header({ v, c, base }: { v: Variants["header"]; c: SiteContent; base: string }) {
  const links = (
    <nav className="cx-nav">
      {!isHidden(c, "services") && <a href={home(base, "#services")}>Services</a>}
      {!isHidden(c, "about") && <a href={home(base, "#about")}>About</a>}
      {!isHidden(c, "reviews") && c.reviews.length > 0 && <a href={home(base, "#reviews")}>Reviews</a>}
      {!isHidden(c, "faq") && <a href={home(base, "#faq")}>FAQ</a>}
      {!isHidden(c, "contact") && <a href={home(base, "#contact")}>Contact</a>}
    </nav>
  );
  const brand = (
    <a className="cx-brand" href={home(base)}>
      <BrandMark c={c}>
        <span className="cx-mark">{initials(c.name)}</span>
        <span className="cx-name">{c.name}</span>
      </BrandMark>
    </a>
  );
  const call = <CallButton c={c} className="cx-btn cx-btn-sm" label={c.phone ? c.phone : c.cta} />;
  return (
    <>
      {v === "split" && (
        <div className="cx-topline">
          <div className="vb-wrap">
            <span>{c.address ?? c.city}</span>
            <span>{c.hours?.[0] ? c.hours[0].replace(/^(\w+):/, "$1 ·") : c.tagline}</span>
          </div>
        </div>
      )}
      <header className={`cx-header cx-header-${v}`}>
        <div className="vb-wrap cx-header-in">
          {v === "center" ? (
            <>
              {links}
              {brand}
              {call}
            </>
          ) : (
            <>
              {brand}
              {links}
              {call}
            </>
          )}
        </div>
      </header>
    </>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero({ v, c, photos }: { v: Variants["hero"]; c: SiteContent; photos: string[] }) {
  const h1 = <h1 {...ed("headline")}>{c.headline}</h1>;
  const lede = <p className="cx-lede" {...ed("subheadline")}>{c.subheadline}</p>;
  const areas = c.areas.length > 0 && <p className="cx-areas"><Icon name="pin" size={14} /> {c.areas.slice(0, 4).join(" · ")}</p>;
  const lead = c.reviews[0];
  const quote = lead && (
    <figure className="cx-hero-quote">
      <Stars rating={lead.rating} size={12} />
      <blockquote>&ldquo;{short(lead.quote, 120)}&rdquo;</blockquote>
      <figcaption>{firstName(lead.author)} · Google</figcaption>
    </figure>
  );

  if (v === "cover") {
    return (
      <section className="cx-hero cx-hero-cover" {...heroMark}>
        {photos[0] ? <img className="cx-cover-bg" src={photos[0]} alt="" data-vb-media="media.hero" /> : <div className="cx-cover-bg cx-cover-art" data-vb-media="media.hero" />}
        <div className="cx-cover-shade" />
        <div className="vb-wrap cx-cover-in">
          <p className="cx-kicker" {...ed("tagline")}>{c.tagline}</p>
          {h1}
          {lede}
          <Ctas c={c} invert />
          {c.rating ? <p className="cx-cover-rating"><Stars rating={c.rating} size={14} /> {c.rating} · {c.reviewCount} Google reviews</p> : null}
        </div>
      </section>
    );
  }
  if (v === "center") {
    return (
      <section className="cx-hero cx-hero-center" {...heroMark}>
        <div className="vb-wrap">
          <div className="cx-center-copy">
            <RatingLine c={c} />
            {h1}
            {lede}
            <Ctas c={c} />
          </div>
          <div className="cx-wide">
            <HeroImg src={photos[0]} c={c} />
          </div>
        </div>
      </section>
    );
  }
  if (v === "stack") {
    return (
      <section className="cx-hero cx-hero-stack" {...heroMark}>
        <div className="vb-wrap">
          <p className="cx-kicker" {...ed("tagline")}>{c.tagline}</p>
          {h1}
          <div className="cx-stack-row">
            <div>
              {lede}
              <Ctas c={c} />
              {areas}
            </div>
            <HeroImg src={photos[0]} c={c} />
          </div>
        </div>
      </section>
    );
  }
  if (v === "card") {
    return (
      <section className="cx-hero cx-hero-card" {...heroMark}>
        <div className="vb-wrap">
          <div className="cx-card-frame">
            <HeroImg src={photos[0]} c={c} />
            <div className="cx-card-copy">
              <RatingLine c={c} />
              {h1}
              {lede}
              <Ctas c={c} />
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (v === "orbit") {
    const chips = [...c.services.map((x) => x.name), c.rating ? `★ ${c.rating} on Google` : null, ...c.areas].filter(Boolean).slice(0, 9) as string[];
    return (
      <section className="cx-hero cx-hero-orbit" {...heroMark}>
        <div className="vb-wrap cx-orbit-in">
          <div className="cx-split-copy">
            <RatingLine c={c} />
            {h1}
            {lede}
            <Ctas c={c} />
            {areas}
          </div>
          <div className="cx-orbit-stage" data-tilt>
            <div className="cx-orbit-tilt">
              <div className="cx-planet" data-vb-media="media.hero">
                {photos[0] ? <img src={photos[0]} alt={c.name} /> : <span>{initials(c.name)}</span>}
              </div>
              <div className="cx-orbit-ring" style={cssVars({ "--n": chips.length })} aria-hidden>
                {chips.map((x, i) => (
                  <span key={i} style={cssVars({ "--i": i })}>{x}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (v === "tilt") {
    return (
      <section className="cx-hero cx-hero-tilt" {...heroMark}>
        <div className="vb-wrap cx-split-in">
          <div className="cx-split-copy">
            <RatingLine c={c} />
            {h1}
            {lede}
            <Ctas c={c} />
            {areas}
          </div>
          <div className="cx-tilt-stage" data-tilt>
            <div className="cx-tilt-stack">
              <div className="cx-layer cx-layer-3" aria-hidden>{photos[2] ? <img src={photos[2]} alt="" /> : null}</div>
              <div className="cx-layer cx-layer-2" aria-hidden>{photos[1] ? <img src={photos[1]} alt="" /> : null}</div>
              <div className="cx-layer cx-layer-1"><HeroImg src={photos[0]} c={c} /></div>
              {c.rating ? (
                <div className="cx-layer-badge">
                  <b>{c.rating}</b>
                  <Stars rating={c.rating} size={12} />
                  <span>{c.reviewCount} Google reviews</span>
                </div>
              ) : null}
              {quote}
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (v === "mesh") {
    return (
      <section className="cx-hero cx-hero-mesh" {...heroMark}>
        <div className="cx-shapes" aria-hidden>
          <i className="cx-sphere" />
          <i className="cx-torus" />
          <i className="cx-cube" />
          <i className="cx-sphere cx-sphere-2" />
        </div>
        <div className="vb-wrap">
          <div className="cx-center-copy">
            <RatingLine c={c} />
            {h1}
            {lede}
            <Ctas c={c} />
          </div>
          <div className="cx-mesh-photo">
            <div className="cx-mesh-frame">
              <HeroImg src={photos[0]} c={c} />
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (v === "poster") {
    return (
      <section className="cx-hero cx-hero-poster" {...heroMark}>
        <div className="vb-wrap cx-poster-in">
          <div>
            <p className="cx-kicker" {...ed("tagline")}>{c.tagline}</p>
            {h1}
            {lede}
            <Ctas c={c} invert />
            {c.rating ? <p className="cx-poster-rating"><Stars rating={c.rating} size={15} /> <b>{c.rating}</b> from {c.reviewCount} Google reviews</p> : null}
          </div>
          <div className="cx-poster-media">
            <HeroImg src={photos[0]} c={c} />
            {quote}
          </div>
        </div>
      </section>
    );
  }
  // split
  return (
    <section className="cx-hero cx-hero-split" {...heroMark}>
      <div className="vb-wrap cx-split-in">
        <div className="cx-split-copy">
          <RatingLine c={c} />
          {h1}
          {lede}
          <Ctas c={c} />
          {areas}
        </div>
        <div className="cx-split-media">
          <HeroImg src={photos[0]} c={c} />
          {quote}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ sections */

function Intro({ v, c }: { v: Variants["intro"]; c: SiteContent }) {
  if (v === "marquee") {
    const items = [...c.services.map((s) => s.name), ...c.areas, c.rating ? `${c.rating}★ on Google` : null].filter(Boolean) as string[];
    if (items.length < 2) return null;
    const row = items.map((x, i) => (
      <span key={i}>
        {x} <i aria-hidden>✦</i>
      </span>
    ));
    return (
      <section className="cx-marquee" aria-label="Highlights">
        <div className="cx-marquee-track">
          {row}
          {row}
          {row}
        </div>
      </section>
    );
  }
  if (v === "quote") {
    const r = c.reviews[0];
    if (!r) return null;
    return (
      <section className="cx-sec cx-pull rv">
        <div className="vb-wrap">
          <Icon name="quote" size={34} />
          <blockquote>{short(r.quote, 260)}</blockquote>
          <p>
            <Stars rating={r.rating} size={13} /> {firstName(r.author)}, Google review
          </p>
        </div>
      </section>
    );
  }
  return (
    <section className="cx-stats vb-wrap rv">
      {c.rating ? <div><b>{c.rating}<small>/5</small></b><span>Google rating</span></div> : null}
      {c.reviewCount ? <div><b>{c.reviewCount}</b><span>Google reviews</span></div> : null}
      <div><b>{c.services.length}</b><span>Services</span></div>
      <div><b>{c.areas[0] ?? c.city}</b><span>{c.areas.length > 1 ? `+${c.areas.length - 1} more areas` : "Where we are"}</span></div>
    </section>
  );
}

function Services({ v, c, n, photos, t }: { v: Variants["services"]; c: SiteContent; n: number; photos: string[]; t: (id: SectionId, d: string) => string }) {
  const head = <Head n={n} eyebrow="Services" title={t("services", "What we do")} path="titles.services" center={v === "cards" || v === "tiles" || v === "ring" || v === "flip"} />;
  const name = (i: number) => ed(`services.${i}.name`);
  const desc = (i: number) => ed(`services.${i}.description`);
  let body: React.ReactNode;
  if (v === "list") {
    body = (
      <ol className="cx-svc-list">
        {c.services.map((s, i) => (
          <li key={i}>
            <span className="cx-idx">{pad(i + 1)}</span>
            <h3 {...name(i)}>{s.name}</h3>
            <p {...desc(i)}>{s.description}</p>
            <Icon name="arrow" />
          </li>
        ))}
      </ol>
    );
  } else if (v === "menu") {
    body = (
      <div className="cx-svc-menu">
        {c.services.map((s, i) => (
          <div key={i}>
            <h3><span {...name(i)}>{s.name}</span><i aria-hidden /><b aria-hidden>✦</b></h3>
            <p {...desc(i)}>{s.description}</p>
          </div>
        ))}
      </div>
    );
  } else if (v === "tiles") {
    body = (
      <div className="cx-svc-tiles">
        {c.services.map((s, i) => (
          <article key={i} className={i % 3 === 0 ? "is-accent" : i % 3 === 1 ? "is-deep" : ""}>
            <span className="cx-idx">{pad(i + 1)}</span>
            <h3 {...name(i)}>{s.name}</h3>
            <p {...desc(i)}>{s.description}</p>
          </article>
        ))}
      </div>
    );
  } else if (v === "flip") {
    body = (
      <div className="cx-svc-flip">
        {c.services.map((x, i) => (
          <article key={i} className="cx-flip" tabIndex={0}>
            <div className="cx-flip-in">
              <div className="cx-flip-front">
                <span className="cx-idx">{pad(i + 1)}</span>
                <h3 {...name(i)}>{x.name}</h3>
                <span className="cx-flip-hint" aria-hidden>More <Icon name="arrow" size={15} /></span>
              </div>
              <div className="cx-flip-back">
                <h3 aria-hidden>{x.name}</h3>
                <p {...desc(i)}>{x.description}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    );
  } else if (v === "ring") {
    const items = fill(c.services, 6, 12);
    body = (
      <div className="cx-ring-stage">
        <div className="cx-ring" style={cssVars({ "--n": items.length })}>
          {items.map(({ item, i, dup }, k) => (
            <article key={k} className="cx-card" style={cssVars({ "--i": k })} aria-hidden={dup || undefined}>
              <span className="cx-idx">{pad(i + 1)}</span>
              <h3 {...(dup ? {} : name(i))}>{item.name}</h3>
              <p {...(dup ? {} : desc(i))}>{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    );
  } else if (v === "columns") {
    const pics = photos.slice(1);
    body = (
      <div className="cx-svc-cols">
        {c.services.map((s, i) => (
          <article key={i}>
            {pics[i] ? <img src={pics[i]} alt="" loading="lazy" /> : <span className="cx-idx">{pad(i + 1)}</span>}
            <h3 {...name(i)}>{s.name}</h3>
            <p {...desc(i)}>{s.description}</p>
          </article>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="cx-svc-cards">
        {c.services.map((s, i) => (
          <article key={i} className="cx-card">
            <span className="cx-ico"><Icon name="check" /></span>
            <h3 {...name(i)}>{s.name}</h3>
            <p {...desc(i)}>{s.description}</p>
          </article>
        ))}
      </div>
    );
  }
  return (
    <section className={`cx-sec cx-services cx-services-${v} rv`} id="services">
      <div className="vb-wrap">
        {head}
        {body}
      </div>
    </section>
  );
}

function Highlights({ v, c, n, t }: { v: Variants["highlights"]; c: SiteContent; n: number; t: (id: SectionId, d: string) => string }) {
  if (!c.highlights.length) return null;
  return (
    <section className={`cx-sec cx-highs cx-highs-${v} rv`} id="why">
      <div className="vb-wrap">
        <Head n={n} eyebrow="Why us" title={t("highlights", "Why people choose us")} path="titles.highlights" center={v !== "numbers"} />
        <div className="cx-highs-grid">
          {c.highlights.map((h, i) => (
            <article key={i}>
              {v === "numbers" ? <span className="cx-big">{pad(i + 1)}</span> : v === "icons" ? <span className="cx-ico"><Icon name="spark" /></span> : null}
              <h3 {...ed(`highlights.${i}.title`)}>{h.title}</h3>
              <p {...ed(`highlights.${i}.body`)}>{h.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function About({ v, c, n, photos, t, withHighs }: { v: Variants["about"]; c: SiteContent; n: number; photos: string[]; t: (id: SectionId, d: string) => string; withHighs: boolean }) {
  const paras = c.about.map((p, i) => <p key={i} {...ed(`about.${i}`)}>{p}</p>);
  const highs = withHighs && c.highlights.length > 0 && (
    <ul className="cx-about-highs">
      {c.highlights.map((h, i) => (
        <li key={i}>
          <Icon name="check" />
          <div><b {...ed(`highlights.${i}.title`)}>{h.title}</b><span {...ed(`highlights.${i}.body`)}>{h.body}</span></div>
        </li>
      ))}
    </ul>
  );
  if (v === "statement") {
    // The opening sentence becomes the statement, so it is not repeated below.
    const custom = c.layout?.titles?.about;
    const first = c.about[0] ?? "";
    const lead = first.match(/^.{20,180}?[.!?](\s|$)/)?.[0].trim() ?? (first.length <= 180 ? first : c.tagline);
    const restFirst = custom ? first : first.slice(lead.length).trim();
    const body = c.about.map((p, i) => (i === 0 ? restFirst : p)).map((p, i) => (p ? <p key={i} {...(i > 0 || custom ? ed(`about.${i}`) : {})}>{p}</p> : null));
    return (
      <section className="cx-sec cx-about cx-about-statement rv" id="about">
        <div className="vb-wrap">
          <Eyebrow n={n}>About</Eyebrow>
          <h2 className="cx-statement" {...ed("titles.about")}>{t("about", lead || c.tagline)}</h2>
          <div className="cx-about-cols">{body}</div>
          {highs}
        </div>
      </section>
    );
  }
  const pic = photos[1] ?? photos[0];
  if (v === "photo" && pic) {
    return (
      <section className="cx-sec cx-about cx-about-photo rv" id="about">
        <div className="vb-wrap cx-about-in">
          <img src={pic} alt={`Inside ${c.name}`} loading="lazy" />
          <div>
            <Head n={n} eyebrow="About" title={t("about", c.tagline)} path="titles.about" />
            <div className="cx-prose">{paras}</div>
            {highs}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="cx-sec cx-about cx-about-split rv" id="about">
      <div className="vb-wrap cx-about-in">
        <div>
          <Head n={n} eyebrow="About" title={t("about", c.tagline)} path="titles.about" />
          <div className="cx-prose">{paras}</div>
        </div>
        {highs || (c.rating ? <div className="cx-about-badge"><b>{c.rating}</b><Stars rating={c.rating} size={16} /><span>{c.reviewCount} Google reviews</span></div> : null)}
      </div>
    </section>
  );
}

function Gallery({ v, c, photos }: { v: Variants["gallery"]; c: SiteContent; photos: string[] }) {
  if (v === "ring" && photos.length > 4) {
    const items = fill(photos.slice(1, 13), 8, 12);
    return (
      <section className="cx-sec cx-gallery cx-gallery-ring rv" aria-label="Photos" data-vb-media="media.gallery">
        <div className="cx-ring-stage cx-ring-photos">
          <div className="cx-ring" style={cssVars({ "--n": items.length })}>
            {items.map(({ item, i, dup }, k) => (
              <img key={k} src={item} alt={dup ? "" : `${c.name} photo ${i + 2}`} loading="lazy" decoding="async" style={cssVars({ "--i": k })} />
            ))}
          </div>
        </div>
      </section>
    );
  }
  if (v === "ring") v = "mosaic";
  const list = photos.slice(1, v === "strip" ? 9 : 6);
  if (list.length < 2) return null;
  return (
    <section className={`cx-sec cx-gallery cx-gallery-${v} rv`} aria-label="Photos" data-vb-media="media.gallery">
      <div className={v === "strip" ? "cx-strip" : "vb-wrap cx-gal-grid"}>
        {list.map((p, i) => (
          <img key={i} src={p} alt={`${c.name} photo ${i + 2}`} loading="lazy" decoding="async" />
        ))}
      </div>
    </section>
  );
}

function Reviews({ v, c, n, t }: { v: Variants["reviews"]; c: SiteContent; n: number; t: (id: SectionId, d: string) => string }) {
  if (!c.reviews.length) return null;
  const card = (r: SiteContent["reviews"][number], i: number, len = 320) => (
    <figure key={i} className="cx-review">
      <Stars rating={r.rating} size={14} />
      <blockquote>&ldquo;{short(r.quote, len)}&rdquo;</blockquote>
      <figcaption>
        <span className="cx-av">{initials(r.author ?? "G")}</span>
        <span>{firstName(r.author)}<small>Google review</small></span>
      </figcaption>
    </figure>
  );
  const summary = c.rating ? (
    <p className="cx-rev-sum"><Stars rating={c.rating} size={15} /> <b>{c.rating}</b> average from {c.reviewCount} Google reviews</p>
  ) : null;
  const head = <Head n={n} eyebrow="Reviews" title={t("reviews", "What customers say")} path="titles.reviews" center={v !== "spotlight"}>{summary}</Head>;
  let body: React.ReactNode;
  if (v === "spotlight") {
    const [first, ...rest] = c.reviews;
    body = (
      <div className="cx-spot">
        <figure className="cx-spot-main">
          <Icon name="quote" size={40} />
          <blockquote>{short(first.quote, 420)}</blockquote>
          <figcaption><Stars rating={first.rating} size={14} /> {firstName(first.author)}, Google review</figcaption>
        </figure>
        <div className="cx-spot-side">{rest.slice(0, 3).map((r, i) => card(r, i, 180))}</div>
      </div>
    );
  } else if (v === "marquee") {
    const row = c.reviews.map((r, i) => card(r, i, 200));
    body = (
      <div className="cx-rev-marquee">
        <div className="cx-rev-track">{row}{row}</div>
      </div>
    );
  } else if (v === "float") {
    const n = Math.min(3, c.reviews.length);
    const cols = Array.from({ length: n }, (_, ci) => c.reviews.filter((_, i) => i % n === ci));
    body = (
      <div className="cx-wall3d">
        <div className="cx-wall-plane" style={cssVars({ "--cols": n })}>
          {cols.map((col, ci) => {
            const loop = fill(col, 4, 8);
            return (
              <div key={ci} className="cx-wall-col">
                <div className="cx-wall-track" style={cssVars({ "--d": `${38 + ci * 9}s` })}>
                  {loop.map(({ item }, k) => card(item, k, 220))}
                  {loop.map(({ item }, k) => <div key={`d${k}`} aria-hidden>{card(item, k, 220)}</div>)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  } else if (v === "wall") {
    body = <div className="cx-rev-wall">{c.reviews.map((r, i) => card(r, i))}</div>;
  } else {
    body = <div className="cx-rev-grid">{c.reviews.slice(0, 6).map((r, i) => card(r, i, 260))}</div>;
  }
  return (
    <section className={`cx-sec cx-reviews cx-reviews-${v} rv`} id="reviews">
      <div className={v === "marquee" ? "" : "vb-wrap"}>
        {v === "marquee" ? <div className="vb-wrap">{head}</div> : head}
        {body}
      </div>
    </section>
  );
}

function FaqSec({ v, c, n, t }: { v: Variants["faq"]; c: SiteContent; n: number; t: (id: SectionId, d: string) => string }) {
  if (!c.faqs.length) return null;
  return (
    <section className={`cx-sec cx-faq cx-faq-${v} rv`} id="faq">
      <div className="vb-wrap cx-faq-in">
        <div>
          <Head n={n} eyebrow="FAQ" title={t("faq", "Questions, answered")} path="titles.faq" center={v === "accordion"} />
          {v === "twocol" && (
            <>
              <p className="cx-muted">Still wondering about something? Just ask us.</p>
              <CallButton c={c} className="cx-btn" />
            </>
          )}
        </div>
        <Faq items={c.faqs} path="faqs" className="vb-faq cx-faq-list" />
      </div>
    </section>
  );
}

function Contact({ v, c, t }: { v: Variants["contact"]; c: SiteContent; t: (id: SectionId, d: string) => string }) {
  const info = (
    <div className="cx-contact-info">
      <h2 {...ed("titles.contact")}>{t("contact", `Visit ${c.name}`)}</h2>
      {c.address && <p><Icon name="pin" /> <a href={mapsUrl(c)} target="_blank" rel="noopener">{c.address}</a></p>}
      {c.phone && <p><Icon name="phone" /> {c.phone}</p>}
      {c.hours?.length ? <HoursTable hours={c.hours} /> : null}
      <Ctas c={c} invert={v === "band"} />
    </div>
  );
  return (
    <section className={`cx-sec cx-contact cx-contact-${v} rv`} id="contact">
      <div className="vb-wrap cx-contact-in">
        {info}
        <MapFrame c={c} className="vb-map cx-map" />
      </div>
    </section>
  );
}

function Cta({ v, c, t }: { v: Variants["cta"]; c: SiteContent; t: (id: SectionId, d: string) => string }) {
  return (
    <section className={`cx-cta cx-cta-${v} rv`}>
      <div className="vb-wrap cx-cta-in">
        <div>
          <h2 {...ed("titles.cta")}>{t("cta", c.headline)}</h2>
          {c.phone && <p>Call {c.phone}{c.address ? ` or visit us at ${c.address}` : ""}.</p>}
        </div>
        <Ctas c={c} invert={v !== "split"} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ page */

export function makeCompose(template: PresetId) {
  return function Compose({ site, base, photos, page, badge }: SiteProps) {
    const c = site.content;
    const v = variantsOf(template, c);
    const t = (id: SectionId, d: string) => titleOf(c, id, d);
    const order = RECIPES[template].order;
    const withHighs = !order.includes("highlights") || isHidden(c, "highlights");
    const motion = Boolean((RECIPES[template] as { motion?: boolean }).motion);
    return (
      <>
        {motion && <script dangerouslySetInnerHTML={{ __html: TILT }} />}
        <Header v={v.header} c={c} base={base} />
        {page ? (
          <main className="vb-wrap cx-page"><TopicArticle site={site} base={base} page={page} /></main>
        ) : (
          <main>
            <Hero v={v.hero} c={c} photos={photos} />
            <Sections
              site={site}
              template={template}
              blocks={{
                intro: () => (v.intro === "quote" ? c.reviews.length > 0 : v.intro === "marquee" ? c.services.length + c.areas.length > 1 : true) && <Intro v={v.intro} c={c} />,
                services: (n) => c.services.length > 0 && <Services v={v.services} c={c} n={n} photos={photos} t={t} />,
                highlights: (n) => c.highlights.length > 0 && <Highlights v={v.highlights} c={c} n={n} t={t} />,
                about: (n) => <About v={v.about} c={c} n={n} photos={photos} t={t} withHighs={withHighs} />,
                gallery: () => photos.length > 2 && <Gallery v={v.gallery} c={c} photos={photos} />,
                reviews: (n) => c.reviews.length > 0 && <Reviews v={v.reviews} c={c} n={n} t={t} />,
                faq: (n) => c.faqs.length > 0 && <FaqSec v={v.faq} c={c} n={n} t={t} />,
                contact: () => <Contact v={v.contact} c={c} t={t} />,
                cta: () => <Cta v={v.cta} c={c} t={t} />,
              }}
            />
          </main>
        )}
        <footer className="cx-foot">
          <div className="vb-wrap">
            <div className="cx-foot-top">
              <a className="cx-brand" href={home(base)}>
                <BrandMark c={c}>
                  <span className="cx-mark">{initials(c.name)}</span>
                  <span className="cx-name">{c.name}</span>
                </BrandMark>
              </a>
              <span>{[c.address, c.phone].filter(Boolean).join(" · ")}</span>
            </div>
            <PageLinks site={site} base={base} />
            <Credits site={site} badge={badge} />
          </div>
        </footer>
        <MobileBar c={c} />
      </>
    );
  };
}
