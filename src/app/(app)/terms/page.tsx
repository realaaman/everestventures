import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal/legal";

export const metadata: Metadata = { title: "Terms of Service · Visibloom" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="December 5, 2026">
      <p>These terms cover your use of Visibloom. By creating an account or running a scan you agree to them. Questions: <Contact />.</p>

      <h2>Your account</h2>
      <ul>
        <li>You must be able to act for the business you add, and give us accurate information.</li>
        <li>Keep your sign-in secure. You are responsible for what happens in your account.</li>
        <li>Agencies may manage clients&rsquo; businesses only with those clients&rsquo; permission.</li>
      </ul>

      <h2>What Visibloom does, and doesn&rsquo;t</h2>
      <p>We ask AI assistants real questions customers ask, report how often your business comes up, and suggest and make fixes. AI answers change all the time and we do not control them, so we cannot promise any particular ranking, mention or result.</p>

      <h2>Your website</h2>
      <ul>
        <li>The words and photos you add stay yours. You let us host and show them so your site works.</li>
        <li>Only upload content you have the right to use. Don&rsquo;t publish anything unlawful, misleading or that infringes someone else&rsquo;s rights.</li>
        <li>Reviews on your site are quoted word for word from your public Google reviews, with credit. You can hide any of them but not rewrite them.</li>
      </ul>

      <h2>Plans and billing</h2>
      <ul>
        <li>Paid plans are billed in advance, monthly or yearly, per account, through Authorize.net, and renew until you cancel. One plan covers the number of businesses it includes.</li>
        <li>You can cancel any time from Billing in your dashboard. You keep access until the end of the period you paid for.</li>
        <li>
          Every paid plan starts with a 7-day free trial for new accounts. A payment method is required to start it. We check your card with a $1 hold that is released straight away.
          Unless you cancel before the trial ends, your plan starts automatically and your card is charged the plan price, then again each month (or year) until you cancel. Trials have
          reduced usage limits.
        </li>
        <li>Add-ons are billed monthly on top of your plan and renew until you cancel them. Cancelling your plan also stops its add-ons.</li>
        <li>Plan allowances (articles, tracked AI prompts, authority credits) reset on a rolling 30-day basis and don&rsquo;t carry over.</li>
        <li>
          Authority credits are used for backlink opportunity discovery, publisher research, outreach preparation, and authority-building opportunities. They do not guarantee backlink
          placements.
        </li>
        <li>
          <b>90-Day Money-Back Guarantee.</b> Eligible customers are protected by our 90-day money-back guarantee, subject to our <a href="/refund-policy">refund policy</a>.
        </li>
        <li>We will tell you before any price change applies to you.</li>
      </ul>

      <h2>Visibloom for Shopify</h2>
      <ul>
        <li>If you install Visibloom from the Shopify App Store, your subscription is billed by Shopify on your Shopify invoice, at the price shown in the app, and renews monthly until you cancel.</li>
        <li>You can cancel any time from the Visibloom app page in your Shopify admin. Shopify&rsquo;s own billing and refund rules then apply to that charge.</li>
        <li>The app reads your products to write landing pages and SEO suggestions. It changes a product&rsquo;s search title and meta description only when you click Save, and you can undo that change. Landing pages go live on your store only when you publish them.</li>
        <li>AI-written copy is a draft for you to check. You are responsible for what you publish on your store.</li>
        <li>Uninstalling the app stops all access, and your published landing pages stop showing. You can also contact us to delete your data.</li>
      </ul>

      <h2>Fair use</h2>
      <p>Don&rsquo;t misuse the service: no scraping, reselling it without an agency agreement, trying to break or overload it, or using it to mislead customers.</p>

      <h2>Ending</h2>
      <p>You can delete your account at any time. We may suspend accounts that break these terms; where we reasonably can, we will warn you first.</p>

      <h2>Liability</h2>
      <p>Visibloom is provided as is. To the extent the law allows, we are not liable for indirect losses, and our total liability is limited to what you paid us in the 12 months before the claim. Nothing here limits rights you have under consumer law.</p>

      <h2>Changes</h2>
      <p>We may update these terms. If a change matters, we will tell you before it takes effect.</p>
    </LegalPage>
  );
}
