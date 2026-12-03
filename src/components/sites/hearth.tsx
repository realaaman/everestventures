/* eslint-disable @next/next/no-img-element */
import { mapsUrl } from "@/lib/sites/view";
import { isHidden, titleOf } from "@/lib/sites/sections";
import { BrandMark, CallButton, Sections, ed, heroMark, Credits, Faq, HoursTable, Icon, MapFrame, MobileBar, PageLinks, Photo, Stars, TopicArticle, firstName, home, initials, type SiteProps } from "./parts";

export function Hearth({ site, base, photos, page, badge }: SiteProps) {
  const c = site.content;
  const t = (id: Parameters<typeof titleOf>[1], d: string) => titleOf(c, id, d);
  return (
    <>
      <header className="ht-head">
        <div className="vb-wrap">
          <a className="ht-brand" href={home(base)}><BrandMark c={c}><span className="ht-blob">{initials(c.name)}</span>{c.name}</BrandMark></a>
          <nav className="ht-nav">
            {!isHidden(c, "about") && <a href={home(base, "#about")}>About</a>}
            {!isHidden(c, "services") && <a href={home(base, "#services")}>Services</a>}
            {!isHidden(c, "reviews") && <a href={home(base, "#reviews")}>Reviews</a>}
            {!isHidden(c, "contact") && <a href={home(base, "#visit")}>Visit</a>}
          </nav>
          <CallButton c={c} className="ht-btn" label={c.cta} />
        </div>
      </header>

      {page ? (
        <main className="vb-wrap ht-page"><TopicArticle site={site} base={base} page={page} /></main>
      ) : (
        <main>
          <section className="ht-hero vb-wrap" {...heroMark}>
            <p className="ht-kicker" {...ed("tagline")}>{c.tagline}</p>
            <h1 {...ed("headline")}>{c.headline}</h1>
            <p className="ht-lede" {...ed("subheadline")}>{c.subheadline}</p>
            <div className="ht-ctas">
              <CallButton c={c} className="ht-btn ht-btn-lg" label={c.cta} />
              <a className="ht-btn ht-btn-soft ht-btn-lg" href={mapsUrl(c)} target="_blank" rel="noopener"><Icon name="pin" /> Find us</a>
            </div>
            <div className="ht-stage">
              <svg className="ht-shape ht-shape-a" viewBox="0 0 200 200" aria-hidden><path d="M44.7,-63.4C57.2,-53.1,66.1,-39.3,71.6,-24.1C77,-8.9,79,7.7,73.9,21.7C68.8,35.8,56.6,47.3,42.9,56.9C29.2,66.5,14.6,74.1,-1.2,75.8C-17,77.4,-34,73.1,-47.6,63.3C-61.2,53.6,-71.4,38.3,-75.5,21.8C-79.6,5.2,-77.6,-12.7,-70.3,-27.6C-63,-42.6,-50.4,-54.6,-36.3,-64.3C-22.2,-74,-11.1,-81.4,2.6,-85C16.3,-88.6,32.3,-73.6,44.7,-63.4Z" transform="translate(100 100)" /></svg>
              <svg className="ht-shape ht-shape-b" viewBox="0 0 200 200" aria-hidden><circle cx="100" cy="100" r="80" /></svg>
              {photos[0] ? <img data-vb-media="media.hero" className="ht-photo" src={photos[0]} alt={c.name} /> : <div className="ht-photo ht-photo-art" data-vb-media="media.hero"><span>{initials(c.name)}</span></div>}
              {c.rating ? <div className="ht-badge"><Stars rating={c.rating} size={14} /><b>{c.rating} on Google</b><span>{c.reviewCount} reviews</span></div> : null}
            </div>
          </section>

          <Sections
            site={site}
            template="hearth"
            blocks={{
              highlights: () =>
                c.highlights.length > 0 && (
                  <section className="ht-section vb-wrap rv">
                    {c.layout?.titles?.highlights && <h2 className="ht-h2">{c.layout.titles.highlights}</h2>}
                    <div className="ht-highs">
                      {c.highlights.map((h, i) => <article key={i}><span className="ht-ico"><Icon name="spark" /></span><h3 {...ed(`highlights.${i}.title`)}>{h.title}</h3><p {...ed(`highlights.${i}.body`)}>{h.body}</p></article>)}
                    </div>
                  </section>
                ),
              about: () => (
                <section className="ht-section vb-wrap rv" id="about">
                  <div className="ht-about">
                    <h2 {...ed("titles.about")}>{t("about", "Hello, neighbor.")}</h2>
                    <div>{c.about.map((p, i) => <p key={i} {...ed(`about.${i}`)}>{p}</p>)}</div>
                  </div>
                </section>
              ),
              services: () => (
                <section className="ht-section vb-wrap rv" id="services">
                  <h2 className="ht-h2" {...ed("titles.services")}>{t("services", "What we do")}</h2>
                  <div className="ht-services">
                    {c.services.map((s, i) => <article key={i}><h3 {...ed(`services.${i}.name`)}>{s.name}</h3><p {...ed(`services.${i}.description`)}>{s.description}</p></article>)}
                  </div>
                </section>
              ),
              gallery: () =>
                photos.length > 2 && (
                  <section className="ht-gallery vb-wrap rv" aria-label="Photos" data-vb-media="media.gallery">
                    {photos.slice(1, 5).map((p, i) => <Photo key={i} src={p} alt={`${c.name} photo ${i + 2}`} />)}
                  </section>
                ),
              reviews: () =>
                c.reviews.length > 0 && (
                  <section className="ht-section vb-wrap rv" id="reviews">
                    <h2 className="ht-h2" {...ed("titles.reviews")}>{t("reviews", "Kind words from Google")}</h2>
                    <div className="ht-reviews">
                      {c.reviews.map((r, i) => (
                        <figure key={i}>
                          <Stars rating={r.rating} size={14} />
                          <blockquote>{r.quote}</blockquote>
                          <figcaption>{firstName(r.author)}</figcaption>
                        </figure>
                      ))}
                    </div>
                  </section>
                ),
              faq: () => (
                <section className="ht-section vb-wrap rv" id="faq">
                  <h2 className="ht-h2" {...ed("titles.faq")}>{t("faq", "Questions we hear a lot")}</h2>
                  <Faq items={c.faqs} path="faqs" className="vb-faq ht-faq" />
                </section>
              ),
              contact: () => (
                <section className="ht-section vb-wrap rv" id="visit">
                  <div className="ht-visit">
                    <div>
                      <h2 {...ed("titles.contact")}>{t("contact", "Come say hi")}</h2>
                      {c.address && <p><Icon name="pin" /> {c.address}</p>}
                      {c.phone && <p><Icon name="phone" /> {c.phone}</p>}
                      <HoursTable hours={c.hours} />
                    </div>
                    <MapFrame c={c} className="vb-map ht-map" />
                  </div>
                </section>
              ),
            }}
          />
        </main>
      )}

      <footer className="ht-foot">
        <div className="vb-wrap">
          <a className="ht-brand" href={home(base)}><BrandMark c={c}><span className="ht-blob">{initials(c.name)}</span>{c.name}</BrandMark></a>
          <PageLinks site={site} base={base} />
          <Credits site={site} badge={badge} />
        </div>
      </footer>
      <MobileBar c={c} />
    </>
  );
}
