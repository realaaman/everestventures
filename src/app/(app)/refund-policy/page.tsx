import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal/legal";

export const metadata: Metadata = {
  title: "Refund Policy · Visibloom",
  description: "How Visibloom's 7-day free trial, cancellations and 90-day money-back guarantee work.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPage title="Refund Policy" updated="December 5, 2026">
      <p>
        We&rsquo;re committed to helping your business grow. This policy explains how our free trial, cancellations and 90-day money-back guarantee work. Questions or a refund
        request: <Contact />.
      </p>

      <h2>Free trial</h2>
      <ul>
        <li>New accounts can try any plan free for 7 days. A payment method is required to start the trial.</li>
        <li>We check your card with a $1 hold that is released straight away. Nothing else is charged during the trial.</li>
        <li>If you cancel before the trial ends, you are not charged. If you don&rsquo;t, your plan starts automatically and your card is charged the plan price.</li>
      </ul>

      <h2>90-Day Money-Back Guarantee</h2>
      <p>If Visibloom isn&rsquo;t working for you, you can ask for a full refund of the plan fees you paid within 90 days of your first payment, as long as:</p>
      <ul>
        <li>it is your first Visibloom subscription (one guarantee per business or person);</li>
        <li>you ask within 90 days of your first paid charge (trial days don&rsquo;t count towards the 90 days);</li>
        <li>your account is in good standing and hasn&rsquo;t broken our Terms of Service; and</li>
        <li>you tell us briefly why, so we can improve.</li>
      </ul>
      <p>When a refund is approved we cancel your plan, and your access ends when the refund is issued.</p>

      <h2>What the guarantee doesn&rsquo;t cover</h2>
      <ul>
        <li>Renewals after the first 90 days.</li>
        <li>Accounts suspended or closed for misuse, fraud or breaking our terms.</li>
        <li>Charges that have already been refunded or disputed with your bank.</li>
      </ul>

      <h2>Cancelling outside the guarantee</h2>
      <ul>
        <li>You can cancel your plan or any add-on at any time from Billing in your dashboard. No more charges are made after you cancel.</li>
        <li>You keep access until the end of the period you already paid for. Outside the guarantee, we don&rsquo;t refund partial months or years.</li>
        <li>Cancelling your plan also stops its add-ons.</li>
      </ul>

      <h2>How refunds are paid</h2>
      <p>Approved refunds go back to the card you paid with, usually within 5 to 10 business days of approval, depending on your bank.</p>

      <h2>What we can&rsquo;t promise</h2>
      <p>
        AI answers and search results change all the time and we don&rsquo;t control them, so we can&rsquo;t promise a particular ranking, mention or result. Authority credits do
        not guarantee backlink placements. Your rights under consumer law are not affected by this policy.
      </p>
    </LegalPage>
  );
}
