"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; message: string };

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>(
    params.get("error")
      ? {
          kind: "error",
          message:
            "That sign-in didn’t work. Please try again." +
            (params.get("reason") ? ` (${params.get("reason")!.slice(0, 160)})` : ""),
        }
      : { kind: "idle" },
  );

  const callback = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setState({ kind: "sending" });
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callback() },
    });
    setState(error ? { kind: "error", message: error.message } : { kind: "sent", email });
  }

  async function google() {
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback() },
    });
    if (error) setState({ kind: "error", message: error.message });
  }

  if (state.kind === "sent") {
    return (
      <div className="mt-6 rounded-xl bg-cream2 p-5" role="status">
        <p className="font-semibold">Check your inbox</p>
        <p className="mt-1 text-sm text-muted">
          We sent a sign-in link to <b className="text-ink">{state.email}</b>. It expires in an hour.
        </p>
        <button className="mt-3 text-sm font-semibold text-accent underline-offset-4 hover:underline" onClick={() => setState({ kind: "idle" })}>
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      <button
        type="button"
        onClick={google}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line bg-white font-semibold transition hover:bg-cream2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
        </svg>
        Continue with Google
      </button>

      <div className="flex items-center gap-3 text-xs text-faint">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={sendLink} className="space-y-3">
        <label htmlFor="email" className="block text-sm font-semibold">Work email</label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@yourbusiness.com"
          className="h-12 w-full rounded-xl border border-line bg-white px-4 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        <button
          type="submit"
          disabled={state.kind === "sending"}
          className="h-12 w-full rounded-full bg-black font-semibold text-[#FBF7F0] transition hover:bg-ink/90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {state.kind === "sending" ? "Sending…" : "Email me a sign-in link"}
        </button>
      </form>

      {state.kind === "error" && (
        <p className="rounded-xl bg-bad/10 p-3 text-sm text-bad" role="alert">{state.message}</p>
      )}
    </div>
  );
}
