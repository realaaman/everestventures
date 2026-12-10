"use client";

import { useState } from "react";

const input = "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] outline-none transition focus:border-accent";

export function WebinarForm() {
  const [form, setForm] = useState({ name: "", email: "", business: "", city: "", business_type: "dentist" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/webinar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) })
      .then((x) => x.json() as Promise<{ ok?: boolean; error?: string }>)
      .catch((): { ok?: boolean; error?: string } => ({ error: "Couldn’t sign you up. Please try again." }));
    setBusy(false);
    if (r.ok) setDone(true);
    else setErr(r.error ?? "Couldn’t sign you up. Please try again.");
  };

  if (done)
    return (
      <div className="py-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-good/10 text-2xl text-good">✓</span>
        <p className="mt-4 font-display text-xl font-bold">You&rsquo;re registered</p>
        <p className="mt-2 text-sm text-muted">We&rsquo;ll email you the joining link and a reminder before the session.</p>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-3.5">
      <p className="font-display text-xl font-bold">Save your seat</p>
      <label className="grid gap-1.5 text-xs font-semibold text-muted">
        Your name
        <input className={input} required value={form.name} onChange={set("name")} autoComplete="name" />
      </label>
      <label className="grid gap-1.5 text-xs font-semibold text-muted">
        Email
        <input className={input} type="email" required value={form.email} onChange={set("email")} autoComplete="email" />
      </label>
      <label className="grid gap-1.5 text-xs font-semibold text-muted">
        Business name
        <input className={input} value={form.business} onChange={set("business")} />
      </label>
      <label className="grid gap-1.5 text-xs font-semibold text-muted">
        City
        <input className={input} value={form.city} onChange={set("city")} />
      </label>
      {err && <p className="text-sm font-medium text-bad">{err}</p>}
      <button disabled={busy} className="mt-1 h-12 rounded-full bg-accent font-semibold text-white shadow-[0_12px_28px_-14px_rgba(212,80,15,.9)] hover:bg-accent2 disabled:opacity-50">
        {busy ? "Signing you up…" : "Save my seat"}
      </button>
      <p className="text-center text-xs text-muted">Free. We only use your details to run the session.</p>
    </form>
  );
}
