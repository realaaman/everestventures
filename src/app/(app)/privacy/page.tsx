import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal/legal";

export const metadata: Metadata = { title: "Privacy Policy · Visibloom" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 4, 2026">
      <p>Visibloom helps local businesses show up when people ask AI assistants for recommendations, and builds them a website from their public reviews. This page explains what we collect, why, and the choices you have. Questions: <Contact />.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Your account:</b> your email address and, if you sign in with Google, your name and profile picture from Google.</li>
        <li><b>Your business:</b> what you or Google tell us about it: name, address, phone, hours, category, photos and public Google reviews, and what your own website says (we read its public pages).</li>
        <li><b>Scans:</b> the questions we ask AI assistants about your kind of business, and their answers.</li>
        <li><b>Your website on Visibloom:</b> the words, photos and settings you add in the editor.</li>
        <li><b>Shopify stores:</b> if you install Visibloom from the Shopify App Store, we keep your store&rsquo;s domain, the access token Shopify gives us (stored encrypted), and whether your subscription is active. We read your products (titles, descriptions, images, prices and variants) to write landing pages and SEO suggestions, and we keep the landing pages you create and a record of SEO changes so you can undo them. To write copy, we send product details to our AI provider (Anthropic). Shopify handles the payment for the subscription.</li>
        <li><b>Billing:</b> handled by Stripe. We see your plan and payment status, never your full card number.</li>
        <li><b>Visits to sites we host</b> (and to your own site, if you add our tracking snippet): we count page views with the page address and the kind of place the visit came from, such as a search engine or an AI assistant. We set no cookies and store nothing that identifies a visitor.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run scans, build and host your website, and show your results in the dashboard.</li>
        <li>To send the emails you need: sign-in links, scan results and account notices.</li>
        <li>To send product news and tips only if you opted in. Every such email has a one-click unsubscribe.</li>
        <li>To keep the service secure and working.</li>
      </ul>
      <p>We do not sell your data, and we do not use it for advertising.</p>

      <h2>Who processes it for us</h2>
      <p>We use a small number of providers to run Visibloom: Supabase (database and sign-in), Vercel (hosting), Stripe (payments), Postmark (email), Google (business listings and maps), and AI providers including OpenAI, Google Gemini, Perplexity and Anthropic. When we scan, we send these AI providers questions about businesses like yours and, to write your site, public facts and reviews about your business. We do not send them your account details.</p>

      <h2>Only what you connect</h2>
      <p>We only act on businesses and accounts you add to Visibloom. Nothing is published under your name until you choose to publish it, and review quotes on your site are shown word for word as customers wrote them.</p>

      <h2>Shopify stores</h2>
      <p>When you uninstall Visibloom from Shopify, we delete your store&rsquo;s access token. When Shopify asks us to delete a store&rsquo;s data, we delete that store&rsquo;s record, its landing pages and its SEO change history. We do not receive or keep your customers&rsquo; personal data from Shopify.</p>

      <h2>How long we keep it</h2>
      <p>We keep your data while your account is open. When you delete your account or ask us to, we delete your data within 30 days, except what we must keep for tax or legal reasons.</p>

      <h2>Your rights</h2>
      <p>You can ask to see, correct, export or delete your data, and you can object to how we use it. Wherever you live, write to <Contact /> and we will answer within 30 days. If you are in the EU or UK you can also complain to your data protection authority.</p>

      <h2>Children</h2>
      <p>Visibloom is a service for businesses and is not meant for anyone under 16.</p>

      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we will tell you by email or in the app before it takes effect.</p>
    </LegalPage>
  );
}
