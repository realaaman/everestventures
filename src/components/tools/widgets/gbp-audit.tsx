"use client";

import { useState } from "react";
import { Err, Field, Results, Run, Tone, field, post } from "./kit";

// Google Business Profile audit and NAP consistency check. One engine; the NAP
// page leads with the website-vs-Google comparison.

type Match = { placeId: string; name: string; address: string; category?: string };
type Check = { id: string; label: string; ok: boolean | null; weight: number; detail: string };
type Nap = {
  website: string;
  reachable: boolean;
  name: { google: string; site: string | null; ok: boolean | null };
  phone: { google: string | null; site: string[]; ok: boolean | null };
  address: { google: string | null; ok: boolean | null; note: string };
  schema: boolean;
};
type Out = { name: string; address: string; category: string | null; mapsUrl: string | null; rating: number | null; count: number; score: number; checks: Check[]; nap: Nap | null };

export function GbpAudit({ mode = "audit" }: { mode?: "audit" | "nap" }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [out, setOut] = useState<Out | null>(null);

  async function search() {
    setErr("");
    setOut(null);
    if (q.trim().length < 3) return setErr("Enter your business name and city.");
    setBusy(true);
    try {
      const res = await fetch(`/api/business/search?q=${encodeURIComponent(q.trim())}`);
      const d = (await res.json()) as { matches?: Match[]; sample?: boolean; error?: string };
      if (!res.ok || d.error) throw new Error(d.error ?? "Search is unavailable right now.");
      if (d.sample) throw new Error("This tool isn’t available right now. Please try again later.");
      if (!d.matches?.length) throw new Error("We couldn’t find that business on Google. Try the exact name and city as on Google Maps.");
      setMatches(d.matches);
      if (d.matches.length === 1) await audit(d.matches[0].placeId);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function audit(placeId: string) {
    setErr("");
    setBusy(true);
    try {
      setOut(await post<Out>("/api/tools/gbp", { placeId }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        search();
      }}
      className="mt-5 grid gap-4"
    >
      <Field name="Your business on Google" hint="Business name and city, exactly as on Google Maps.">
        <input className={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Northside Dental Austin" maxLength={200} />
      </Field>
      <Err>{err}</Err>
      <Run busy={busy} busyText={matches && !out ? "Checking the listing…" : "Searching…"}>
        {mode === "nap" ? "Check my NAP" : "Audit my profile"}
      </Run>
      {matches && matches.length > 1 && !out && (
        <div className="grid gap-2">
          <p className="text-sm font-semibold">Which one is yours?</p>
          {matches.map((m) => (
            <button key={m.placeId} type="button" disabled={busy} onClick={() => audit(m.placeId)} className="rounded-2xl border border-black/10 bg-cream2 px-4 py-3 text-left transition hover:border-accent disabled:opacity-60">
              <span className="block text-sm font-semibold">{m.name}</span>
              <span className="block text-xs text-muted">{m.address}</span>
            </button>
          ))}
        </div>
      )}
      <p className="text-center text-xs text-muted">Reads your public Google listing and website. Changes nothing.</p>
      {out && <AuditResults o={out} mode={mode} />}
    </form>
  );
}

const icon = (ok: boolean | null) => (ok === true ? "✓" : ok === null ? "!" : "✕");
const iconCls = (ok: boolean | null) => (ok === true ? "bg-good" : ok === null ? "bg-warn" : "bg-bad");

function AuditResults({ o, mode }: { o: Out; mode: "audit" | "nap" }) {
  const grade = o.score >= 85 ? "Strong" : o.score >= 65 ? "Good, with gaps" : o.score >= 45 ? "Needs work" : "Weak";
  const fixes = o.checks.filter((c) => c.ok !== true).sort((a, b) => b.weight - a.weight);
  const napBlock = <NapTable nap={o.nap} />;

  return (
    <Results
      title={mode === "nap" ? `NAP check for ${o.name}` : `${o.name} scores ${o.score}: ${grade}`}
      sub={`${o.category ? `${o.category} · ` : ""}${o.address}`}
      actions={
        o.mapsUrl && (
          <a href={o.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
            Open on Google Maps ↗
          </a>
        )
      }
    >
      {mode === "nap" && napBlock}
      <div className={`grid gap-6 lg:grid-cols-[260px_1fr] ${mode === "nap" ? "mt-10" : ""}`}>
        <div className="rounded-[24px] bg-cream2 p-6 text-center">
          <p className="text-sm font-semibold text-muted">Profile score</p>
          <p className={`mt-2 font-display text-[64px] leading-none font-bold ${o.score >= 85 ? "text-good" : o.score >= 45 ? "text-warn" : "text-bad"}`}>{o.score}</p>
          <p className="mt-1 text-sm font-semibold">{grade}</p>
          <p className="mt-4 text-sm text-muted">
            {o.rating !== null ? `${o.rating.toFixed(1)}★ · ` : ""}
            {o.count.toLocaleString()} reviews
          </p>
        </div>
        <ul className="grid gap-2">
          {o.checks.map((c) => (
            <li key={c.id} className="flex gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3">
              <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${iconCls(c.ok)}`}>{icon(c.ok)}</span>
              <span>
                <span className="block font-semibold">{c.label}</span>
                <span className="block text-sm text-muted">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      {mode === "audit" && <div className="mt-10">{napBlock}</div>}
      {fixes.length > 0 && (
        <div className="mt-10 rounded-[24px] bg-cream2 p-6">
          <p className="font-display text-xl font-bold">Fix first</p>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-[15px]">
            {fixes.slice(0, 5).map((c) => (
              <li key={c.id}>
                <strong>{c.label}:</strong> {c.detail}
              </li>
            ))}
          </ol>
        </div>
      )}
      <p className="mt-6 text-sm text-muted">
        We can only check what Google shares publicly. Your description, posts, Q&amp;A, services list and review replies can’t be read from outside, so check those in your Business Profile too. Need a description? Try the{" "}
        <a href="/google-business-profile-description-generator" className="font-semibold text-accent hover:underline">
          GBP description generator
        </a>
        .
      </p>
    </Results>
  );
}

function NapTable({ nap }: { nap: Nap | null }) {
  if (!nap)
    return (
      <div className="rounded-[24px] border border-black/10 bg-white p-6">
        <p className="font-display text-xl font-bold">Website vs Google</p>
        <p className="mt-2 text-[15px] text-muted">There’s no website on this listing, so we couldn’t compare. Add your website to your Business Profile, and make sure it shows the same name, address and phone.</p>
      </div>
    );
  const rows: [string, string | null, string, boolean | null][] = [
    ["Name", nap.name.google, nap.name.site ?? (nap.name.ok ? "Found on the site" : "Not found"), nap.name.ok],
    ["Address", nap.address.google, nap.address.note, nap.address.ok],
    ["Phone", nap.phone.google, nap.phone.site.length ? nap.phone.site.map(fmt).join(", ") : "No phone number found", nap.phone.ok],
  ];
  return (
    <div className="overflow-hidden rounded-[24px] border border-black/10 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 px-5 py-4">
        <p className="font-display text-xl font-bold">Website vs Google (NAP)</p>
        <span className="text-sm text-muted">{nap.website}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead className="bg-cream2 text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-5 py-3"> </th>
              <th className="px-5 py-3">On Google</th>
              <th className="px-5 py-3">On your website</th>
              <th className="px-5 py-3">Match</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, g, s, ok]) => (
              <tr key={k} className="border-t border-black/5 align-top">
                <td className="px-5 py-3 font-semibold">{k}</td>
                <td className="px-5 py-3">{g ?? "—"}</td>
                <td className="px-5 py-3 text-muted">{s}</td>
                <td className="px-5 py-3">
                  <Tone tone={ok === true ? "good" : ok === null ? "neutral" : "bad"}>{ok === true ? "Match" : ok === null ? "Can’t tell" : "Mismatch"}</Tone>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-black/5 px-5 py-3 text-sm text-muted">
        {nap.schema ? "Your site also has business markup (schema.org) with your details. Make sure it matches too." : (
          <>
            Your site has no business markup with your name, address and phone. Add it with the{" "}
            <a href="/schema-markup-generator" className="font-semibold text-accent hover:underline">
              schema markup generator
            </a>
            .
          </>
        )}
      </p>
    </div>
  );
}

function fmt(d: string) {
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d;
}
