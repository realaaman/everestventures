/* eslint-disable @next/next/no-img-element */
import { mapsUrl } from "@/lib/sites/view";
import { isHidden, titleOf } from "@/lib/sites/sections";
import { BrandMark, CallButton, Sections, ed, heroMark, Credits, Faq, HoursTable, Icon, MapFrame, MobileBar, PageLinks, Photo, Stars, TopicArticle, firstName, home, initials, type SiteProps } from "./parts";

const ROMAN = ["I", "II", "III", "IV", "V", "VI"];
const num = (n: number) => String(n).padStart(2, "0");

export function Atelier({ site, base, photos, page, badge }: SiteProps) {
  const c = site.content;
  const [feature, ...rest] = c.reviews;
  const t = (id: Parameters<typeof titleOf>[1], d: string) => titleOf(c, id, d);
  return (
    <>
      {c.rating ? (
        <div className="at-top">
          <div className="vb-wrap">
            <span><Stars rating={c.rating} size={12} /> {c.rating} · {c.reviewCount} Google reviews</span>
            <span className="at-top-r">{c.address ?? c.city}</span>
          </div>
        </div>
      ) : null}
      <header className="at-head">
        <div className="vb-wrap">
          <a className="at-brand" href={home(base)}><BrandMark c={c}>{c.name}</BrandMark></a>
          <nav className="at-nav">
            {!isHidden(c, "services") && <a href={home(base, "#services")}>Services</a>}
            {!isHidden(c, "reviews") && <a href={home(base, "#reviews")}>Reviews</a>}
            {!isHidden(c, "faq") && <a href={home(base, "#faq")}>Questions</a>}
            {!isHidden(c, "contact") && <a href={home(base, "#visit")}>Visit</a>}
          </nav>
          <CallButton c={c} className="at-btn at-btn-line" label={c.cta} />
        </div>
      </header>

      {page ? (
        <main className="vb-wrap at-page"><TopicArticle site={site} base={base} page={page} /></main>
      ) : (
        <main>
          <section className="at-hero vb-wrap" {...heroMark}>
            <div className="at-hero-copy">
              <p className="at-kicker" {...ed("tagline")}>{c.tagline}</p>
              <h1 {...ed("headline")}>{c.headline}</h1>
              <p className="at-lede" {...ed("subheadline")}>{c.subheadline}</p>
              <div className="at-ctas">
                <CallButton c={c} className="at-btn" label={c.cta} />
                <a className="at-link" href={mapsUrl(c)} target="_blank" rel="noopener">Find us <Icon name="arrow" size={16} /></a>
              </div>
            </div>
            <div className="at-arch">
              {photos[0] ? <img data-vb-media="media.hero" src={photos[0]} alt={`${c.name}`} /> : <div className="at-arch-art" data-vb-media="media.hero"><span>{initials(c.name)}</span></div>}
              {c.rating ? <div className="at-seal"><b>{c.rating}</b><span>Google<br />rating</span></div> : null}
            </div>
          </section>

          <Sections
            site={site}
            template="atelier"
            blocks={{
              intro: () =>
                feature && (
                  <section className="at-feature rv">
                    <div className="vb-wrap">
                      <blockquote>&ldquo;{feature.quote}&rdquo;</blockquote>
                      <p>{firstName(feature.author)} · Google review</p>
                    </div>
                  </section>
                ),
              about: (n) => (
                <section className="at-section vb-wrap rv" id="about">
                  <p className="at-label">{num(n)} — {t("about", "About")}</p>
                  <div className="at-about">
                    <h2>{c.tagline}</h2>
                    <div>{c.about.map((p, i) => <p key={i} {...ed(`about.${i}`)}>{p}</p>)}</div>
                  </div>
                </section>
              ),
              highlights: (n) =>
                c.highlights.length > 0 && (
                  <section className="at-section vb-wrap rv">
                    <p className="at-label">{num(n)} — {t("highlights", "Why people choose us")}</p>
                    <div className="at-highs">
                      {c.highlights.map((h, i) => (
                        <div key={i}><span className="at-num">{ROMAN[i]}</span><h3 {...ed(`highlights.${i}.title`)}>{h.title}</h3><p {...ed(`highlights.${i}.body`)}>{h.body}</p></div>
                      ))}
                    </div>
                  </section>
                ),
              services: (n) => (
                <section className="at-section vb-wrap rv" id="services">
                  <p className="at-label">{num(n)} — {t("services", "Services")}</p>
                  <ul className="at-services">
                    {c.services.map((s, i) => (
                      <li key={i}><h3 {...ed(`services.${i}.name`)}>{s.name}</h3><p {...ed(`services.${i}.description`)}>{s.description}</p><Icon name="arrow" /></li>
                    ))}
                  </ul>
                </section>
              ),
              gallery: () =>
                photos.length > 2 && (
                  <section className="at-gallery vb-wrap rv" aria-label="Photos" data-vb-media="media.gallery">
                    {photos.slice(1, 4).map((p, i) => <Photo key={i} src={p} alt={`${c.name} photo ${i + 2}`} />)}
                  </section>
                ),
              reviews: (n) =>
                rest.length > 0 && (
                  <section className="at-section vb-wrap rv" id="reviews">
                    <p className="at-label">{num(n)} — {t("reviews", "In their words")}</p>
                    <div className="at-reviews">
                      {rest.map((r, i) => (
                        <figure key={i}>
                          <Stars rating={r.rating} size={13} />
                          <blockquote>&ldquo;{r.quote}&rdquo;</blockquote>
                          <figcaption>{firstName(r.author)}</figcaption>
                        </figure>
                      ))}
                    </div>
                  </section>
                ),
              faq: (n) => (
                <section className="at-section vb-wrap rv" id="faq">
                  <p className="at-label">{num(n)} — Questions</p>
                  <div className="at-faqwrap">
                    <h2 {...ed("titles.faq")}>{t("faq", "Good to know before you come in.")}</h2>
                    <Faq items={c.faqs} path="faqs" className="vb-faq at-faq" />
                  </div>
                </section>
              ),
              contact: (n) => (
                <section className="at-visit rv" id="visit">
                  <div className="vb-wrap at-visit-in">
                    <div>
                      <p className="at-label">{num(n)} — {t("contact", "Visit")}</p>
                      <h2>{c.name}</h2>
                      {c.address && <p className="at-addr"><Icon name="pin" /> {c.address}</p>}
                      {c.phone && <p className="at-addr"><Icon name="phone" /> {c.phone}</p>}
                      <HoursTable hours={c.hours} />
                      <CallButton c={c} className="at-btn at-btn-light" label={c.cta} />
                    </div>
                    <MapFrame c={c} className="vb-map at-map" />
                  </div>
                </section>
              ),
            }}
          />
        </main>
      )}

      <footer className="at-foot">
        <div className="vb-wrap">
          <div className="at-foot-top">
            <span className="at-brand">{c.name}</span>
            <PageLinks site={site} base={base} />
          </div>
          <Credits site={site} badge={badge} />
        </div>
      </footer>
      <MobileBar c={c} />
    </>
  );
}
