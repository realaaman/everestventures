import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-[420px]">
        <Link href="/" className="font-display text-xl font-bold tracking-tight">
          Visibloom<span className="text-accent">.</span>
        </Link>
        <div className="mt-6 rounded-card border border-line bg-card p-7 shadow-[0_20px_50px_-30px_rgba(21,19,15,.35)]">
          <h1 className="text-[28px] leading-tight font-bold">Sign in or create your account</h1>
          <p className="mt-2 text-[15px] text-muted">
            We&rsquo;ll email you a sign-in link. No password needed.
          </p>
          {isSupabaseConfigured ? (
            <Suspense>
              <LoginForm />
            </Suspense>
          ) : (
            <p className="mt-6 rounded-xl bg-cream2 p-4 text-sm text-muted">
              Sign-in isn&rsquo;t connected yet. Add the Supabase keys to <code>.env.local</code>{" "}
              (see <code>.env.example</code>) and restart the server.
            </p>
          )}
        </div>
        <p className="mt-5 text-center text-[13px] text-faint">
          By continuing you agree to our Terms and Privacy Policy.
        </p>
      </div>
    </main>
  );
}
