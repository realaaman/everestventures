import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandHeader } from "@/components/app/brand-header";
import { FindBusiness } from "./find-business";

export const metadata: Metadata = { title: "Free AI visibility scan" };

export default function ScanStart() {
  return (
    <div className="min-h-dvh">
      <BrandHeader />
      <main className="mx-auto max-w-[760px] px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold text-accent">Free scan · No card · About a minute</p>
        <h1 className="mt-2 text-[clamp(30px,5vw,46px)] leading-[1.05] font-bold text-balance">
          Find out if AI recommends your business
        </h1>
        <p className="mt-3 max-w-[60ch] text-[17px] text-muted">
          We ask ChatGPT, Gemini, Perplexity and Google&rsquo;s AI the questions your customers ask, from your city, and
          show you who they name.
        </p>
        <Suspense>
          <FindBusiness />
        </Suspense>
      </main>
    </div>
  );
}
