/* eslint-disable @next/next/no-img-element */
import { mapsUrl } from "@/lib/sites/view";
import { isHidden, titleOf } from "@/lib/sites/sections";
import { BrandMark, CallButton, Sections, ed, heroMark, Credits, Faq, HoursTable, Icon, MapFrame, MobileBar, PageLinks, Stars, TopicArticle, firstName, home, initials, type SiteProps } from "./parts";

export function Clarity({ site, base, photos, page, badge }: SiteProps) {
  const c = site.content;
  const lead = c.reviews[0];
  const t = (id: Parameters<typeof titleOf>[1], d: string) => titleOf(c, id, d);
  return (
    <>
      <header className="cl-head">
        <div className="vb-wrap">
          <a className="cl-brand" href={home(base)}><BrandMark c={c}><span className="cl-mark">{initials(c.name)}</span>{c.name}</BrandMark></a>
          <nav className="cl-nav">
            {!isHidden(c, "services") && <a href={home(base, "#services")}>Services</a>}
            {!isHidden(c, "reviews") && <a href={home(base, "#reviews")}>Reviews</a>}
            {!isHidden(c, "faq") && <a href={home(base, "#faq")}>FAQ</a>}
            {!isHidden(c, "contact") && <a href={home(base, "#contact")}>Contact</a>}
          </nav>
          <CallButton c={c} className="cl-btn" label={c.cta} />
        </div>
      </header>

      {page ? (
        <main className="vb-wrap cl-page"><TopicArticle site={site} base={base} page={page} /></main>
      ) : (
        <main>
          <section className="cl-hero vb-wrap" {...heroMark}>
            <div className="cl-hero-copy">
              {c.rating ? <p className="cl-pill"><Stars rating={c.rating} size={13} /> <b>{c.rating}</b> from {c.reviewCount} Google reviews</p> : <p className="cl-pill">{c.tagline}</p>}
              <h1 {...ed("headline")}>{c.headline}</h1>
              <p className="cl-lede" {...ed("subheadline")}>{c.subheadline}</p>
              <div className="cl-ctas">
                <CallButton c={c} className="cl-btn cl-btn-lg" label={c.cta} />
                <a className="cl-btn cl-btn-ghost cl-btn-lg" href={mapsUrl(c)} target="_blank" rel="noopener"><Icon name="pin" /> Directions</a>
              </div>
              {c.areas.length > 0 && <p className="cl-areas">Serving {c.areas.join(" · ")}</p>}
            </div>
            <div className="cl-visual">
              {photos[0] ? <img data-vb-media="media.hero" src={photos[0]} alt={c.name} /> : (
                <div className="cl-mesh" data-vb-media="media.hero">
                  <ul>{c.services.slice(0, 4).map((s, i) => <li key={i}><Icon name="check" size={16} /> {s.name}</li>)}</ul>
                </div>
              )}
              {lead && (
                <figure className="cl-float">
                  <Stars rating={lead.rating} size={12} />
                  <blockquote>&ldquo;{lead.quote.length > 140 ? `${lead.quote.slice(0, 140).replace(/\s+\S*$/, "")}…` : lead.quote}&rdquo;</blockquote>
                  <figcaption><span className="cl-av">{initials(lead.author ?? "G")}</span>{firstName(lead.author)} · Google</figcaption>
                </figure>
              )}
            </div>
          </section>

          <Sections
            site={site}
            template="clarity"
            blocks={{
              intro: () => (
                <section className="cl-stats vb-wrap rv">
                  {c.rating ? <div><b>{c.rating}<small>/5</small></b><span>Google rating</span></div> : null}
                  {c.reviewCount ? <div><b>{c.reviewCount}</b><span>Google reviews</span></div> : null}
                  <div><b>{c.services.length}</b><span>Services</span></div>
                  <div><b>{c.areas[0] ?? c.city}</b><span>Location</span></div>
                </section>
              ),
              services: () => (
                <section className="cl-section vb-wrap rv" id="services">
                  <div className="cl-head2"><p className="cl-eyebrow">Services</p><h2 {...ed("titles.services")}>{t("services", "What we can help with")}</h2></div>
                  <div className="cl-cards">
                    {c.services.map((s, i) => (
                      <article key={i} className="cl-card"><span className="cl-ico"><Icon name="check" /></span><h3 {...ed(`services.${i}.name`)}>{s.name}</h3><p {...ed(`services.${i}.description`)}>{s.description}</p></article>
                    ))}
                  </div>
                </section>
              ),
              about: () => (
                <section className="cl-section vb-wrap rv" id="about">
                  <div className="cl-split">
                    <div>
                      <p className="cl-eyebrow">About</p>
                      <h2 {...ed("titles.about")}>{t("about", c.tagline)}</h2>
                      {c.about.map((p, i) => <p key={i} className="cl-body" {...ed(`about.${i}`)}>{p}</p>)}
                    </div>
                    <ul className="cl-highs">
                      {c.highlights.map((h, i) => (
                        <li key={i}><span className="cl-ico"><Icon name="spark" /></span><div><h3 {...ed(`highlights.${i}.title`)}>{h.title}</h3><p {...ed(`highlights.${i}.body`)}>{h.body}</p></div></li>
                      ))}
                    </ul>
                  </div>
                </section>
              ),
              reviews: () =>
                c.reviews.length > 0 && (
                  <section className="cl-section vb-wrap rv" id="reviews">
                    <div className="cl-head2"><p className="cl-eyebrow">Reviews</p><h2 {...ed("titles.reviews")}>{t("reviews", "What customers say on Google")}</h2></div>
                    <div className="cl-reviews">
                      {c.reviews.map((r, i) => (
                        <figure key={i} className="cl-card">
                          <Stars rating={r.rating} size={14} />
                          <blockquote>&ldquo;{r.quote}&rdquo;</blockquote>
                          <figcaption><span className="cl-av">{initials(r.author ?? "G")}</span>{firstName(r.author)}<small>Google review</small></figcaption>
                        </figure>
                      ))}
                    </div>
                  </section>
                ),
              faq: () => (
                <section className="cl-section vb-wrap rv" id="faq">
                  <div className="cl-faqgrid">
                    <div>
                      <p className="cl-eyebrow">FAQ</p>
                      <h2 {...ed("titles.faq")}>{t("faq", "Questions, answered")}</h2>
                      <p className="cl-body">Can&rsquo;t find what you need? Talk to us directly.</p>
                      <CallButton c={c} className="cl-btn" />
                    </div>
                    <Faq items={c.faqs} path="faqs" className="vb-faq cl-faq" />
                  </div>
                </section>
              ),
              contact: () => (
                <section className="cl-section vb-wrap rv" id="contact">
                  <div className="cl-contact">
                    <div className="cl-contact-info">
                      <h2 {...ed("titles.contact")}>{t("contact", `Visit ${c.name}`)}</h2>
                      {c.address && <p><Icon name="pin" /> <a href={mapsUrl(c)} target="_blank" rel="noopener">{c.address}</a></p>}
                      {c.phone && <p><Icon name="phone" /> {c.phone}</p>}
                      {c.hours?.length ? <><h3><Icon name="clock" /> Opening hours</h3><HoursTable hours={c.hours} /></> : null}
                    </div>
                    <MapFrame c={c} className="vb-map cl-map" />
                  </div>
                </section>
              ),
              cta: () => (
                <section className="cl-band rv">
                  <div className="vb-wrap">
                    <h2 {...ed("titles.cta")}>{t("cta", c.headline)}</h2>
                    <CallButton c={c} className="cl-btn cl-btn-lg cl-btn-invert" label={c.cta} />
                  </div>
                </section>
              ),
            }}
          />
        </main>
      )}

      <footer className="cl-foot">
        <div className="vb-wrap">
          <div className="cl-foot-top">
            <a className="cl-brand" href={home(base)}><BrandMark c={c}><span className="cl-mark">{initials(c.name)}</span>{c.name}</BrandMark></a>
            <span>{[c.address, c.phone].filter(Boolean).join(" · ")}</span>
          </div>
          <PageLinks site={site} base={base} />
          <Credits site={site} badge={badge} />
        </div>
      </footer>
      <MobileBar c={c} />
    </>
  );
}
