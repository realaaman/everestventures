// Renders a Visibloom landing page. Pure: no I/O.
//
// "live" output is Liquid for the app proxy: Shopify renders it inside the store's theme (header, cart,
// footer), and price, variants and stock come from the store at view time. "preview" output is a full
// HTML document built from the saved product snapshot, for the editor's preview frame.
//
// Light 3D: CSS perspective, a pointer-follow tilt on the hero, layered depth, scroll reveals.
// No libraries, under ~4 KB of script, and all motion is off when the visitor prefers reduced motion.

import type { Icon, PageContent, ProductSnap } from "./page-content";

export type RenderInput = { content: PageContent; product: ProductSnap; accent: string; shopName?: string };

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

// Shopify CDN image at a given width.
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

function icon(name: Icon): string {
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[name]}"/></svg>`;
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

// The buy box: live (Liquid reads the product now) or preview (snapshot).
function buyBox(p: ProductSnap, cta: string, live: boolean, idSuffix: string): string {
  if (live) {
    return `{%- if vbp and vbp.id -%}
<form class="vb-buy" method="post" action="/cart/add">
  <div class="vb-price">{{ vbp.selected_or_first_available_variant.price | money }}</div>
  {%- if vbp.variants.size > 1 -%}
  <label class="vb-sr" for="vb-variant-${idSuffix}">Option</label>
  <select id="vb-variant-${idSuffix}" name="id" class="vb-select">
    {%- for v in vbp.variants -%}<option value="{{ v.id }}"{% unless v.available %} disabled{% endunless %}{% if v.id == vbp.selected_or_first_available_variant.id %} selected{% endif %}>{{ v.title | escape }} · {{ v.price | money }}{% unless v.available %} (sold out){% endunless %}</option>{%- endfor -%}
  </select>
  {%- else -%}<input type="hidden" name="id" value="{{ vbp.selected_or_first_available_variant.id }}">{%- endif -%}
  <input type="hidden" name="quantity" value="1">
  {%- if vbp.available -%}<button type="submit" class="vb-btn">${t(cta)}</button>{%- else -%}<button type="button" class="vb-btn" disabled>Sold out</button>{%- endif -%}
</form>
{%- else -%}<p class="vb-gone">This product is no longer available.</p>{%- endif -%}`;
  }
  const first = p.variants.find((v) => v.available) ?? p.variants[0];
  const select =
    p.variants.length > 1
      ? `<label class="vb-sr" for="vb-variant-${idSuffix}">Option</label><select id="vb-variant-${idSuffix}" class="vb-select">${p.variants
          .map((v) => `<option${v.available ? "" : " disabled"}>${t(v.title)} · ${t(money(v.price, p.currency))}${v.available ? "" : " (sold out)"}</option>`)
          .join("")}</select>`
      : "";
  return `<div class="vb-buy"><div class="vb-price">${first ? t(money(first.price, p.currency)) : ""}</div>${select}<button type="button" class="vb-btn">${t(cta)}</button></div>`;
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

function styles(accent: string): string {
  return `<style>
.vb-lp{--vb-accent:${accent};--vb-ink:#14120f;--vb-muted:#625e56;--vb-line:rgba(20,18,15,.1);--vb-soft:#f6f4ef;color:var(--vb-ink);font-family:inherit;line-height:1.55;overflow-x:clip}
.vb-lp *{box-sizing:border-box}
.vb-lp img{max-width:100%;display:block}
.vb-wrap{max-width:1180px;margin:0 auto;padding:0 24px}
.vb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.vb-hero{position:relative;padding:72px 0 88px;isolation:isolate}
.vb-hero:before{content:"";position:absolute;inset:-20% -10% auto auto;width:62vw;height:62vw;max-width:780px;max-height:780px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--vb-accent) 30%,transparent),transparent);filter:blur(10px);z-index:-1;animation:vb-breathe 9s ease-in-out infinite}
.vb-hero-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:56px;align-items:center}
.vb-eyebrow{display:inline-flex;gap:8px;align-items:center;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--vb-accent)}
.vb-eyebrow:before{content:"";width:22px;height:2px;background:currentColor;border-radius:2px}
.vb-h1{font-size:clamp(38px,5.6vw,72px);line-height:1.02;letter-spacing:-.035em;font-weight:700;margin:14px 0 18px}
.vb-sub{font-size:clamp(17px,1.6vw,20px);color:var(--vb-muted);max-width:34em;margin:0 0 28px}
.vb-buy{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.vb-price{font-size:26px;font-weight:700;letter-spacing:-.02em;margin-right:6px}
.vb-select{min-height:48px;border:1px solid var(--vb-line);border-radius:12px;padding:0 14px;background:#fff;font:inherit;max-width:100%}
.vb-btn{min-height:52px;padding:0 28px;border:0;border-radius:999px;background:var(--vb-ink);color:#fff;font:inherit;font-weight:600;cursor:pointer;position:relative;overflow:hidden;transition:transform .25s ease,box-shadow .25s ease}
.vb-btn:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.28) 50%,transparent 70%);transform:translateX(-120%);transition:transform .7s ease}
.vb-btn:hover{transform:translateY(-2px);box-shadow:0 14px 30px -12px color-mix(in srgb,var(--vb-accent) 70%,transparent)}
.vb-btn:hover:after{transform:translateX(120%)}
.vb-btn[disabled]{opacity:.5;cursor:not-allowed}
.vb-trust{display:flex;gap:18px;flex-wrap:wrap;margin-top:22px;font-size:14px;color:var(--vb-muted)}
.vb-trust span{display:inline-flex;gap:6px;align-items:center}
.vb-trust svg{color:var(--vb-accent)}
.vb-stage{perspective:1200px;display:grid;place-items:center}
.vb-tilt{position:relative;width:min(100%,520px);aspect-ratio:1;transform-style:preserve-3d;transform:rotateX(var(--rx,6deg)) rotateY(var(--ry,-10deg));transition:transform .5s cubic-bezier(.2,.7,.2,1);animation:vb-float 7s ease-in-out infinite}
.vb-layer{position:absolute;border-radius:28px;overflow:hidden;background:#fff;box-shadow:0 40px 80px -30px rgba(20,18,15,.35),0 0 0 1px var(--vb-line)}
.vb-layer img{width:100%;height:100%;object-fit:cover}
.vb-l1{inset:0;transform:translateZ(60px)}
.vb-l2{width:44%;aspect-ratio:1;right:-4%;bottom:-6%;transform:translateZ(120px) rotate(4deg)}
.vb-l3{width:38%;aspect-ratio:1;left:-6%;top:-3%;transform:translateZ(10px) rotate(-6deg);opacity:.92}
.vb-shine{position:absolute;inset:0;transform:translateZ(61px);border-radius:28px;pointer-events:none;background:radial-gradient(circle at var(--mx,30%) var(--my,20%),rgba(255,255,255,.55),transparent 45%);mix-blend-mode:soft-light}
.vb-sec{padding:88px 0}
.vb-sec.vb-alt{background:var(--vb-soft)}
.vb-h2{font-size:clamp(28px,3.6vw,46px);line-height:1.08;letter-spacing:-.03em;font-weight:700;margin:0 0 18px;max-width:20em}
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
.vb-story p{font-size:19px;color:var(--vb-muted);margin:0}
.vb-specs{width:100%;border-collapse:collapse;margin-top:24px}
.vb-specs th,.vb-specs td{text-align:left;padding:16px 0;border-bottom:1px solid var(--vb-line);vertical-align:top}
.vb-specs th{width:38%;font-weight:600}
.vb-specs td{color:var(--vb-muted)}
.vb-faq{max-width:820px;margin-top:28px}
.vb-faq details{border-bottom:1px solid var(--vb-line);padding:6px 0}
.vb-faq summary{list-style:none;cursor:pointer;padding:16px 36px 16px 0;font-weight:600;font-size:18px;position:relative}
.vb-faq summary::-webkit-details-marker{display:none}
.vb-faq summary:after{content:"+";position:absolute;right:4px;top:12px;font-size:24px;color:var(--vb-accent);transition:transform .3s}
.vb-faq details[open] summary:after{transform:rotate(45deg)}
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
@keyframes vb-float{0%,100%{translate:0 0}50%{translate:0 -10px}}
@keyframes vb-breathe{0%,100%{scale:1;opacity:.9}50%{scale:1.08;opacity:1}}
@media (max-width:860px){.vb-hero{padding:40px 0 56px}.vb-hero-grid,.vb-story{grid-template-columns:1fr;gap:36px}.vb-stage{order:-1}.vb-tilt{width:min(86%,420px)}.vb-sec{padding:64px 0}.vb-bar{display:flex}.vb-close{padding:48px 22px;border-radius:24px}}
@media (prefers-reduced-motion:reduce){.vb-lp *,.vb-lp *:before,.vb-lp *:after{animation:none!important;transition:none!important}.vb-reveal{opacity:1;transform:none}.vb-tilt{transform:none}}
</style>`;
}

// Tilt, shine, reveals and the sticky buy bar. Plain JS, no dependencies.
const SCRIPT = `<script>
(function(){
  var root=document.currentScript&&document.currentScript.closest('.vb-lp');if(!root)return;
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els=root.querySelectorAll('.vb-reveal');
  if(still||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('vb-in')});}
  else{var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('vb-in');io.unobserve(x.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(e,i){e.style.transitionDelay=(i%4)*90+'ms';io.observe(e)});}
  var stage=root.querySelector('.vb-stage'),tilt=root.querySelector('.vb-tilt');
  if(stage&&tilt&&!still&&matchMedia('(hover: hover)').matches){
    stage.addEventListener('pointermove',function(e){var r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      tilt.style.setProperty('--ry',((x-.5)*22).toFixed(2)+'deg');tilt.style.setProperty('--rx',((.5-y)*16).toFixed(2)+'deg');
      tilt.style.setProperty('--mx',(x*100).toFixed(1)+'%');tilt.style.setProperty('--my',(y*100).toFixed(1)+'%');});
    stage.addEventListener('pointerleave',function(){tilt.style.removeProperty('--rx');tilt.style.removeProperty('--ry')});
  }
  var bar=root.querySelector('.vb-bar'),hero=root.querySelector('.vb-hero .vb-buy');
  if(bar&&hero&&'IntersectionObserver' in window){new IntersectionObserver(function(es){bar.classList.toggle('vb-on',!es[0].isIntersecting)}).observe(hero);
    var b=bar.querySelector('button');if(b)b.addEventListener('click',function(){var f=hero.tagName==='FORM'?hero:null;if(f&&f.requestSubmit)f.requestSubmit();else hero.scrollIntoView({behavior:'smooth',block:'center'})});}
})();
</script>`;

/** The page body (sections). Shared by live and preview output. */
function body(input: RenderInput, live: boolean): string {
  const { content: c, product: p } = input;
  const imgs = p.images;
  const main = imgs[0];
  const layer = (i: { url: string; alt: string } | undefined, cls: string, w: number, eager = false) =>
    i ? `<div class="vb-layer ${cls}"><img src="${t(img(i.url, w))}" alt="${t(i.alt || p.title)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>` : "";

  const trust = [
    `<span>${icon("shield")}Secure checkout</span>`,
    p.vendor ? `<span>${icon("check")}By ${t(p.vendor)}</span>` : "",
  ].join("");

  const hero = `<section class="vb-hero"><div class="vb-wrap vb-hero-grid">
  <div>
    ${c.eyebrow ? `<span class="vb-eyebrow">${t(c.eyebrow)}</span>` : ""}
    <h1 class="vb-h1">${t(c.headline)}</h1>
    ${c.subheadline ? `<p class="vb-sub">${t(c.subheadline)}</p>` : ""}
    ${buyBox(p, c.cta, live, "a")}
    <div class="vb-trust">${trust}</div>
  </div>
  <div class="vb-stage" aria-hidden="${main ? "false" : "true"}">
    <div class="vb-tilt">${layer(imgs[1], "vb-l3", 500)}${layer(main, "vb-l1", 1100, true)}${main ? '<div class="vb-shine"></div>' : ""}${layer(imgs[2], "vb-l2", 600)}</div>
  </div>
</div></section>`;

  const highlights = c.highlights.length
    ? `<section class="vb-sec vb-alt"><div class="vb-wrap"><h2 class="vb-h2 vb-reveal">Why you&rsquo;ll love it</h2><div class="vb-cards">${c.highlights
        .map((h) => `<article class="vb-card vb-reveal"><div class="vb-ic">${icon(h.icon)}</div><h3>${t(h.title)}</h3>${h.body ? `<p>${t(h.body)}</p>` : ""}</article>`)
        .join("")}</div></div></section>`
    : "";

  const gallery =
    imgs.length > 1
      ? `<section class="vb-sec"><div class="vb-wrap"><div class="vb-gallery vb-reveal">${imgs
          .map((i) => `<figure><img src="${t(img(i.url, 900))}" alt="${t(i.alt || p.title)}" loading="lazy" decoding="async"></figure>`)
          .join("")}</div></div></section>`
      : "";

  const story =
    c.story.title || c.story.body
      ? `<section class="vb-sec"><div class="vb-wrap vb-story"><h2 class="vb-h2 vb-reveal">${t(c.story.title)}</h2><p class="vb-reveal">${t(c.story.body)}</p></div></section>`
      : "";

  const specs = c.specs.length
    ? `<section class="vb-sec vb-alt"><div class="vb-wrap"><h2 class="vb-h2 vb-reveal">The details</h2><table class="vb-specs vb-reveal"><tbody>${c.specs
        .map((s) => `<tr><th scope="row">${t(s.label)}</th><td>${t(s.value)}</td></tr>`)
        .join("")}</tbody></table></div></section>`
    : "";

  const faq = c.faq.length
    ? `<section class="vb-sec"><div class="vb-wrap"><h2 class="vb-h2 vb-reveal">Questions, answered</h2><div class="vb-faq">${c.faq
        .map((f, i) => `<details class="vb-reveal"${i === 0 ? " open" : ""}><summary>${t(f.q)}</summary><p>${t(f.a)}</p></details>`)
        .join("")}</div></div></section>`
    : "";

  const closing = `<section class="vb-sec"><div class="vb-wrap"><div class="vb-close vb-reveal"><h2 class="vb-h2">${t(c.closing.title || p.title)}</h2>${
    c.closing.body ? `<p>${t(c.closing.body)}</p>` : ""
  }${buyBox(p, c.cta, live, "b")}</div></div></section>`;

  const bar = `<div class="vb-bar" role="region" aria-label="Buy"><b>${t(p.title)}</b><button type="button" class="vb-btn">${t(c.cta)}</button></div>`;

  return `${hero}${highlights}${gallery}${story}${specs}${faq}${closing}${bar}`;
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
<body><div class="vb-lp">${styles(input.accent)}${body(input, false)}${SCRIPT}</div></body></html>`;
}
