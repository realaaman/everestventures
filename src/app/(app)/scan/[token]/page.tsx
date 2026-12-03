import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandHeader } from "@/components/app/brand-header";
import { isSupabaseConfigured } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { ScanResults } from "./scan-results";

export const metadata: Metadata = { title: "Your AI visibility report", robots: { index: false } };

export default function ScanPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <div className="min-h-dvh">
      <BrandHeader />
      <main className="mx-auto max-w-[1080px] px-5 py-8 sm:py-12">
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
