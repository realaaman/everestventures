"use client";

import { useState, useTransition } from "react";
import type { Business } from "@/lib/scan/types";
import { draftReviewReply } from "./actions";

/** The business's Google reviews, each with a reply the owner can draft, edit and copy. */
export function ReviewReplies({ business, locationId, sample }: { business: Business; locationId: string; sample?: boolean }) {
  const reviews = (business.reviews ?? []).map((r, i) => ({ ...r, i })).filter((r) => r.text?.trim());
  if (!reviews.length) return null;
  const googleUrl = business.placeId ? `https://search.google.com/local/reviews?placeid=${encodeURIComponent(business.placeId)}` : null;
  return (
    <section className="rounded-[22px] border border-white/70 bg-white/80 p-6 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Reply to your reviews</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Replies show AI and customers you’re active and say what you do in your own words. We draft each one; you edit it and post it on Google. Nothing is posted for you.
          </p>
        </div>
        {googleUrl && (
          <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent">
            Open your Google reviews ↗
          </a>
        )}
      </div>
      <ul className="mt-5 grid gap-4">
        {reviews.map((r) => (
          <Review key={r.i} review={r} locationId={locationId} sample={sample} />
        ))}
      </ul>
    </section>
  );
}

function Review({ review, locationId, sample }: { review: { rating: number; text: string; author?: string; i: number }; locationId: string; sample?: boolean }) {
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const draft = () =>
    start(async () => {
      setError("");
      const res = await draftReviewReply(locationId, review.i);
      if (res.ok) setReply(res.reply);
      else setError(res.error);
    });
  const copy = async () => {
    await navigator.clipboard.writeText(reply).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <li className="rounded-2xl border border-black/5 bg-cream2 p-4">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold">{review.author || "A customer"}</span>
        <span className="text-accent" aria-label={`${review.rating} out of 5 stars`}>
          {"★".repeat(Math.round(review.rating))}
          <span className="text-black/15">{"★".repeat(5 - Math.round(review.rating))}</span>
        </span>
      </div>
      <p className="mt-1.5 line-clamp-4 text-sm text-ink/80">{review.text}</p>
      {reply ? (
        <div className="mt-3">
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={4} className="w-full rounded-xl border border-black/10 bg-white p-3 text-sm outline-none focus:border-accent" aria-label="Your reply" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={copy} className="inline-flex h-9 items-center rounded-full bg-black px-4 text-sm font-semibold text-white hover:bg-accent">
              {copied ? "Copied" : "Copy reply"}
            </button>
            <button onClick={draft} disabled={pending} className="inline-flex h-9 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent disabled:opacity-60">
              {pending ? "Writing…" : "Write another"}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={draft}
          disabled={pending || sample}
          title={sample ? "Sample businesses can't draft replies" : undefined}
          className="mt-3 inline-flex h-9 items-center rounded-full border border-black/10 bg-white px-4 text-sm font-semibold hover:border-accent disabled:opacity-60"
        >
          {pending ? "Writing…" : "Draft a reply"}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-bad">{error}</p>}
    </li>
  );
}
