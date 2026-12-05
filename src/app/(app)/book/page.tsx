import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader } from "@/components/app/brand-header";
import { BookingFlow } from "./booking-flow";

export const metadata: Metadata = {
  title: "Book a strategy call",
  description: "Book a free 30-minute strategy call with the Visibloom team about getting more customers from Google and AI search.",
  alternates: { canonical: "/book" },
};

export default function BookPage() {
  return (
    <div className="min-h-dvh">
      <BrandHeader
        right={
          <Link href="/free-ai-audit" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
            Free AI audit
          </Link>
        }
      />
      <main className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-accent/10 blur-3xl" />
        <div className="relative mx-auto max-w-[1040px] px-5 py-10 sm:py-16">
          <BookingFlow />
          <p className="mt-6 text-center text-sm text-muted">
            90-Day Money-Back Guarantee. Eligible customers are protected, subject to our{" "}
            <a href="/refund-policy" className="underline">
              refund policy
            </a>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
