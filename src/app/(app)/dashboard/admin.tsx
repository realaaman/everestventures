"use client";

import { useEffect, useState } from "react";
import { ENGINE_LABELS, type EngineId } from "@/lib/scan/types";
import { PricingEditor } from "./pricing-editor";
import { BloomInbox } from "./bloom-inbox";
import { card } from "./executive";

type User = { id: string; email: string; createdAt: string; lastSignIn: string | null; orgId: string | null; credits: number; locations: { name: string; plan: string }[] };
type Diag = { sample: boolean; engines: { engine: EngineId; ok: boolean; ms: number; model?: string; sample?: string; error?: string }[]; places: { ok: boolean; error?: string; found?: number } };

const post = (url: string, body: unknown) =>
  fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json() as Promise<{ error?: string; balance?: number }>);

export function AdminView() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("100");
  const [plan, setPlan] = useState("pro");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [diag, setDiag] = useState<Diag | null>(null);

  const load = () => fetch("/api/admin/users").then((r) => r.json()).then((d: { users?: User[]; error?: string }) => (d.users ? setUsers(d.users) : setMsg({ ok: false, text: d.error ?? "Couldn't load users." })));
  useEffect(() => {
    load();
  }, []);

  const send = async () => {
    setBusy("credits");
    const r = await post("/api/admin/credits", { email, amount: Number(amount) });
    setBusy(null);
    setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: `Sent ${amount} credits to ${email}. Their balance: ${r.balance?.toLocaleString()}.` });
    if (!r.error) load();
  };
  const comp = async () => {
    setBusy("plan");
    const r = await post("/api/admin/plan", { email, plan });
    setBusy(null);
    setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: plan === "free" ? `${email} is back on Free.` : `${email} now has ${plan.charAt(0).toUpperCase() + plan.slice(1)} (no charge).` });
    if (!r.error) load();
  };
  const runDiag = async () => {
    setBusy("diag");
    setDiag(null);
    const d = (await fetch("/api/admin/diagnostics").then((r) => r.json()).catch(() => null)) as Diag | null;
    setBusy(null);
    setDiag(d);
  };

  const shown = (users ?? []).filter((u) => !q || u.email.toLowerCase().includes(q.toLowerCase()) || u.locations.some((l) => l.name.toLowerCase().includes(q.toLowerCase())));
  const field = "h-11 rounded-xl border border-line bg-white px-3.5 text-sm outline-none focus:ring-2 focus:ring-accent/20";

  return (
    <div className="space-y-5">
      <BloomInbox />
      <PricingEditor />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${card} p-6`}>
          <h2 className="font-display text-lg font-bold">Send credits or a plan</h2>
          <p className="text-sm text-muted">Let someone try Visibloom. Credits show as a gift in their history; a comped plan works like a paid one, with no card.</p>
          <input className={`${field} mt-4 w-full`} placeholder="their@email.com" value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
          <div className="mt-3 flex flex-wrap gap-2">
            <input className={`${field} w-28`} value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d-]/g, ""))} inputMode="numeric" />
            <button onClick={send} disabled={!email || !amount || !!busy} className="h-11 rounded-xl bg-accent px-4 text-sm font-bold text-white disabled:opacity-50">{busy === "credits" ? "Sending…" : "Send credits"}</button>
            <span className="mx-1 self-center text-muted">or</span>
            <select className={field} value={plan} onChange={(e) => setPlan(e.target.value)}>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="growth">Growth</option>
              <option value="agency">Agency (legacy, Growth limits)</option>
              <option value="free">Back to Free</option>
            </select>
            <button onClick={comp} disabled={!email || !!busy} className="h-11 rounded-xl bg-ink px-4 text-sm font-bold text-white disabled:opacity-50">{busy === "plan" ? "Saving…" : "Set plan"}</button>
          </div>
          {msg && <p className={`mt-3 text-sm font-medium ${msg.ok ? "text-good" : "text-bad"}`}>{msg.text}</p>}
        </section>

        <section className={`${card} p-6`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Engine health</h2>
              <p className="text-sm text-muted">Asks every AI one question and Google one search, and shows the exact error if one fails.</p>
            </div>
            <button onClick={runDiag} disabled={!!busy} className="h-10 shrink-0 rounded-full bg-ink px-4 text-sm font-bold text-white disabled:opacity-50">{busy === "diag" ? "Testing… (up to 90s)" : "Run check"}</button>
          </div>
          {diag && (
            <ul className="mt-4 space-y-2 text-sm">
              {diag.engines.map((e) => (
                <li key={e.engine} className="rounded-xl border border-line p-3">
                  <p className="flex items-center gap-2 font-semibold">
                    <span className={`size-2.5 rounded-full ${e.ok ? "bg-good" : "bg-bad"}`} /> {ENGINE_LABELS[e.engine]}
                    <span className="ml-auto text-xs font-normal text-muted">{(e.ms / 1000).toFixed(1)}s {e.model}</span>
                  </p>
                  {e.error && <p className="mt-1 break-words font-mono text-xs text-bad">{e.error}</p>}
                </li>
              ))}
              <li className="rounded-xl border border-line p-3">
                <p className="flex items-center gap-2 font-semibold"><span className={`size-2.5 rounded-full ${diag.places.ok ? "bg-good" : "bg-bad"}`} /> Google Places</p>
                {diag.places.error && <p className="mt-1 break-words font-mono text-xs text-bad">{diag.places.error}</p>}
              </li>
            </ul>
          )}
        </section>
      </div>

      <section className={`${card} p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">Accounts {users && <span className="text-muted">· {users.length}</span>}</h2>
          <input className={`${field} w-full sm:w-72`} placeholder="Search email or business" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {!users ? (
          <p className="mt-4 text-sm text-muted">Loading…</p>
        ) : (
          <div className="-mx-2 mt-4 overflow-x-auto px-2">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-[11px] font-bold tracking-wider text-muted uppercase">
                  <th className="py-2">Email</th>
                  <th className="py-2">Businesses</th>
                  <th className="py-2 text-right">Credits</th>
                  <th className="py-2 text-right">Joined</th>
                  <th className="py-2 text-right">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u.id} className="border-t border-line/70 align-top">
                    <td className="py-2.5"><button onClick={() => setEmail(u.email)} className="font-semibold hover:text-accent" title="Use this email">{u.email}</button></td>
                    <td className="py-2.5">
                      {u.locations.length ? u.locations.map((l) => (
                        <span key={l.name} className="mr-1.5 mb-1 inline-flex items-center gap-1 rounded-full bg-cream2 px-2 py-0.5 text-xs">
                          {l.name} {l.plan !== "free" && <b className="text-accent capitalize">{l.plan}</b>}
                        </span>
                      )) : <span className="text-muted">—</span>}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{u.credits.toLocaleString()}</td>
                    <td className="py-2.5 text-right text-muted">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="py-2.5 text-right text-muted">{u.lastSignIn ? new Date(u.lastSignIn).toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
