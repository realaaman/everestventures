import type { Metadata } from "next";
import { Suspense } from "react";
import { getPricing } from "@/lib/billing/pricing";
import { SALE_PLANS } from "@/lib/billing/plans";
import { PlansPicker } from "./picker";

export const metadata: Metadata = { title: "Plans" };

export default async function PlansPage() {
  const { plans, promo } = await getPricing();
  return (
    <Suspense>
      <PlansPicker plans={SALE_PLANS.map((id) => ({ id, plan: plans[id] }))} promo={promo} />
    </Suspense>
  );
}
