import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandHeader } from "@/components/app/brand-header";
import { isSupabaseConfigured } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { ScanResults } from "./scan-results";

export const metadata: Metadata = { title: "Your AI visibility report", robots: { index: false } };

export default function ScanPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] bg-[radial-gradient(70%_60%_at_72%_22%,rgba(255,170,110,.38),rgba(239,235,227,0)_70%)]" />
      <BrandHeader />
      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<div className="h-56 animate-pulse rounded-card bg-card" />}>
          <Results params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Results({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let signedIn = false;
  if (isSupabaseConfigured) {
    const { data } = await (await supabaseServer()).auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
  }
  return <ScanResults token={token} signedIn={signedIn} />;
}
