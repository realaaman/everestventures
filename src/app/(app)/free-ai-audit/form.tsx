"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { COUNTRIES } from "@/lib/audit/countries";

const field = "mt-1.5 h-12 w-full rounded-2xl border border-black/10 bg-cream2 px-4 text-[15px] outline-none transition focus:border-accent focus:bg-white";

export function AuditForm({ cta = "Run my free audit", source = "free-audit" }: { cta?: string; source?: string }) {
  const router = useRouter();
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("United States");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ website, email, country, consent, source }) });
      const data = (await res.json().catch(() => ({}))) as { next?: string; error?: string };
      if (!res.ok || !data.next) throw new Error(data.error ?? "Something went wrong. Please try again.");
      router.push(data.next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-6 grid gap-5">
      <label className="text-sm font-semibold">
        Website
        <input value={website} onChange={(e) => setWebsite(e.target.value)} required inputMode="url" autoComplete="url" placeholder="yourbusiness.com" className={field} />
      </label>
      <label className="text-sm font-semibold">
        Email
        <input value={email} onChange={(e) => setEmail(e.target.value)} required type="email" autoComplete="email" placeholder="you@yourbusiness.com" className={field} />
      </label>
      <label className="text-sm font-semibold">
        Where are your customers?
        <select value={country} onChange={(e) => setCountry(e.target.value)} className={`${field} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236C695F%22 stroke-width=%223%22><path d=%22M6 9l6 6 6-6%22/></svg>')] bg-[right_16px_center] bg-no-repeat`}>
          {COUNTRIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[#D4500F]" />
        Also send me tips to improve my AI visibility. Unsubscribe anytime.
      </label>
      <button disabled={busy} className="h-13 rounded-full bg-accent py-3.5 text-[15px] font-semibold text-white transition hover:bg-accent2 disabled:opacity-60">
        {busy ? "Starting…" : cta}
      </button>
      {error && <p className="text-sm text-bad">{error}</p>}
      <p className="text-xs leading-relaxed text-muted">
        Free, no card. Up to 3 free audits a day; if this business was audited recently, we show you that report. We use your email to send your report; tips only if you tick the box. See our{" "}
        <a href="/privacy" className="underline">
          privacy policy
        </a>
        .
      </p>
    </form>
  );
}
