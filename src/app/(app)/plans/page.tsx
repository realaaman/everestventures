import type { Metadata } from "next";
import { Suspense } from "react";
import { PlansPicker } from "./picker";

export const metadata: Metadata = { title: "Plans" };

export default function PlansPage() {
  return (
    <Suspense>
      <PlansPicker />
    </Suspense>
  );
}
