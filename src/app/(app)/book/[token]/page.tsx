import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandHeader } from "@/components/app/brand-header";
import { ManageBooking } from "./manage";

export const metadata: Metadata = { title: "Your call", robots: { index: false, follow: false } };

export default function ManagePage() {
  return (
    <div className="min-h-dvh">
      <BrandHeader />
      <main className="mx-auto max-w-[880px] px-5 py-10 sm:py-16">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[28px] bg-white" />}>
          <ManageBooking />
        </Suspense>
      </main>
    </div>
  );
}
