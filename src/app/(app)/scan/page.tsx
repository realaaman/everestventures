import type { Metadata } from "next";
import { Suspense } from "react";
import { Onboarding } from "./onboarding/wizard";

export const metadata: Metadata = { title: "Free AI visibility scan" };

export default function ScanStart() {
  return (
    <Suspense>
      <Onboarding />
    </Suspense>
  );
}
