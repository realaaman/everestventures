import "server-only";
import { SALE_PLANS, TRIAL_DAYS, perMonthYearly } from "@/lib/billing/plans";
import type { Pricing } from "@/lib/billing/pricing";

// The homepage pricing section, built from live pricing so the homepage,
// /plans, billing and checkout always show the same numbers.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const money = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(2));
const tick =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12l4 4 10-10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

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

export function pricingHtml(p: Pricing) {
  const cards = SALE_PLANS.map((id) => {
    const plan = p.plans[id];
    const pop = Boolean(plan.popular);
    const href = (i: string) => `/dashboard?view=billing&amp;plan=${id}&amp;i=${i}`;
    return `<div class="plan${pop ? " pop" : ""}">
        ${pop ? '<span class="tag">Most popular</span>' : ""}
        <div class="pname">${esc(plan.name)}</div>
        <div class="pfor">${esc(plan.for)}</div>
        <div class="amt"><span class="price" data-m="${money(plan.month)}" data-a="${money(perMonthYearly(plan))}">$${money(plan.month)}</span><span class="per">/month</span></div>
        <div class="pbill" data-m="or $${money(perMonthYearly(plan))}/mo billed yearly" data-a="$${money(plan.yearTotal)} billed yearly &middot; 2 months free">or $${money(perMonthYearly(plan))}/mo billed yearly</div>
        <a href="${href("month")}" data-m="${href("month")}" data-a="${href("year")}" class="btn plan-cta">${esc(plan.button)}</a>
        <div class="ptrial">${TRIAL_DAYS}-day free trial &middot; card required</div>
        <ul>${plan.features.map((f) => `<li>${tick} ${esc(f)}</li>`).join("")}</ul>
      </div>`;
  }).join("\n      ");

  const addons = p.addons.map((a) => `<li><b>${a.amount} ${esc(a.label)}</b><span>$${money(a.price)}/month</span></li>`).join("");

  return `<section id="pricing" style="background:var(--cream2)">
  <div class="wrap">
    <div class="sec-head"><span class="eyebrow">Pricing</span><h2>More Growth. More Visibility. Less Cost.</h2><p>Get discovered on Google, recommended by AI, and attract more customers. Everything your business needs to grow, in one powerful platform.</p></div>
    <div class="toggle">
      <span>Monthly</span>
      <button class="switch" id="billSwitch" aria-label="Toggle yearly billing"><i></i></button>
      <span>Yearly <span class="save">Get 2 Months Free</span></span>
    </div>
    <div class="prices">
      ${cards}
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
      <div><h3>Add-ons</h3><p>Need more in a month? Add extra capacity to any plan from your dashboard.</p></div>
      <ul>${addons}</ul>
      <p class="pv-fine">Authority credits are used for backlink opportunity discovery, publisher research, outreach preparation, and authority-building opportunities. They do not guarantee backlink placements.</p>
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
