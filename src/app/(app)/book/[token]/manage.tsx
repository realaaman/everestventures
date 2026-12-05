"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SlotPicker, fmtDay, fmtTime, localZone, zoneName } from "@/components/booking/slot-picker";

type B = { name: string; email: string; starts_at: string; ends_at: string; status: string; meet_url: string | null; title: string; host: string };

export function ManageBooking() {
  const { token } = useParams<{ token: string }>();
  const [b, setB] = useState<B | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tz, setTz] = useState("UTC");
  const [now, setNow] = useState(0);
  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const [slots, setSlots] = useState<number[] | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's zone is only known in the browser
    setTz(localZone());
    setNow(Date.now());
    fetch(`/api/book/${token}`)
      .then((r) => r.json())
      .then((d: B & { error?: string }) => (d.error ? setErr(d.error) : setB(d)))
      .catch(() => setErr("We couldn’t load this booking."));
  }, [token]);

  const startMove = () => {
    setMode("move");
    setMsg(null);
    fetch(`/api/book?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d: { slots?: number[]; error?: string }) => (d.slots ? setSlots(d.slots) : setErr(d.error ?? "Couldn’t load times.")));
  };
  const act = async (body: Record<string, unknown>) => {
    setBusy(true);
    setErr(null);
    const r = await fetch(`/api/book/${token}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then((x) => x.json())
      .catch(() => ({ error: "Something went wrong." }));
    setBusy(false);
    if (r.error) return setErr(r.error);
    setB((x) => (x ? { ...x, starts_at: r.starts_at, ends_at: r.ends_at, status: r.status } : x));
    setMode("view");
    setPick(null);
    setMsg(body.action === "cancel" ? "Your call is cancelled. We’ve emailed you a confirmation." : "Your call has been moved. We’ve emailed you an updated invite.");
  };

  if (err && !b) return <p className="rounded-2xl bg-white p-8 text-center text-muted">{err}</p>;
  if (!b) return <div className="h-64 animate-pulse rounded-[28px] bg-white" />;
  const start = Date.parse(b.starts_at);
  const cancelled = b.status === "cancelled";
  const past = now > 0 && start < now;

  return (
    <div className="rounded-[28px] border border-line bg-white p-7 shadow-[0_30px_80px_-40px_rgba(21,19,15,.35)] sm:p-10">
      <p className="text-xs font-bold tracking-[.18em] text-accent uppercase">{b.host}</p>
      <h1 className="mt-2 font-display text-3xl font-bold">{b.title}</h1>
      {msg && <p className="mt-4 rounded-xl bg-good/10 px-4 py-3 text-sm text-good">{msg}</p>}
      {err && <p className="mt-4 rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{err}</p>}
      <div className={`mt-6 rounded-2xl bg-cream2 p-5 ${cancelled ? "opacity-60" : ""}`}>
        <p className={`text-lg font-bold ${cancelled ? "line-through" : ""}`}>{fmtDay(start, tz)}</p>
        <p className="text-muted">
          {fmtTime(start, tz)} – {fmtTime(Date.parse(b.ends_at), tz)} · {zoneName(tz, start)}
        </p>
        {cancelled ? <p className="mt-2 text-sm font-semibold text-bad">Cancelled</p> : b.meet_url ? (
          <a href={b.meet_url} target="_blank" rel="noopener" className="mt-3 inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-bold text-white hover:bg-accent2">
            Join the call
          </a>
        ) : (
          <p className="mt-2 text-sm text-muted">We’ll email you the video link before the call.</p>
        )}
      </div>

      {cancelled ? (
        <Link href="/book" className="mt-6 inline-flex h-11 items-center rounded-full bg-accent px-6 font-bold text-white hover:bg-accent2">
          Book a new time
        </Link>
      ) : past ? null : mode === "view" ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={startMove} className="inline-flex h-11 items-center rounded-full border border-black/10 px-5 text-sm font-semibold hover:border-accent">
            Reschedule
          </button>
          <button onClick={() => setMode("cancel")} className="inline-flex h-11 items-center rounded-full px-5 text-sm font-semibold text-bad hover:bg-bad/5">
            Cancel call
          </button>
        </div>
      ) : mode === "cancel" ? (
        <div className="mt-6 rounded-2xl border border-bad/20 p-5">
          <p className="font-semibold">Cancel this call?</p>
          <div className="mt-4 flex gap-3">
            <button disabled={busy} onClick={() => act({ action: "cancel" })} className="inline-flex h-10 items-center rounded-full bg-bad px-5 text-sm font-bold text-white disabled:opacity-60">
              {busy ? "Cancelling…" : "Yes, cancel"}
            </button>
            <button onClick={() => setMode("view")} className="inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold">
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <h2 className="mb-5 font-display text-xl font-bold">Pick a new time</h2>
          {slots ? <SlotPicker slots={slots} tz={tz} value={pick} onPick={setPick} /> : <div className="h-64 animate-pulse rounded-2xl bg-cream2" />}
          <div className="mt-6 flex gap-3">
            <button disabled={!pick || busy} onClick={() => act({ action: "move", start: pick })} className="inline-flex h-11 items-center rounded-full bg-accent px-6 font-bold text-white hover:bg-accent2 disabled:opacity-50">
              {busy ? "Moving…" : pick ? `Move to ${fmtTime(pick, tz)}` : "Choose a time"}
            </button>
            <button onClick={() => setMode("view")} className="inline-flex h-11 items-center rounded-full px-5 text-sm font-semibold">
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
