"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Live chat console: conversations waiting for a person, the thread, and the team's availability switch.

type Conv = { id: string; email: string | null; status: "bot" | "waiting" | "live" | "closed"; updated_at: string };
type Msg = { id: number; role: "visitor" | "bloom" | "staff"; text: string; created_at: string };
const LABEL = { waiting: "Waiting for you", live: "Live with a person", bot: "Bloom is answering" } as const;

export function BloomConsole() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [online, setOnline] = useState(false);
  const [manual, setManual] = useState<boolean | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [thread, setThread] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/team/bloom", { cache: "no-store" });
    if (!r.ok) return setErr("Your team access couldn't be confirmed. Sign in with an admin email.");
    const d = await r.json();
    setConvs(d.conversations ?? []);
    setOnline(!!d.online);
    setManual(d.manual ?? null);
  }, []);

  // Conversation list every 4 seconds.
  useEffect(() => {
    const first = setTimeout(() => {
      refresh();
    }, 0);
    const t = setInterval(refresh, 4000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh]);

  // Open thread: load all messages, then poll for new ones.
  useEffect(() => {
    if (!active) return;
    let last = 0;
    const load = async () => {
      const r = await fetch(`/api/team/bloom?id=${active}&after=${last}`, { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      if (d.messages?.length) {
        last = d.messages[d.messages.length - 1].id;
        setThread((t) => [...t, ...d.messages]);
      }
    };
    const first = setTimeout(() => {
      setThread([]);
      load();
    }, 0);
    const t = setInterval(load, 3000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [active]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread]);

  const post = async (body: Record<string, unknown>) => {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/team/bloom", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) setErr(d.error ?? "Something went wrong.");
    return d;
  };

  const reply = async () => {
    if (!active || !draft.trim()) return;
    const d = await post({ action: "reply", conversationId: active, text: draft });
    if (d.ok) {
      setDraft("");
      setThread((t) => [...t, d.message]);
      refresh();
    }
  };

  const setAvail = async (v: boolean | null) => {
    await post({ action: "availability", online: v });
    refresh();
  };

  const current = convs.find((c) => c.id === active);

  return (
    <main className="mx-auto max-w-[1180px] px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">Team</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Bloom live chat</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">Team status:</span>
          {(
            [
              [true, "Online"],
              [false, "Offline"],
              [null, "Automatic (business hours)"],
            ] as const
          ).map(([v, label]) => (
            <button key={label} onClick={() => setAvail(v)} disabled={busy} className={`h-9 rounded-full px-4 font-semibold ${manual === v ? "bg-black text-white" : "bg-white hover:text-accent"}`}>
              {label}
            </button>
          ))}
          <span className={`ml-2 rounded-full px-3 py-1 text-xs font-bold ${online ? "bg-[#E4F4EA] text-good" : "bg-cream2 text-muted"}`}>{online ? "Team online" : "Team away"}</span>
        </div>
      </div>
      {err && <p role="alert" className="mt-4 rounded-xl bg-[#FBE7E4] px-4 py-2.5 text-sm text-bad">{err}</p>}

      <div className="mt-6 grid gap-4 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-[20px] bg-white p-3 shadow-sm">
          {convs.length === 0 && <p className="p-4 text-sm text-muted">No open chats right now.</p>}
          <ul className="grid gap-1">
            {convs.map((c) => (
              <li key={c.id}>
                <button onClick={() => setActive(c.id)} className={`w-full rounded-xl p-3 text-left ${active === c.id ? "bg-cream2" : "hover:bg-cream2/60"}`}>
                  <span className="block text-sm font-semibold">{c.email || "Visitor (no email)"}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {LABEL[c.status as keyof typeof LABEL] ?? c.status} · {new Date(c.updated_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="flex min-h-[520px] flex-col rounded-[20px] bg-white shadow-sm">
          {!active ? (
            <p className="m-auto p-6 text-sm text-muted">Pick a chat on the left.</p>
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 p-4">
                <p className="text-sm font-semibold">{current?.email || "Visitor (no email)"} · {LABEL[current?.status as keyof typeof LABEL] ?? ""}</p>
                <div className="flex gap-2">
                  <button onClick={() => post({ action: "handback", conversationId: active }).then(refresh)} disabled={busy} className="h-8 rounded-full border border-black/10 px-3 text-xs font-semibold hover:text-accent">Hand back to Bloom</button>
                  <button onClick={() => post({ action: "close", conversationId: active }).then(() => { setActive(null); refresh(); })} disabled={busy} className="h-8 rounded-full border border-black/10 px-3 text-xs font-semibold text-bad">Close chat</button>
                </div>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {thread.map((m) => (
                  <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "visitor" ? "bg-cream2" : m.role === "staff" ? "ml-auto bg-black text-white" : "bg-accent/10"}`}>
                    <p className="mb-1 text-[11px] font-bold tracking-wide uppercase opacity-60">{m.role === "visitor" ? "Visitor" : m.role === "staff" ? "You (team)" : "Bloom"}</p>
                    {m.text}
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); reply(); }} className="flex gap-2 border-t border-black/5 p-4">
                <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} placeholder="Type a reply to the visitor…" className="flex-1 rounded-xl border border-black/10 bg-cream2 px-3 py-2 text-sm outline-none focus:border-accent" />
                <button type="submit" disabled={busy || !draft.trim()} className="h-10 self-end rounded-full bg-accent px-5 text-sm font-semibold text-white disabled:opacity-50">Send</button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
