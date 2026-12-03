import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/app/logo";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default function UnsubscribePage({ searchParams }: { searchParams: Promise<{ l?: string; s?: string; done?: string }> }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-[440px] text-center">
        <Logo className="justify-center" />
        <div className="mt-6 rounded-card border border-line bg-card p-7 shadow-[0_20px_50px_-30px_rgba(21,19,15,.35)]">
          <Suspense>
            <Body searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function Body({ searchParams }: { searchParams: Promise<{ l?: string; s?: string; done?: string }> }) {
  const { l, s, done } = await searchParams;
  if (done) {
    return (
      <>
        <h1 className="text-2xl font-bold">You&rsquo;re unsubscribed</h1>
        <p className="mt-2 text-muted">You won&rsquo;t get tips or updates from us anymore. Your report link still works.</p>
      </>
    );
  }
  return (
    <form action="/api/email/unsubscribe" method="post">
      <input type="hidden" name="l" value={l ?? ""} />
      <input type="hidden" name="s" value={s ?? ""} />
      <h1 className="text-2xl font-bold">Unsubscribe from Visibloom tips?</h1>
      <p className="mt-2 text-muted">You&rsquo;ll stop getting tips and updates. Your report link keeps working.</p>
      <button className="mt-5 inline-flex h-12 items-center rounded-full bg-black px-6 font-semibold text-white hover:bg-accent">Unsubscribe</button>
    </form>
  );
}
