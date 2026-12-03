/* eslint-disable @next/next/no-img-element */
import { mapsUrl, telHref } from "@/lib/sites/view";
import { isHidden, titleOf } from "@/lib/sites/sections";
import { BrandMark, CallButton, Sections, ed, heroMark, Credits, Faq, HoursTable, Icon, MapFrame, MobileBar, PageLinks, Stars, TopicArticle, firstName, home, initials, type SiteProps } from "./parts";

export function Forge({ site, base, photos, page, badge }: SiteProps) {
  const c = site.content;
  const t = (id: Parameters<typeof titleOf>[1], d: string) => titleOf(c, id, d);
  const ticker = [...c.services.map((s) => s.name), ...c.areas];
  return (
    <>
      {c.phone && (
        <a className="fg-urgent" href={telHref(c.phone)}>
          <span className="fg-dot" /> Call {c.name}: <b>{c.phone}</b> <Icon name="arrow" size={16} />
        </a>
      )}
      <header className="fg-head">
        <div className="vb-wrap">
          <a className="fg-brand" href={home(base)}><BrandMark c={c}>{c.name}</BrandMark></a>
          <nav className="fg-nav">
            {!isHidden(c, "services") && <a href={home(base, "#services")}>Services</a>}
            {!isHidden(c, "reviews") && <a href={home(base, "#reviews")}>Reviews</a>}
            {!isHidden(c, "faq") && <a href={home(base, "#faq")}>FAQ</a>}
            {!isHidden(c, "contact") && <a href={home(base, "#area")}>Area</a>}
          </nav>
          <CallButton c={c} className="fg-btn" label={c.phone ? "Call now" : undefined} />
        </div>
      </header>

      {page ? (
        <main className="vb-wrap fg-page"><TopicArticle site={site} base={base} page={page} /></main>
      ) : (
        <main>
          <section className="fg-hero" {...heroMark}>
            <div className="vb-wrap fg-hero-in">
              <div className="fg-hero-copy">
                <p className="fg-tag" {...ed("tagline")}>{c.tagline}</p>
                <h1 {...ed("headline")}>{c.headline}</h1>
                <p className="fg-lede" {...ed("subheadline")}>{c.subheadline}</p>
                <div className="fg-ctas">
                  <CallButton c={c} className="fg-btn fg-btn-xl" label={c.phone ? `Call ${c.phone}` : undefined} />
                  <a className="fg-btn fg-btn-xl fg-btn-ghost" href={mapsUrl(c)} target="_blank" rel="noopener">Directions</a>
                </div>
              </div>
              <div className="fg-visual">
                {photos[0] ? <img data-vb-media="media.hero" src={photos[0]} alt={c.name} /> : <div className="fg-art" data-vb-media="media.hero"><span>{initials(c.name)}</span></div>}
                {c.rating ? (
                  <div className="fg-sticker"><b>{c.rating}★</b><span>{c.reviewCount} Google reviews</span></div>
                ) : null}
              </div>
            </div>
          </section>

          <Sections
            site={site}
            template="forge"
            blocks={{
              intro: () =>
                ticker.length > 1 && (
                  <div className="fg-ticker" aria-hidden>
                    <div>{[...ticker, ...ticker, ...ticker].map((x, i) => <span key={i}>{x} <Icon name="spark" size={14} /></span>)}</div>
                  </div>
                ),
              services: () => (
                <section className="fg-section vb-wrap rv" id="services">
                  <h2 className="fg-h2" {...ed("titles.services")}>{t("services", "Services")}</h2>
                  <div className="fg-services">
                    {c.services.map((s, i) => (
                      <article key={i}><span>{String(i + 1).padStart(2, "0")}</span><h3 {...ed(`services.${i}.name`)}>{s.name}</h3><p {...ed(`services.${i}.description`)}>{s.description}</p></article>
                    ))}
                  </div>
                </section>
              ),
              highlights: () =>
                c.highlights.length > 0 && (
                  <section className="fg-why rv">
                    <div className="vb-wrap">
                      <h2 className="fg-h2" {...ed("titles.highlights")}>{t("highlights", `Why ${c.city} calls us`)}</h2>
                      <div className="fg-whygrid">
                        {c.highlights.map((h, i) => <div key={i}><Icon name="check" size={26} /><h3 {...ed(`highlights.${i}.title`)}>{h.title}</h3><p {...ed(`highlights.${i}.body`)}>{h.body}</p></div>)}
                      </div>
                    </div>
                  </section>
                ),
              reviews: () =>
                c.reviews.length > 0 && (
                  <section className="fg-section vb-wrap rv" id="reviews">
                    <h2 className="fg-h2" {...ed("titles.reviews")}>{t("reviews", "Real reviews")}{c.rating ? <small> · {c.rating}★ on Google</small> : null}</h2>
                    <div className="fg-reviews">
                      {c.reviews.map((r, i) => (
                        <figure key={i}>
                          <Stars rating={r.rating} size={18} />
                          <blockquote>&ldquo;{r.quote}&rdquo;</blockquote>
                          <figcaption>— {firstName(r.author)}, Google</figcaption>
                        </figure>
                      ))}
                    </div>
                  </section>
                ),
              about: () => (
                <section className="fg-section vb-wrap rv" id="about">
                  <div className="fg-about">
                    <h2 className="fg-h2" {...ed("titles.about")}>{t("about", "About us")}</h2>
                    <div>{c.about.map((p, i) => <p key={i} {...ed(`about.${i}`)}>{p}</p>)}</div>
                  </div>
                </section>
              ),
              faq: () => (
                <section className="fg-section vb-wrap rv" id="faq">
                  <h2 className="fg-h2" {...ed("titles.faq")}>{t("faq", "FAQ")}</h2>
                  <Faq items={c.faqs} path="faqs" className="vb-faq fg-faq" />
                </section>
              ),
              contact: () => (
                <section className="fg-section vb-wrap rv" id="area">
                  <div className="fg-area">
                    <div>
                      <h2 className="fg-h2" {...ed("titles.contact")}>{t("contact", "Where we work")}</h2>
                      {c.areas.length > 0 && <ul className="fg-chips">{c.areas.map((a) => <li key={a}>{a}</li>)}</ul>}
                      {c.address && <p className="fg-addr"><Icon name="pin" /> {c.address}</p>}
                      <HoursTable hours={c.hours} />
                    </div>
                    <MapFrame c={c} className="vb-map fg-map" />
                  </div>
                </section>
              ),
              cta: () => (
                <section className="fg-final">
                  <div className="vb-wrap">
                    <p {...ed("titles.cta")}>{t("cta", `Need ${c.category.toLowerCase()} help in ${c.city}?`)}</p>
                    {c.phone ? <a href={telHref(c.phone)} className="fg-bignum">{c.phone}</a> : <CallButton c={c} className="fg-btn fg-btn-xl" />}
                  </div>
                </section>
              ),
            }}
          />
        </main>
      )}

      <footer className="fg-foot">
        <div className="vb-wrap">
          <span className="fg-brand">{c.name}</span>
          <PageLinks site={site} base={base} />
          <Credits site={site} badge={badge} />
        </div>
      </footer>
      <MobileBar c={c} />
    </>
  );
}
