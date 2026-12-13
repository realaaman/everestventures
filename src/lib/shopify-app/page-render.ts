// Renders a Visibloom page for a product. Pure: no I/O.
//
// Templates: "showcase" (3D landing page), "product" (product page: gallery, option pills, buy box),
// "advertorial" (editorial article that leads to the product) and "listicle" (numbered reasons).
//
// "live" output is Liquid for the app proxy: Shopify renders it inside the store's theme (header, cart,
// footer), and price, options and stock come from the store at view time. "preview" output is a full
// HTML document built from the saved snapshot; with `editable`, every piece of copy can be clicked so
// the editor can rewrite it with AI.
//
// Motion: CSS perspective, a pointer-follow tilt, layered depth, scroll reveals. No libraries; all
// motion is off when the visitor prefers reduced motion.

import type { Icon, PageContent, ProductSnap, Template } from "./page-content";

export type RenderInput = { content: PageContent; product: ProductSnap; accent: string; template?: Template; editable?: boolean };

// Escape text for HTML, and neutralise braces so Liquid never runs merchant or AI text.
function t(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\{/g, "&#123;")
    .replace(/\}/g, "&#125;");
}

// Shopify CDN image at a given width (only real web addresses are resized).
function img(url: string, w: number): string {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return url;
    u.searchParams.set("width", String(w));
    return u.toString();
  } catch {
    return url;
  }
}

const ICON_PATHS: Record<Icon, string> = {
  spark: "M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z",
  leaf: "M5 21c0-9 6-15 16-16-1 10-7 16-16 16zm0 0l7-7",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  heart: "M12 21s-8-5.2-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.8-8 11-8 11z",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  truck: "M3 6h11v9H3zM14 9h4l3 3v3h-7zM7 18a1.5 1.5 0 100-.01M17 18a1.5 1.5 0 100-.01",
  globe: "M12 3a9 9 0 100 18 9 9 0 000-18zm0 0c3 3 3 15 0 18m0-18c-3 3-3 15 0 18M3 12h18",
  clock: "M12 3a9 9 0 100 18 9 9 0 000-18zm0 4v5l3 2",
  check: "M4 12l5 5L20 6",
};

function icon(name: Icon, size = 22): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[name]}"/></svg>`;
}

function money(amount: string, currency: string): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return `${amount} ${currency}`;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n);
  } catch {
    return `${n.toFixed(2)} ${currency}`;
  }
}

type Ctx = { c: PageContent; p: ProductSnap; live: boolean; editable: boolean };

// data-vb marks a piece of copy the editor can click and rewrite (preview only).
const ed = (x: Ctx, path: string) => (x.editable ? ` data-vb="${path}"` : "");
// A text element with its edit path.
const txt = (x: Ctx, tag: string, cls: string, path: string, value: string) =>
  value || x.editable ? `<${tag}${cls ? ` class="${cls}"` : ""}${ed(x, path)}>${t(value)}</${tag}>` : "";

function imgTag(x: Ctx, i: { url: string; alt: string } | undefined, w: number, opts: { eager?: boolean; cls?: string } = {}): string {
  if (!i) return "";
  return `<img${opts.cls ? ` class="${opts.cls}"` : ""} src="${t(img(i.url, w))}" alt="${t(i.alt || x.p.title)}" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

/**
 * The buy box. `pills` shows options as buttons (product pages); otherwise a dropdown.
 * Live: Liquid reads the product now. Preview: the snapshot.
 */
function buyBox(x: Ctx, id: string, pills: boolean): string {
  const { p, c } = x;
  const cta = `<span${ed(x, "cta")}>${t(c.cta)}</span>`;
  if (x.live) {
    const options = pills
      ? `<fieldset class="vb-pills"><legend class="vb-sr">Option</legend>{%- for v in vbp.variants -%}<label class="vb-pill{% unless v.available %} vb-off{% endunless %}"><input type="radio" name="id" value="{{ v.id }}" data-price="{{ v.price | money | strip_html | escape }}"{% if v.id == vbp.selected_or_first_available_variant.id %} checked{% endif %}{% unless v.available %} disabled{% endunless %}><span>{{ v.title | escape }}</span></label>{%- endfor -%}</fieldset>`
      : `<label class="vb-sr" for="vb-variant-${id}">Option</label><select id="vb-variant-${id}" name="id" class="vb-select">{%- for v in vbp.variants -%}<option value="{{ v.id }}" data-price="{{ v.price | money | strip_html | escape }}"{% unless v.available %} disabled{% endunless %}{% if v.id == vbp.selected_or_first_available_variant.id %} selected{% endif %}>{{ v.title | escape }}{% unless v.available %} (sold out){% endunless %}</option>{%- endfor -%}</select>`;
    return `{%- if vbp and vbp.id -%}
<form class="vb-buy${pills ? " vb-buy-col" : ""}" method="post" action="/cart/add">
  <div class="vb-price">{{ vbp.selected_or_first_available_variant.price | money }}</div>
  {%- if vbp.variants.size > 1 -%}${options}{%- else -%}<input type="hidden" name="id" value="{{ vbp.selected_or_first_available_variant.id }}">{%- endif -%}
  <input type="hidden" name="quantity" value="1">
  {%- if vbp.available -%}<button type="submit" class="vb-btn">${cta}</button>{%- else -%}<button type="button" class="vb-btn" disabled>Sold out</button>{%- endif -%}
</form>
{%- else -%}<p class="vb-gone">This product is no longer available.</p>{%- endif -%}`;
  }
  const first = p.variants.find((v) => v.available) ?? p.variants[0];
  let options = "";
  if (p.variants.length > 1) {
    options = pills
      ? `<fieldset class="vb-pills"><legend class="vb-sr">Option</legend>${p.variants
          .map(
            (v, i) =>
              `<label class="vb-pill${v.available ? "" : " vb-off"}"><input type="radio" name="vb-${id}" data-price="${t(money(v.price, p.currency))}"${v === first ? " checked" : ""}${v.available ? "" : " disabled"}><span>${t(v.title)}</span></label>${i === p.variants.length - 1 ? "" : ""}`,
          )
          .join("")}</fieldset>`
      : `<label class="vb-sr" for="vb-variant-${id}">Option</label><select id="vb-variant-${id}" class="vb-select">${p.variants
          .map((v) => `<option data-price="${t(money(v.price, p.currency))}"${v.available ? "" : " disabled"}${v === first ? " selected" : ""}>${t(v.title)}${v.available ? "" : " (sold out)"}</option>`)
          .join("")}</select>`;
  }
  return `<div class="vb-buy${pills ? " vb-buy-col" : ""}"><div class="vb-price">${first ? t(money(first.price, p.currency)) : ""}</div>${options}<button type="button" class="vb-btn">${cta}</button></div>`;
}

function trust(x: Ctx): string {
  return `<div class="vb-trust"><span>${icon("shield", 18)}Secure checkout</span>${x.p.vendor ? `<span>${icon("check", 18)}By ${t(x.p.vendor)}</span>` : ""}</div>`;
}

// Structured data for search engines and AI assistants: Product (+ live offer) and FAQPage.
function jsonLd(c: PageContent, p: ProductSnap, live: boolean): string {
  const clean = (v: string) => v.replace(/[{}]/g, "");
  const product: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: clean(p.title),
    description: clean(c.metaDescription || c.subheadline),
    image: p.images.slice(0, 4).map((i) => img(i.url, 1200)),
    ...(p.vendor ? { brand: { "@type": "Brand", name: clean(p.vendor) } } : {}),
  };
  const productJson = JSON.stringify(product).replace(/</g, "\\u003c").replace(/\}$/, "");
  const offer = live
    ? `,"offers":{"@type":"Offer","price":"{{ vbp.selected_or_first_available_variant.price | money_without_currency | remove: ',' }}","priceCurrency":"{{ cart.currency.iso_code }}","availability":"https://schema.org/{% if vbp.available %}InStock{% else %}OutOfStock{% endif %}","url":"{{ shop.url }}{{ vbp.url }}"}}`
    : `,"offers":{"@type":"Offer","price":"${(p.variants[0]?.price ?? "").replace(/[^0-9.]/g, "")}","priceCurrency":"${p.currency.replace(/[^A-Z]/g, "")}","availability":"https://schema.org/${p.variants.some((v) => v.available) ? "InStock" : "OutOfStock"}"}}`;
  const faq = c.faq.length
    ? `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: c.faq.map((f) => ({ "@type": "Question", name: clean(f.q), acceptedAnswer: { "@type": "Answer", text: clean(f.a) } })),
      }).replace(/</g, "\\u003c")}</script>`
    : "";
  return `<script type="application/ld+json">${productJson}${offer}</script>${faq}`;
}

// ---------- Shared sections ----------

function cards(x: Ctx, title: string): string {
  const { c } = x;
  if (!c.highlights.length) return "";
  return `<section class="vb-sec vb-alt"><div class="vb-wrap"><h2 class="vb-h2 vb-reveal">${title}</h2><div class="vb-cards">${c.highlights
    .map((h, i) => `<article class="vb-card vb-reveal"><div class="vb-ic">${icon(h.icon)}</div>${txt(x, "h3", "", `highlights.${i}.title`, h.title)}${txt(x, "p", "", `highlights.${i}.body`, h.body)}</article>`)
    .join("")}</div></div></section>`;
}

function gallery(x: Ctx): string {
  const imgs = x.p.images;
  if (imgs.length < 2) return "";
  return `<section class="vb-sec"><div class="vb-wrap"><div class="vb-gallery vb-reveal">${imgs.map((i) => `<figure>${imgTag(x, i, 900)}</figure>`).join("")}</div></div></section>`;
}

function story(x: Ctx, withImage: boolean): string {
  const { c, p } = x;
  if (!c.story.title && !c.story.body && !x.editable) return "";
  const pic = withImage ? p.images[1] ?? p.images[0] : undefined;
  return `<section class="vb-sec"><div class="vb-wrap vb-story${pic ? " vb-story-img" : ""}">${
    pic ? `<div class="vb-stage vb-reveal"><div class="vb-tilt vb-tilt-sm"><div class="vb-layer vb-l1">${imgTag(x, pic, 900)}</div><div class="vb-shine"></div></div></div>` : ""
  }<div>${txt(x, "h2", "vb-h2 vb-reveal", "story.title", c.story.title)}${txt(x, "p", "vb-lead vb-reveal", "story.body", c.story.body)}</div></div></section>`;
}

function specs(x: Ctx, inline = false): string {
  const { c } = x;
  if (!c.specs.length) return "";
  const table = `<table class="vb-specs"><tbody>${c.specs
    .map((s, i) => `<tr><th scope="row"${ed(x, `specs.${i}.label`)}>${t(s.label)}</th><td${ed(x, `specs.${i}.value`)}>${t(s.value)}</td></tr>`)
    .join("")}</tbody></table>`;
  if (inline) return `<details class="vb-acc"><summary>Details</summary>${table}</details>`;
  return `<section class="vb-sec vb-alt"><div class="vb-wrap"><h2 class="vb-h2 vb-reveal">The details</h2><div class="vb-reveal">${table}</div></div></section>`;
}

function faq(x: Ctx, narrow = false): string {
  const { c } = x;
  if (!c.faq.length) return "";
  const inner = `<h2 class="vb-h2 vb-reveal">Questions, answered</h2><div class="vb-faq">${c.faq
    .map((f, i) => `<details class="vb-reveal"${i === 0 ? " open" : ""}><summary><span${ed(x, `faq.${i}.q`)}>${t(f.q)}</span></summary>${txt(x, "p", "", `faq.${i}.a`, f.a)}</details>`)
    .join("")}</div>`;
  return narrow ? `<section class="vb-sec-n">${inner}</section>` : `<section class="vb-sec"><div class="vb-wrap">${inner}</div></section>`;
}

function closing(x: Ctx, narrow = false): string {
  const { c, p } = x;
  const box = `<div class="vb-close vb-reveal">${txt(x, "h2", "vb-h2", "closing.title", c.closing.title || p.title)}${txt(x, "p", "", "closing.body", c.closing.body)}${buyBox(x, "z", false)}</div>`;
  return narrow ? `<section class="vb-sec-n">${box}</section>` : `<section class="vb-sec"><div class="vb-wrap">${box}</div></section>`;
}

function stickyBar(x: Ctx): string {
  return `<div class="vb-bar" role="region" aria-label="Buy"><b>${t(x.p.title)}</b><button type="button" class="vb-btn">${t(x.c.cta)}</button></div>`;
}

// A compact product card (advertorial and listicle): photo, name, price, options, buy.
function productCard(x: Ctx, id: string): string {
  const { p } = x;
  return `<aside class="vb-pcard vb-reveal"><div class="vb-pcard-img">${imgTag(x, p.images[0], 600)}</div><div class="vb-pcard-body"><div class="vb-pcard-title">${t(p.title)}</div>${buyBox(x, id, true)}${trust(x)}</div></aside>`;
}

// ---------- Templates ----------

function showcase(x: Ctx): string {
  const { c, p } = x;
  const imgs = p.images;
  const layer = (i: { url: string; alt: string } | undefined, cls: string, w: number, eager = false) =>
    i ? `<div class="vb-layer ${cls}">${imgTag(x, i, w, { eager })}</div>` : "";
  const hero = `<section class="vb-hero"><div class="vb-wrap vb-hero-grid">
  <div>
    ${txt(x, "span", "vb-eyebrow", "eyebrow", c.eyebrow)}
    ${txt(x, "h1", "vb-h1", "headline", c.headline)}
    ${txt(x, "p", "vb-sub", "subheadline", c.subheadline)}
    <div class="vb-hero-buy">${buyBox(x, "a", false)}</div>
    ${trust(x)}
  </div>
  <div class="vb-stage">
    <div class="vb-tilt">${layer(imgs[1], "vb-l3", 500)}${layer(imgs[0], "vb-l1", 1100, true)}${imgs[0] ? '<div class="vb-shine"></div>' : ""}${layer(imgs[2], "vb-l2", 600)}</div>
  </div>
</div></section>`;
  return `${hero}${cards(x, "Why you&rsquo;ll love it")}${gallery(x)}${story(x, false)}${specs(x)}${faq(x)}${closing(x)}${stickyBar(x)}`;
}

function productPage(x: Ctx): string {
  const { c, p } = x;
  const imgs = p.images;
  const thumbs =
    imgs.length > 1
      ? `<div class="vb-thumbs">${imgs
          .map((i, n) => `<button type="button" class="vb-thumb${n === 0 ? " vb-on" : ""}" data-src="${t(img(i.url, 1200))}" aria-label="Show image ${n + 1}">${imgTag(x, i, 160)}</button>`)
          .join("")}</div>`
      : "";
  const points = c.highlights.length
    ? `<ul class="vb-points">${c.highlights
        .map((h, i) => `<li><span class="vb-tick">${icon("check", 16)}</span><span>${txt(x, "b", "", `highlights.${i}.title`, h.title)}${h.body || x.editable ? ` <span${ed(x, `highlights.${i}.body`)}>${t(h.body)}</span>` : ""}</span></li>`)
        .join("")}</ul>`
    : "";
  const hero = `<section class="vb-pdp"><div class="vb-wrap vb-pdp-grid">
  <div class="vb-gal">
    <div class="vb-gal-main vb-stage"><div class="vb-tilt vb-tilt-flat"><div class="vb-layer vb-l1">${imgTag(x, imgs[0], 1200, { eager: true, cls: "vb-main" })}</div><div class="vb-shine"></div></div></div>
    ${thumbs}
  </div>
  <div class="vb-pdp-info">
    ${txt(x, "span", "vb-eyebrow", "eyebrow", c.eyebrow)}
    ${txt(x, "h1", "vb-h1 vb-h1-pdp", "headline", c.headline)}
    ${txt(x, "p", "vb-sub", "subheadline", c.subheadline)}
    <div class="vb-hero-buy">${buyBox(x, "a", true)}</div>
    ${trust(x)}
    ${points}
    ${specs(x, true)}
  </div>
</div></section>`;
  return `${hero}${story(x, true)}${cards(x, "Made to make a difference")}${faq(x)}${closing(x)}${stickyBar(x)}`;
}

function advertorial(x: Ctx): string {
  const { c, p } = x;
  const imgs = p.images;
  const words = [c.subheadline, c.story.body, ...c.highlights.map((h) => `${h.title} ${h.body}`), ...c.faq.map((f) => `${f.q} ${f.a}`)].join(" ").split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 220));
  const by = p.vendor ? `By the ${t(p.vendor)} team` : "";
  const sections = c.highlights
    .map((h, i) => {
      const pic = imgs[(i + 1) % Math.max(imgs.length, 1)];
      return `<section class="vb-adv-sec vb-reveal">${txt(x, "h2", "", `highlights.${i}.title`, h.title)}${txt(x, "p", "", `highlights.${i}.body`, h.body)}${i % 2 === 1 && pic ? `<figure class="vb-adv-fig">${imgTag(x, pic, 1000)}</figure>` : ""}</section>`;
    })
    .join("");
  const mid = Math.min(2, c.highlights.length);
  return `<article class="vb-adv">
  <header class="vb-adv-head">
    ${txt(x, "span", "vb-eyebrow", "eyebrow", c.eyebrow)}
    ${txt(x, "h1", "vb-h1 vb-h1-adv", "headline", c.headline)}
    <div class="vb-meta">${by}${by ? " · " : ""}${minutes} min read</div>
  </header>
  ${imgs[0] ? `<figure class="vb-adv-hero vb-stage"><div class="vb-tilt vb-tilt-flat"><div class="vb-layer vb-l1">${imgTag(x, imgs[0], 1400, { eager: true })}</div><div class="vb-shine"></div></div></figure>` : ""}
  ${txt(x, "p", "vb-adv-lead", "subheadline", c.subheadline)}
  ${c.story.title || x.editable ? txt(x, "h2", "vb-adv-h", "story.title", c.story.title) : ""}
  ${txt(x, "p", "vb-adv-p", "story.body", c.story.body)}
  ${sections.split("</section>").slice(0, mid).join("</section>")}${mid ? "</section>" : ""}
  ${productCard(x, "m")}
  ${sections.split("</section>").slice(mid).join("</section>")}
  ${specs(x, true)}
  ${faq(x, true)}
  ${closing(x, true)}
</article>${stickyBar(x)}`;
}

function listicle(x: Ctx): string {
  const { c, p } = x;
  const imgs = p.images;
  const items = c.highlights
    .map((h, i) => {
      const pic = imgs.length ? imgs[i % imgs.length] : undefined;
      return `<li class="vb-li vb-reveal${i % 2 ? " vb-li-flip" : ""}">
  ${pic ? `<div class="vb-li-img vb-stage"><div class="vb-tilt vb-tilt-sm"><div class="vb-layer vb-l1">${imgTag(x, pic, 800)}</div><div class="vb-shine"></div></div></div>` : ""}
  <div class="vb-li-body"><span class="vb-num">${String(i + 1).padStart(2, "0")}</span>${txt(x, "h2", "", `highlights.${i}.title`, h.title)}${txt(x, "p", "", `highlights.${i}.body`, h.body)}</div>
</li>${i === 1 && c.highlights.length > 3 ? `<li class="vb-li-cta">${productCard(x, "m")}</li>` : ""}`;
    })
    .join("");
  return `<header class="vb-lst-head vb-wrap">
  ${txt(x, "span", "vb-eyebrow", "eyebrow", c.eyebrow)}
  ${txt(x, "h1", "vb-h1 vb-h1-lst", "headline", c.headline)}
  ${txt(x, "p", "vb-sub", "subheadline", c.subheadline)}
</header>
<ol class="vb-lst vb-wrap">${items}</ol>
${story(x, false)}${faq(x)}${closing(x)}${stickyBar(x)}`;
}

// ---------- Styles and script ----------

function styles(accent: string): string {
  return `<style>
.vb-lp{--vb-accent:${accent};--vb-ink:#14120f;--vb-muted:#625e56;--vb-line:rgba(20,18,15,.1);--vb-soft:#f6f4ef;color:var(--vb-ink);font-family:inherit;line-height:1.55;overflow-x:clip}
.vb-lp *{box-sizing:border-box}
.vb-lp img{max-width:100%;display:block}
.vb-wrap{max-width:1180px;margin:0 auto;padding:0 24px}
.vb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.vb-hero{position:relative;padding:72px 0 88px;isolation:isolate}
.vb-hero:before,.vb-pdp:before{content:"";position:absolute;inset:-20% -10% auto auto;width:62vw;height:62vw;max-width:780px;max-height:780px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--vb-accent) 26%,transparent),transparent);filter:blur(10px);z-index:-1;animation:vb-breathe 9s ease-in-out infinite;pointer-events:none}
.vb-hero-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:56px;align-items:center}
.vb-eyebrow{display:inline-flex;gap:8px;align-items:center;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--vb-accent)}
.vb-eyebrow:before{content:"";width:22px;height:2px;background:currentColor;border-radius:2px}
.vb-h1{font-size:clamp(38px,5.6vw,72px);line-height:1.02;letter-spacing:-.035em;font-weight:700;margin:14px 0 18px}
.vb-sub{font-size:clamp(17px,1.6vw,20px);color:var(--vb-muted);max-width:34em;margin:0 0 28px}
.vb-buy{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.vb-buy-col{flex-direction:column;align-items:stretch}
.vb-buy-col .vb-btn{width:100%}
.vb-price{font-size:26px;font-weight:700;letter-spacing:-.02em;margin-right:6px}
.vb-select{min-height:48px;border:1px solid var(--vb-line);border-radius:12px;padding:0 14px;background:#fff;font:inherit;max-width:100%}
.vb-pills{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}
.vb-pill{position:relative;cursor:pointer}
.vb-pill input{position:absolute;opacity:0;inset:0;cursor:pointer}
.vb-pill span{display:inline-flex;align-items:center;min-height:42px;padding:0 16px;border:1.5px solid var(--vb-line);border-radius:999px;background:#fff;font-size:14px;font-weight:500;transition:border-color .2s,box-shadow .2s,transform .2s}
.vb-pill:hover span{transform:translateY(-1px)}
.vb-pill input:checked+span{border-color:var(--vb-ink);box-shadow:inset 0 0 0 1px var(--vb-ink)}
.vb-pill input:focus-visible+span{outline:2px solid var(--vb-accent);outline-offset:2px}
.vb-pill.vb-off span{opacity:.45;text-decoration:line-through}
.vb-btn{min-height:52px;padding:0 28px;border:0;border-radius:999px;background:var(--vb-ink);color:#fff;font:inherit;font-weight:600;cursor:pointer;position:relative;overflow:hidden;transition:transform .25s ease,box-shadow .25s ease}
.vb-btn:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.28) 50%,transparent 70%);transform:translateX(-120%);transition:transform .7s ease}
.vb-btn:hover{transform:translateY(-2px);box-shadow:0 14px 30px -12px color-mix(in srgb,var(--vb-accent) 70%,transparent)}
.vb-btn:hover:after{transform:translateX(120%)}
.vb-btn[disabled]{opacity:.5;cursor:not-allowed}
.vb-pdp .vb-btn,.vb-pcard .vb-btn{background:var(--vb-accent)}
.vb-trust{display:flex;gap:18px;flex-wrap:wrap;margin-top:18px;font-size:14px;color:var(--vb-muted)}
.vb-trust span{display:inline-flex;gap:6px;align-items:center}
.vb-trust svg{color:var(--vb-accent)}
.vb-stage{perspective:1200px;display:grid;place-items:center}
.vb-tilt{position:relative;width:min(100%,520px);aspect-ratio:1;transform-style:preserve-3d;transform:rotateX(var(--rx,6deg)) rotateY(var(--ry,-10deg));transition:transform .5s cubic-bezier(.2,.7,.2,1);animation:vb-float 7s ease-in-out infinite}
.vb-tilt-flat{width:100%;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));animation:none}
.vb-tilt-sm{width:100%;transform:rotateX(var(--rx,4deg)) rotateY(var(--ry,-6deg))}
.vb-layer{position:absolute;border-radius:28px;overflow:hidden;background:#fff;box-shadow:0 40px 80px -30px rgba(20,18,15,.35),0 0 0 1px var(--vb-line)}
.vb-layer img{width:100%;height:100%;object-fit:cover;transition:opacity .25s}
.vb-l1{inset:0;transform:translateZ(60px)}
.vb-tilt-flat .vb-l1{transform:translateZ(20px)}
.vb-l2{width:44%;aspect-ratio:1;right:-4%;bottom:-6%;transform:translateZ(120px) rotate(4deg)}
.vb-l3{width:38%;aspect-ratio:1;left:-6%;top:-3%;transform:translateZ(10px) rotate(-6deg);opacity:.92}
.vb-shine{position:absolute;inset:0;transform:translateZ(61px);border-radius:28px;pointer-events:none;background:radial-gradient(circle at var(--mx,30%) var(--my,20%),rgba(255,255,255,.5),transparent 45%);mix-blend-mode:soft-light}
.vb-sec{padding:88px 0}
.vb-sec.vb-alt{background:var(--vb-soft)}
.vb-h2{font-size:clamp(28px,3.6vw,46px);line-height:1.08;letter-spacing:-.03em;font-weight:700;margin:0 0 18px;max-width:20em}
.vb-lead{font-size:19px;color:var(--vb-muted);margin:0}
.vb-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin-top:36px;perspective:1000px}
.vb-card{background:#fff;border:1px solid var(--vb-line);border-radius:22px;padding:26px;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.2,.7,.2,1),box-shadow .45s}
.vb-card:hover{transform:translateY(-6px) rotateX(4deg);box-shadow:0 30px 50px -30px rgba(20,18,15,.35)}
.vb-ic{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;color:var(--vb-accent);background:color-mix(in srgb,var(--vb-accent) 12%,#fff);margin-bottom:16px;transform:translateZ(24px)}
.vb-card h3{font-size:19px;letter-spacing:-.01em;margin:0 0 8px}
.vb-card p{margin:0;color:var(--vb-muted)}
.vb-gallery{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:8px 24px 24px;margin:0 -24px;scrollbar-width:none}
.vb-gallery::-webkit-scrollbar{display:none}
.vb-gallery figure{flex:0 0 min(78%,420px);margin:0;scroll-snap-align:center;border-radius:24px;overflow:hidden;aspect-ratio:4/5;background:#fff;box-shadow:0 0 0 1px var(--vb-line)}
.vb-gallery img{width:100%;height:100%;object-fit:cover;transition:transform .8s cubic-bezier(.2,.7,.2,1)}
.vb-gallery figure:hover img{transform:scale(1.05)}
.vb-story{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
.vb-story-img .vb-stage{max-width:460px;width:100%;justify-self:center}
.vb-specs{width:100%;border-collapse:collapse;margin-top:8px}
.vb-specs th,.vb-specs td{text-align:left;padding:14px 0;border-bottom:1px solid var(--vb-line);vertical-align:top}
.vb-specs th{width:38%;font-weight:600}
.vb-specs td{color:var(--vb-muted)}
.vb-faq{max-width:820px;margin-top:28px}
.vb-faq details,.vb-acc{border-bottom:1px solid var(--vb-line);padding:6px 0}
.vb-faq summary,.vb-acc summary{list-style:none;cursor:pointer;padding:16px 36px 16px 0;font-weight:600;font-size:18px;position:relative}
.vb-acc summary{font-size:16px}
.vb-faq summary::-webkit-details-marker,.vb-acc summary::-webkit-details-marker{display:none}
.vb-faq summary:after,.vb-acc summary:after{content:"+";position:absolute;right:4px;top:12px;font-size:24px;color:var(--vb-accent);transition:transform .3s}
.vb-faq details[open] summary:after,.vb-acc[open] summary:after{transform:rotate(45deg)}
.vb-faq p{margin:0 0 18px;color:var(--vb-muted)}
.vb-close{position:relative;border-radius:32px;padding:64px 40px;text-align:center;color:#fff;background:radial-gradient(120% 140% at 10% 0%,color-mix(in srgb,var(--vb-accent) 90%,#fff),var(--vb-accent) 40%,color-mix(in srgb,var(--vb-accent) 55%,#000));overflow:hidden}
.vb-close .vb-h2{margin:0 auto 12px;color:#fff}
.vb-close p{margin:0 auto 28px;max-width:34em;opacity:.9}
.vb-close .vb-buy{justify-content:center}
.vb-close .vb-btn{background:#fff;color:var(--vb-ink)}
.vb-close .vb-price{color:#fff}
.vb-close .vb-select{color:var(--vb-ink)}
.vb-gone{color:var(--vb-muted)}
.vb-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:50;display:none;align-items:center;justify-content:space-between;gap:12px;padding:10px 10px 10px 18px;border-radius:999px;background:rgba(255,255,255,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 16px 40px -18px rgba(20,18,15,.45),0 0 0 1px var(--vb-line);transform:translateY(140%);transition:transform .4s cubic-bezier(.2,.7,.2,1)}
.vb-bar.vb-on{transform:none}
.vb-bar b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vb-bar .vb-btn{min-height:44px;padding:0 20px}
.vb-reveal{opacity:0;transform:translateY(28px) rotateX(8deg);transform-origin:50% 100%;transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}
.vb-reveal.vb-in{opacity:1;transform:none}
/* Product page */
.vb-pdp{position:relative;padding:40px 0 72px;isolation:isolate}
.vb-pdp-grid{display:grid;grid-template-columns:1.1fr 1fr;gap:56px;align-items:start}
.vb-gal{position:sticky;top:24px}
.vb-gal-main .vb-tilt{aspect-ratio:1}
.vb-thumbs{display:flex;gap:10px;margin-top:14px;overflow-x:auto;scrollbar-width:none}
.vb-thumb{flex:0 0 72px;height:72px;border-radius:14px;overflow:hidden;border:2px solid transparent;padding:0;background:#fff;cursor:pointer;box-shadow:0 0 0 1px var(--vb-line);transition:border-color .2s,transform .2s}
.vb-thumb:hover{transform:translateY(-2px)}
.vb-thumb.vb-on{border-color:var(--vb-ink)}
.vb-thumb img{width:100%;height:100%;object-fit:cover}
.vb-h1-pdp{font-size:clamp(30px,3.6vw,48px);margin:10px 0 12px}
.vb-pdp-info .vb-sub{margin-bottom:22px}
.vb-pdp-info .vb-price{font-size:30px}
.vb-points{list-style:none;padding:0;margin:26px 0 8px;display:grid;gap:12px}
.vb-points li{display:flex;gap:12px;align-items:flex-start;color:var(--vb-muted)}
.vb-points b{color:var(--vb-ink)}
.vb-tick{flex:0 0 26px;height:26px;border-radius:50%;display:grid;place-items:center;color:#fff;background:var(--vb-accent);margin-top:1px}
/* Product card (advertorial, listicle) */
.vb-pcard{display:grid;grid-template-columns:200px 1fr;gap:22px;align-items:center;background:#fff;border:1px solid var(--vb-line);border-radius:24px;padding:18px;margin:44px 0;box-shadow:0 30px 60px -40px rgba(20,18,15,.4)}
.vb-pcard-img{border-radius:16px;overflow:hidden;aspect-ratio:1;background:var(--vb-soft)}
.vb-pcard-img img{width:100%;height:100%;object-fit:cover}
.vb-pcard-title{font-weight:700;font-size:20px;letter-spacing:-.01em;margin-bottom:8px}
.vb-pcard .vb-trust{margin-top:12px}
/* Advertorial */
.vb-adv{max-width:740px;margin:0 auto;padding:48px 24px 72px}
.vb-adv-head{text-align:center;margin-bottom:28px}
.vb-adv-head .vb-eyebrow{justify-content:center}
.vb-h1-adv{font-size:clamp(34px,4.6vw,56px);margin:14px auto 14px}
.vb-meta{color:var(--vb-muted);font-size:14px}
.vb-adv-hero{margin:0 0 32px}
.vb-adv-hero .vb-tilt{aspect-ratio:4/3;width:100%}
.vb-adv-lead{font-size:22px;line-height:1.5;font-weight:500;margin:0 0 20px}
.vb-adv-h{font-size:28px;letter-spacing:-.02em;margin:36px 0 10px}
.vb-adv-p,.vb-adv-sec p{font-size:18px;line-height:1.7;color:#2d2a25;margin:0 0 18px}
.vb-adv-sec h2{font-size:clamp(24px,2.6vw,30px);letter-spacing:-.02em;margin:40px 0 10px}
.vb-adv-fig{margin:24px 0;border-radius:22px;overflow:hidden;aspect-ratio:4/3;box-shadow:0 0 0 1px var(--vb-line)}
.vb-adv-fig img{width:100%;height:100%;object-fit:cover}
.vb-sec-n{padding:48px 0 0}
.vb-sec-n .vb-faq{margin-top:12px}
/* Listicle */
.vb-lst-head{padding:64px 24px 16px;text-align:center}
.vb-lst-head .vb-eyebrow{justify-content:center}
.vb-lst-head .vb-sub{margin:0 auto}
.vb-h1-lst{font-size:clamp(34px,5vw,64px);max-width:16em;margin:14px auto 16px}
.vb-lst{list-style:none;padding-top:32px;padding-bottom:32px;display:grid;gap:72px}
.vb-li{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
.vb-li-flip .vb-li-img{order:2}
.vb-li-img .vb-tilt{width:min(100%,460px)}
.vb-num{display:block;font-size:64px;line-height:1;font-weight:800;letter-spacing:-.04em;color:transparent;-webkit-text-stroke:2px var(--vb-accent);margin-bottom:10px}
.vb-li h2{font-size:clamp(24px,2.8vw,36px);letter-spacing:-.025em;line-height:1.12;margin:0 0 10px}
.vb-li p{font-size:18px;color:var(--vb-muted);margin:0}
.vb-li-cta .vb-pcard{max-width:760px;margin:0 auto}
@keyframes vb-float{0%,100%{translate:0 0}50%{translate:0 -10px}}
@keyframes vb-breathe{0%,100%{scale:1;opacity:.9}50%{scale:1.08;opacity:1}}
@media (max-width:860px){.vb-hero{padding:40px 0 56px}.vb-hero-grid,.vb-story,.vb-pdp-grid,.vb-li{grid-template-columns:1fr;gap:28px}.vb-hero .vb-stage{order:-1}.vb-tilt{width:min(86%,420px)}.vb-gal{position:static}.vb-gal-main .vb-tilt{width:100%}.vb-li-flip .vb-li-img{order:0}.vb-lst{gap:48px}.vb-sec{padding:64px 0}.vb-bar{display:flex}.vb-close{padding:48px 22px;border-radius:24px}.vb-pcard{grid-template-columns:1fr}.vb-adv{padding-top:28px}}
@media (prefers-reduced-motion:reduce){.vb-lp *,.vb-lp *:before,.vb-lp *:after{animation:none!important;transition:none!important}.vb-reveal{opacity:1;transform:none}.vb-tilt{transform:none}}
</style>`;
}

// Tilt, shine, reveals, gallery thumbnails, option price, sticky buy bar. Plain JS, no dependencies.
const SCRIPT = `<script>
(function(){
  var root=document.currentScript&&document.currentScript.closest('.vb-lp');if(!root)return;
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els=root.querySelectorAll('.vb-reveal');
  if(still||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('vb-in')});}
  else{var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('vb-in');io.unobserve(x.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(e,i){e.style.transitionDelay=(i%4)*90+'ms';io.observe(e)});}
  if(!still&&matchMedia('(hover: hover)').matches){root.querySelectorAll('.vb-stage').forEach(function(stage){var tilt=stage.querySelector('.vb-tilt');if(!tilt)return;
    stage.addEventListener('pointermove',function(e){var r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,k=tilt.classList.contains('vb-tilt-flat')?.5:1;
      tilt.style.setProperty('--ry',((x-.5)*22*k).toFixed(2)+'deg');tilt.style.setProperty('--rx',((.5-y)*16*k).toFixed(2)+'deg');
      tilt.style.setProperty('--mx',(x*100).toFixed(1)+'%');tilt.style.setProperty('--my',(y*100).toFixed(1)+'%');});
    stage.addEventListener('pointerleave',function(){tilt.style.removeProperty('--rx');tilt.style.removeProperty('--ry')});});}
  var main=root.querySelector('.vb-main');
  root.querySelectorAll('.vb-thumb').forEach(function(b){b.addEventListener('click',function(){if(!main)return;main.style.opacity='0';setTimeout(function(){main.src=b.getAttribute('data-src');main.style.opacity='1'},180);
    root.querySelectorAll('.vb-thumb').forEach(function(x){x.classList.toggle('vb-on',x===b)});});});
  root.querySelectorAll('.vb-buy').forEach(function(f){var price=f.querySelector('.vb-price');f.addEventListener('change',function(e){var el=e.target,p=el.getAttribute('data-price')||(el.selectedOptions&&el.selectedOptions[0]&&el.selectedOptions[0].getAttribute('data-price'));if(p&&price)price.textContent=p;});});
  var bar=root.querySelector('.vb-bar'),hero=root.querySelector('.vb-hero-buy .vb-buy, .vb-buy');
  if(bar&&hero&&'IntersectionObserver' in window){new IntersectionObserver(function(es){bar.classList.toggle('vb-on',!es[0].isIntersecting)}).observe(hero);
    var b=bar.querySelector('button');if(b)b.addEventListener('click',function(){if(hero.tagName==='FORM'&&hero.requestSubmit)hero.requestSubmit();else hero.scrollIntoView({behavior:'smooth',block:'center'})});}
})();
</script>`;

// Preview only: click any piece of copy to pick it; the editor (parent window) rewrites it.
const EDIT_SCRIPT = `<style>[data-vb]{cursor:pointer;border-radius:6px;outline:2px dashed transparent;outline-offset:4px;transition:outline-color .15s}[data-vb]:hover{outline-color:rgba(242,100,30,.55)}[data-vb].vb-picked{outline:2px solid #F2641E}.vb-close [data-vb]:hover{outline-color:rgba(255,255,255,.8)}</style>
<script>
(function(){
  var saved={};try{saved=JSON.parse(window.name||'{}')}catch(e){}
  function keep(){try{window.name=JSON.stringify(saved)}catch(e){}}
  function mark(path){document.querySelectorAll('.vb-picked').forEach(function(x){x.classList.remove('vb-picked')});if(!path)return;var el=document.querySelector('[data-vb="'+path+'"]');if(el)el.classList.add('vb-picked');}
  window.addEventListener('load',function(){if(saved.y)window.scrollTo(0,saved.y);mark(saved.pick);});
  window.addEventListener('scroll',function(){saved.y=window.scrollY;keep();},{passive:true});
  document.addEventListener('click',function(e){
    var el=e.target.closest('[data-vb]');
    if(el){e.preventDefault();e.stopPropagation();saved.pick=el.getAttribute('data-vb');keep();mark(saved.pick);
      parent.postMessage({type:'vb-pick',path:saved.pick,text:el.textContent.trim()},'*');return;}
    if(e.target.closest('a,button[type=submit],form'))e.preventDefault();
  },true);
  window.addEventListener('message',function(e){if(e.data&&e.data.type==='vb-unpick'){saved.pick=null;keep();mark(null);}});
})();
</script>`;

function body(input: RenderInput, live: boolean): string {
  const x: Ctx = { c: input.content, p: input.product, live, editable: !live && !!input.editable };
  switch (input.template ?? "showcase") {
    case "product":
      return productPage(x);
    case "advertorial":
      return advertorial(x);
    case "listicle":
      return listicle(x);
    default:
      return showcase(x);
  }
}

/** Liquid for the app proxy (rendered inside the store's theme). */
export function renderLive(input: RenderInput): string {
  const handle = input.product.handle.replace(/[^a-z0-9-]/gi, "");
  return `{%- assign vbp = all_products['${handle}'] -%}
<div class="vb-lp">${styles(input.accent)}${body(input, true)}${jsonLd(input.content, input.product, true)}${SCRIPT}</div>`;
}

/** Full HTML document for the editor's preview frame. */
export function renderPreview(input: RenderInput): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t(input.content.headline)}</title>
<style>body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,sans-serif;background:#fff}</style></head>
<body><div class="vb-lp">${styles(input.accent)}${body(input, false)}${SCRIPT}</div>${input.editable ? EDIT_SCRIPT : ""}</body></html>`;
}
