"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { card } from "./executive";

type Conv = { id: string; email: string | null; status: "bot" | "waiting" | "live" | "closed"; updated_at: string };

const LABEL: Record<Conv["status"], string> = {
  waiting: "Waiting for you",
  live: "Live with a person",
  bot: "Bloom is answering",
  closed: "Closed",
};

/** Admin: the Bloom chats still open, so the team can see who is waiting without leaving the dashboard. */
export function BloomInbox() {
  const [expanded, setExpanded] = useState(false);
  const [convs, setConvs] = useState<Conv[] | null>(null);
  const [err, setErr] = useState("");

  // Load only when opened, and refresh while it stays open.
  useEffect(() => {
    if (!expanded) return;
    const load = () =>
      fetch("/api/team/bloom", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { conversations?: Conv[]; error?: string }) => (d.conversations ? (setConvs(d.conversations), setErr("")) : setErr(d.error ?? "Couldn’t load chats.")))
        .catch(() => setErr("Couldn’t load chats."));
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [expanded]);

  return (
    <section className={`${card} p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold">Bloom messages</h2>
          <p className="mt-1 text-sm text-muted">Chats that asked for a person. Reply in the team console.</p>
        </div>
        <div className="flex items-center gap-2">
          {expanded && (
            <Link href="/team/bloom" className="h-10 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-accent2">
              Open console
            </Link>
          )}
          <button onClick={() => setExpanded((e) => !e)} className="h-10 rounded-xl border border-line px-4 text-sm font-semibold transition hover:border-ink">
            {expanded ? "Close" : "Open messages"}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-5">
          {err && <p className="text-sm text-bad">{err}</p>}
          {!err && convs === null && <p className="text-sm text-muted">Loading…</p>}
          {convs?.length === 0 && <p className="text-sm text-muted">No open chats right now.</p>}
          {convs && convs.length > 0 && (
            <ul className="divide-y divide-line">
              {convs.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{c.email || "No email given"}</p>
                    <p className="text-xs text-muted">
                      {LABEL[c.status]} · {new Date(c.updated_at).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" })} CT
                    </p>
                  </div>
                  <Link href="/team/bloom" className="text-sm font-semibold text-accent hover:underline">
                    Reply
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
