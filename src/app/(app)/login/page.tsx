import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/app/logo";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./login-form";
import { PromoPanel } from "./promo-panel";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,46%)_minmax(0,1fr)]">
      <main className="flex flex-col bg-cream2 px-6 py-7 sm:px-12 xl:px-20">
        <Link href="/" aria-label="Visibloom home" className="w-fit">
          <Logo size="sm" />
        </Link>
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-[clamp(32px,4vw,44px)] leading-[1.04] font-bold tracking-[-.02em]">Let&rsquo;s get you found</h1>
          <p className="mt-3 text-[17px] leading-relaxed text-muted">
            Sign in or create your free account. No password: we&rsquo;ll email you a link.
          </p>
          {isSupabaseConfigured ? (
            <Suspense>
              <LoginForm />
            </Suspense>
          ) : (
            <p className="mt-6 rounded-xl bg-cream p-4 text-sm text-muted">
              Sign-in isn&rsquo;t connected yet. Add the Supabase keys to <code>.env.local</code> (see <code>.env.example</code>) and restart the server.
            </p>
          )}
          <p className="mt-8 text-sm text-muted">
            Just curious?{" "}
            <Link href="/scan" className="font-semibold text-accent hover:underline">
              Run a free scan first →
            </Link>
          </p>
        </div>
        <footer className="mx-auto flex w-full max-w-[440px] flex-wrap gap-x-5 gap-y-1 text-[13px] text-faint">
          <Link href="/#faq" className="hover:text-ink">Help</Link>
          <span>By continuing you agree to our <Link href="/terms" className="underline hover:text-ink">Terms</Link> and <Link href="/privacy" className="underline hover:text-ink">Privacy Policy</Link>.</span>
          <span>© Visibloom</span>
        </footer>
      </main>
      <aside className="hidden lg:block">
        <PromoPanel />
      </aside>
    </div>
  );
}
