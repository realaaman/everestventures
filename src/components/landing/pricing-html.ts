import "server-only";
import { SALE_PLANS, TRIAL_DAYS, featureGroups, perMonthYearly, promoEndMs, promoPrice, type PaidPlan, type Promo } from "@/lib/billing/plans";
import type { Pricing } from "@/lib/billing/pricing";

// The homepage pricing section, built from live pricing so the homepage,
// /plans, billing and checkout always show the same numbers.
// Each card has its own "Pay yearly" switch; elements with data-m / data-a
// inside a card swap between monthly and yearly (public/landing.js).

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(2));
const tick =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12l4 4 10-10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ring =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="m8.5 12 2.5 2.5 4.5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const box =
  '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor"/><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const shield =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 5 6v5c0 4.4 3 8.4 7 9.5 4-1.1 7-5.1 7-9.5V6l-7-3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const cal =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

const BADGE: Record<string, string> = { starter: "Get found", pro: "Most popular", growth: "For serious growth" };

/** What a plan doesn't include, shown greyed out so the step up is clear. */
const NOT_IN: Partial<Record<PaidPlan, [string, string][]>> = {
  starter: [
    ["Content gap analysis", "Pro &amp; Growth"],
    ["Backlink opportunity discovery", "Pro &amp; Growth"],
    ["White-label reports", "Growth only"],
    ["Monthly strategy consultation", "Growth only"],
  ],
  pro: [
    ["Up to 10 businesses in one account", "Growth only"],
    ["White-label reports", "Growth only"],
    ["Monthly strategy consultation", "Growth only"],
  ],
};

// Included on every plan, and the free extras. Only things that work today.
const ALL_PLANS = [
  ["AI visibility checks", "on ChatGPT, Google AI Overviews, Google AI Mode, Gemini and Perplexity, with the competitors AI names instead of you."],
  ["Website audit", "of what AI and Google read: AI crawler access, sitemap, llms.txt, titles, schema, speed and contact details."],
  ["A fix list in plain English", "ranked by impact, so you always know what to do next."],
  ["Schema markup", "for your business, services, reviews and FAQs, so AI can quote you correctly."],
  ["A review-built website", "made from your real Google reviews, on our subdomain or your own domain."],
  ["Publish to WordPress, WooCommerce and Shopify", "connect your site once and approved articles post straight to your blog."],
  ["Google review link and QR code", "so happy customers can leave a review in one tap."],
  ["AI review replies", "drafted in your voice from each review, ready to paste."],
  ["Nothing goes live without you.", "Every change to your site waits for your OK and can be undone."],
];
const BONUSES = [
  ["Free AI visibility scan", "see where you stand before you pay anything."],
  ["Personalized fix list", "written for your business and updated each time you re-scan."],
  ["Free review-built website", "live on day one, built from your Google reviews."],
];

const SOON = [
  {
    title: "Email Marketing Automation",
    text: "Create professional email campaigns, automate follow-ups, nurture leads, and build stronger customer relationships.",
    when: "Expected launch: End of January 2027",
  },
  {
    title: "AI Lead Finder",
    text: "Discover potential customers, find relevant businesses, research business contact information, and identify new sales opportunities.",
    when: "Expected launch: End of January 2027",
  },
  {
    title: "AI Ads Automation",
    text: "Create advertising campaigns, generate compelling ad copy and creatives, and streamline advertising across supported platforms with AI.",
    when: "Coming Soon",
  },
];

const endLabel = (pr: Promo) => new Date(`${pr.endsAt}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const offerOn = (pr: Promo) => pr.on && pr.percent > 0 && pr.months > 0;

/** Countdown to the offer's end; public/landing.js ticks it and hides offers once it's over. */
const countdown = (pr: Promo) =>
  `<span class="pv-cd" data-end="${promoEndMs(pr)}" aria-label="Offer ends ${endLabel(pr)}"><b data-u="d">--</b><i>d</i><b data-u="h">--</b><i>h</i><b data-u="m">--</b><i>m</i><b data-u="s">--</b><i>s</i></span>`;

/** The slim offer bar at the top of the homepage. */
export function promoBar(p: Pricing) {
  const pr = p.promo;
  if (!offerOn(pr)) return "";
  return `<a href="#pricing" class="pv-topbar pv-offer" data-end="${promoEndMs(pr)}"><span class="pv-topbar-tag">${esc(pr.label)}</span><span><b>${pr.percent}% off</b> your first ${pr.months} months on any monthly plan</span><span class="pv-topbar-end">Ends ${endLabel(pr)} ${countdown(pr)}</span><span class="pv-topbar-go">Claim offer &rarr;</span></a>`;
}

/** "Not ready? Check for free" links: free tools that need no card. */
export const FREE_CHECKS: [string, string, string][] = [
  ["/scan", "Free AI visibility scan", "See if ChatGPT, Gemini and Google AI name you"],
  ["/is-my-business-on-chatgpt", "Is my business on ChatGPT?", "One question, a straight answer"],
  ["/free-ai-audit", "Free AI website audit", "What AI can and can&rsquo;t read on your site"],
  ["/geo-rank-tracker", "GEO rank tracker", "Where you rank in AI answers"],
];

/** `logos`: the AI platform logos from the homepage, shown beside tracked prompts. */
export function pricingHtml(p: Pricing, logos: string[] = []) {
  const chips = logos.length ? `<span class="pv-chips">${logos.slice(0, 3).map((l) => `<i>${l}</i>`).join("")}${logos.length > 3 ? `<em>+${logos.length - 3} more</em>` : ""}</span>` : "";

  const cards = SALE_PLANS.map((id, n) => {
    const plan = p.plans[id];
    const pop = Boolean(plan.popular);
    const href = (i: string) => `/dashboard?view=billing&amp;plan=${id}&amp;i=${i}`;
    const save = plan.month * 12 - plan.yearTotal;
    const groups = featureGroups(plan.features)
      .map((g, i) => {
        const items = g.items
          .map((f) => {
            const withChips = /tracked AI prompts/i.test(f) ? chips : "";
            const strong = f.replace(/^(\d[\d,]*\s[^,]*?)(\s(?:per month|a month))?$/, (_m, a, b) => `<b>${esc(a)}</b>${b ? esc(b) : ""}`);
            return `<li>${tick}<span>${/^\d/.test(f) ? strong : esc(f)}${withChips}</span></li>`;
          })
          .join("");
        const head = g.title ? `<div class="pv-ghead">${esc(g.title)}</div>` : "";
        return i === 0 && g.title ? `<div class="pv-firstgroup">${head}<ul class="pv-list">${items}</ul></div>` : `${head}<ul class="pv-list">${items}</ul>`;
      })
      .join("");
    const pr = p.promo;
    const deal = offerOn(pr) ? promoPrice(plan.month, pr) : null;
    const thenM = deal
      ? `<b class="pv-dealprice">$${money(deal)}/mo</b> for ${pr.months} months, then $${money(plan.month)}/mo`
      : `$${money(plan.month)}/mo`;
    const plainM = `$${money(plan.month)}/mo`;
    const missing = (NOT_IN[id] ?? []).map(([f, who]) => `<li class="pv-no"><span class="pv-dash"></span><span>${esc(f)} <small>${who}</small></span></li>`).join("");
    return `<div class="pv-card${pop ? " pv-pop" : ""}" style="--d:${n * 0.12}s">
        ${deal ? `<div class="pv-ribbon pv-offer" data-mo>${pr.percent}% OFF</div>` : ""}
        <div class="pv-top"><div class="pv-name">${esc(plan.name)}</div><span class="pv-badge">${BADGE[id] ?? ""}</span></div>
        <div class="pv-for">${esc(plan.for)}</div>
        <div class="pv-amt"><s data-m="$${money(plan.month)}" data-a="$${money(plan.yearTotal)}">$${money(plan.month)}</s><span class="pv-zero">$0</span><span class="pv-today">today</span></div>
        <div class="pv-then">Free for ${TRIAL_DAYS} days, until <span class="pv-date">day ${TRIAL_DAYS + 1}</span>. Then <span data-m="${esc(thenM)}" data-m-plain="${esc(plainM)}" data-a="$${money(plan.yearTotal)}/yr">${thenM}</span>.</div>
        <div class="pv-alt" data-m="Renews monthly. Cancel anytime." data-a="That&rsquo;s $${money(perMonthYearly(plan))}/mo &middot; 2 months free.">Renews monthly. Cancel anytime.</div>
        <label class="pv-yr"><input type="checkbox" class="pv-yr-in"><span class="pv-sw"><i></i></span>Pay yearly &middot; <b>Get 2 Months Free</b> <span class="pv-save">save $${money(save)}</span></label>
        <a href="${href("month")}" data-m="${href("month")}" data-a="${href("year")}" class="pv-btn pv-main"><span>${esc(plan.button)}</span> <span class="pv-arrow" aria-hidden="true">&rarr;</span></a>
        <a href="/book" class="pv-btn pv-call">${cal} Book a strategy call</a>
        <div class="pv-guar">${shield}<div><b>90-Day Money-Back Guarantee</b><span>Eligible customers are protected, subject to our <a href="/refund-policy">refund policy</a>.</span></div></div>
        <div class="pv-feats">${groups}${missing ? `<ul class="pv-list">${missing}</ul>` : ""}</div>
      </div>`;
  }).join("\n      ");

  const addons = p.addons.map((a) => `<li><b>${a.amount} ${esc(a.label)}</b><span>$${money(a.price)}/month</span></li>`).join("");

  return `<section id="pricing" class="pv" style="background:var(--cream2)">
  <div class="wrap">
    <div class="pv-head">
      <div><span class="pv-eyebrow">Pricing</span><h2><span class="pv-l1">More Growth. More Visibility.</span><br><em>Less Cost.</em></h2></div>
      <div class="pv-side"><p>Get discovered on Google, recommended by AI, and attract more customers. Everything your business needs to grow, in one powerful platform.</p>
        <div class="pv-side-row"><span>${ring} ${TRIAL_DAYS}-day free trial</span><span>${ring} 90-day guarantee</span><span>${ring} Cancel anytime</span></div>
      </div>
    </div>
    ${
      offerOn(p.promo)
        ? `<div class="pv-deal pv-offer"><div class="pv-deal-l"><span class="pv-deal-tag">${esc(p.promo.label)}</span><p><b>${p.promo.percent}% off your first ${p.promo.months} months</b> on any monthly plan. Starts after your free trial. Ends ${endLabel(p.promo)}.</p></div><div class="pv-deal-r"><span>Offer ends in</span>${countdown(p.promo)}</div></div>`
        : ""
    }
    <div class="pv-grid">
      ${cards}
    </div>
    <div class="pv-checks">
      <div class="pv-checks-h"><b>Not ready to pick a plan?</b> Run a free check first. No card, no sign-up.</div>
      <div class="pv-checks-grid">${FREE_CHECKS.map(([h, t, d]) => `<a href="${h}"><b>${t}</b><span>${d}</span><i aria-hidden="true">&rarr;</i></a>`).join("")}</div>
    </div>
    <div class="pv-promise"><span>${ring} Cancel in one click from your dashboard</span><span>${ring} Nothing is charged after you cancel</span><span>${ring} <b>Risk free</b>&nbsp;&middot; ${TRIAL_DAYS}-day trial</span></div>
    <div class="pv-include">
      <h3>Every plan also includes:</h3>
      <div class="pv-include-grid">${ALL_PLANS.map(([b, t]) => `<p>${ring}<span><b>${esc(b)}</b> ${esc(t)}</span></p>`).join("")}</div>
      <div class="pv-bonus">
        <h4>Free bonuses included:</h4>
        ${BONUSES.map(([b, t]) => `<p>${ring}<span><b>${esc(b)}</b> &mdash; ${esc(t)}</span></p>`).join("")}
      </div>
    </div>
    <div class="pv-trust">
      <div class="pv-trust-box">
        <h3>Try Visibloom free for ${TRIAL_DAYS} days</h3>
        <p>Discover your visibility, explore your growth opportunities, and experience the platform before committing. A payment method is required to start your trial. Unless you cancel before the trial ends, your plan renews automatically and your card is charged the plan price each month (or each year, on yearly billing). Trials include reduced usage limits.</p>
      </div>
      <div class="pv-trust-box">
        <h3>90-Day Money-Back Guarantee</h3>
        <p>We&rsquo;re committed to helping your business grow. Eligible customers are protected by our 90-day money-back guarantee, subject to our <a href="/refund-policy">refund policy</a>.</p>
      </div>
    </div>
    <div class="pv-addons">
      <div><h3>Need more? Add it any time.</h3><p>You can always add more articles, tracked AI prompts and authority credits right in your dashboard.</p></div>
      <ul>${addons}</ul>
      <p class="pv-fine">Authority credits are used for backlink opportunity discovery, publisher research, outreach preparation, and authority-building opportunities. They do not guarantee backlink placements.</p>
    </div>
    <div class="pv-end">
      <p class="pv-end-title">You can always increase your articles, prompts and authority credits right in your dashboard.</p>
      <p class="pv-fine">All prices in USD, billed monthly or yearly and renewing until cancelled. Start with a free AI visibility scan, no card required.</p>
      <a href="/scan" class="pv-glow">Start your free scan <span aria-hidden="true">&rarr;</span></a>
      <div class="pv-mini"><span>${box} Cancel anytime</span><span>${box} No contract</span></div>
    </div>
    <div class="pv-soon">
      <div class="sec-head"><span class="eyebrow">Coming soon</span><h2>Your Growth Toolkit Is Getting Even More Powerful.</h2><p>We&rsquo;re bringing even more powerful marketing automation tools to Visibloom, helping you discover customers, generate leads, and grow your business from one platform.</p></div>
      <div class="pv-soon-grid">
        ${SOON.map((s) => `<div class="pv-soon-card"><span class="pv-soon-tag">Coming soon</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p><span class="pv-soon-when">${esc(s.when)}</span></div>`).join("\n        ")}
      </div>
      <p class="pv-fine" style="text-align:center">Launch timing is an estimate and may change.</p>
    </div>
    <div class="agency">
      <div><h3>Running an Agency? Let&rsquo;s Grow Together.</h3><p>Deliver powerful SEO, AI visibility, website building, and reputation management services to your clients under your own brand. Explore our agency partnership opportunities, white-label reporting, and volume-based benefits.</p></div>
      <a href="/book" class="btn btn-accent">Become a Visibloom Partner</a>
    </div>
  </div>
</section>`;
}
