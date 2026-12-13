import "server-only";
import { IntegrationError } from "@/lib/integrations/http";
import { adminGraphql as graphql } from "./admin";
import { siteUrl } from "@/lib/env";
import { SHOPIFY_PLAN } from "./config";

// Shopify Billing: paid features sold inside a Shopify app must be charged through
// Shopify, so the subscription is created and checked here, not through Authorize.net.

export async function isSubscribed(shop: string, token: string): Promise<boolean> {
  const d = await graphql<{ currentAppInstallation: { activeSubscriptions: { status: string }[] } }>(
    shop,
    token,
    `{ currentAppInstallation { activeSubscriptions { id name status } } }`,
  );
  return d.currentAppInstallation.activeSubscriptions.some((s) => s.status === "ACTIVE");
}

/** Starts the subscription. Returns the Shopify page where the merchant approves the charge. */
export async function startSubscription(shop: string, token: string, returnPath: string): Promise<string> {
  // Test charges until the app is live: set SHOPIFY_BILLING_TEST=false for real billing.
  const test = process.env.SHOPIFY_BILLING_TEST !== "false";
  const d = await graphql<{ appSubscriptionCreate: { confirmationUrl: string | null; userErrors: { message: string }[] } }>(
    shop,
    token,
    `mutation($name: String!, $returnUrl: URL!, $test: Boolean!, $price: MoneyInput!) {
       appSubscriptionCreate(
         name: $name
         returnUrl: $returnUrl
         test: $test
         lineItems: [{ plan: { appRecurringPricingDetails: { price: $price, interval: ${SHOPIFY_PLAN.interval} } } }]
       ) {
         confirmationUrl
         userErrors { field message }
       }
     }`,
    { name: SHOPIFY_PLAN.name, returnUrl: `${siteUrl()}${returnPath}`, test, price: { amount: SHOPIFY_PLAN.price, currencyCode: SHOPIFY_PLAN.currency } },
  );
  const out = d.appSubscriptionCreate;
  if (out.userErrors.length) throw new IntegrationError(`Shopify said: ${out.userErrors.map((e) => e.message).join("; ")}`);
  if (!out.confirmationUrl) throw new IntegrationError("Shopify didn’t start the subscription. Try again.");
  return out.confirmationUrl;
}
