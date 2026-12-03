"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Match = { placeId: string; name: string; address: string; category?: string };
type SiteBusiness = { name: string; category: string; city: string; region: string; reachable: boolean };

export function FindBusiness() {
  const router = useRouter();
  const initial = useSearchParams().get("q") ?? "";
  const [q, setQ] = useState(initial);
  const [matches, setMatches] = useState<Match[]>([]);
  const [website, setWebsite] = useState<string | undefined>();
  const [siteBiz, setSiteBiz] = useState<SiteBusiness | null>(null);
  const [sample, setSample] = useState(false);
  const [searching, setSearching] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return;
    const id = ++seq.current;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/business/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (id !== seq.current) return;
        if (!res.ok) throw new Error(data.error);
        setMatches(data.matches ?? []);
        setWebsite(data.website);
        setSiteBiz(data.siteBusiness ?? null);
        setSample(Boolean(data.sample));
        setError(null);
      } catch (e) {
        if (id === seq.current) setError(e instanceof Error ? e.message : "Search failed");
      } finally {
        if (id === seq.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  async function start(m: Match | null, site?: SiteBusiness) {
    setStarting(m?.placeId ?? "website");
    setError(null);
    try {
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(m ? { placeId: m.placeId, website } : { website, name: site?.name, description: site?.category, city: site?.city ?? "", region: site?.region ?? "" }),
      });
      const data = await res.json();
      if (res.status === 402 && data.needCredits) return router.push("/dashboard?view=billing");
      if (!res.ok) throw new Error(data.error);
      router.push(`/scan/${data.token}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start the scan");
      setStarting(null);
    }
  }

  // Too short to search: show nothing (derived, not stored).
  const shown = q.trim().length < 2 ? [] : matches;

  return (
    <div className="mt-8">
      <label htmlFor="biz" className="text-sm font-semibold">
        Your business name, Google Maps link or website
      </label>
      <div className="relative mt-2">
        <input
          id="biz"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Austin Dental Studio, or austindentalstudio.com"
          autoComplete="off"
          className="h-14 w-full rounded-2xl border border-line bg-white px-5 pr-12 text-base shadow-[0_10px_30px_-20px_rgba(21,19,15,.4)] outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        {searching && (
          <span className="absolute top-1/2 right-4 size-5 -translate-y-1/2 animate-spin rounded-full border-2 border-line border-t-accent" aria-label="Searching" />
        )}
      </div>

      {sample && shown.length > 0 && (
        <p className="mt-3 rounded-xl bg-lilac/60 px-4 py-2.5 text-sm">
          Demo mode: Google search isn&rsquo;t connected yet, so this shows a sample business.
        </p>
      )}

      <ul className="mt-4 space-y-2" aria-live="polite">
        {shown.map((m) => (
          <li key={m.placeId}>
            <button
              onClick={() => start(m)}
              disabled={Boolean(starting)}
              className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-card p-4 text-left transition hover:border-accent hover:shadow-[0_14px_30px_-22px_rgba(242,100,30,.7)] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cream2 font-display font-bold text-accent">
                {m.name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{m.name}</span>
                <span className="block truncate text-sm text-muted">
                  {m.category ? `${m.category} · ` : ""}
                  {m.address}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-black px-4 py-2 text-sm font-semibold text-[#FBF7F0] group-hover:bg-accent">
                {starting === m.placeId ? "Starting…" : "Scan"}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {website && siteBiz && q.trim().length >= 2 && (
        <WebsiteOnly
          key={website}
          website={website}
          initial={siteBiz}
          hasMatches={shown.length > 0}
          starting={starting === "website"}
          disabled={Boolean(starting)}
          onStart={(b) => start(null, b)}
        />
      )}

      {!searching && q.trim().length >= 2 && shown.length === 0 && !website && !error && (
        <p className="mt-4 text-sm text-muted">No matching businesses. Try the name and city, e.g. &ldquo;Joe&rsquo;s Pizza Austin&rdquo;.</p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-bad/10 p-3 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function WebsiteOnly({
  website, initial, hasMatches, starting, disabled, onStart,
}: {
  website: string;
  initial: SiteBusiness;
  hasMatches: boolean;
  starting: boolean;
  disabled: boolean;
  onStart: (b: SiteBusiness) => void;
}) {
  const [b, setB] = useState(initial);
  const host = website.replace(/^https?:\/\/(www\.)?/, "");
  const ready = b.name.trim().length > 0 && b.category.trim().length > 2;
  const field = "w-full rounded-2xl border border-line bg-white px-4 text-[16px] outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent/15";
  const label = "mb-1.5 block text-sm font-semibold text-ink";
  return (
    <form
      className="mt-5 rounded-[24px] border border-line bg-card p-5 shadow-[0_24px_60px_-40px_rgba(21,19,15,.35)] sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onStart(b);
      }}
    >
      <p className="font-display text-xl font-bold">{hasMatches ? "Not on the list? Scan from your website" : `Scan ${host}`}</p>
      <p className="mt-1.5 text-[15px] text-muted">
        {initial.reachable
          ? hasMatches
            ? "Pick your Google listing above for the most complete report, or scan using your website alone."
            : "No Google listing found for this website, so we'll read your site and ask AI the questions your customers ask. Tell us what you do in your own words."
          : "We couldn't open this website right now. Fill in your details and we'll still ask AI about you."}
      </p>

      <div className="mt-6 space-y-5">
        <label className="block">
          <span className={label}>Business name</span>
          <input className={`${field} h-13 py-3`} value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} placeholder="e.g. The Residential Address" required maxLength={120} />
        </label>

        <label className="block">
          <span className={label}>What do you do, and for whom?</span>
          <textarea
            className={`${field} min-h-[120px] resize-y py-3 leading-relaxed`}
            value={b.category}
            onChange={(e) => setB({ ...b, category: e.target.value })}
            placeholder="e.g. We give non-US residents a real US residential address with a utility bill in their name, so they can open US bank accounts."
            maxLength={600}
            rows={4}
          />
          <span className="mt-1.5 flex justify-between text-xs text-muted">
            <span>We turn this into the questions your customers ask ChatGPT, Gemini and Perplexity.</span>
            <span className="tabular-nums">{b.category.length}/600</span>
          </span>
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={label}>City <span className="font-normal text-muted">(optional)</span></span>
            <input className={`${field} h-13 py-3`} value={b.city} onChange={(e) => setB({ ...b, city: e.target.value })} placeholder="Leave empty if you serve everyone online" maxLength={80} />
          </label>
          <label className="block">
            <span className={label}>State or country <span className="font-normal text-muted">(optional)</span></span>
            <input className={`${field} h-13 py-3`} value={b.region} onChange={(e) => setB({ ...b, region: e.target.value })} placeholder="e.g. TX" maxLength={40} />
          </label>
        </div>
      </div>

      <button
        disabled={!ready || disabled}
        className="mt-7 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-accent px-8 text-base font-bold text-white shadow-[0_14px_30px_-14px_rgba(242,100,30,.9)] transition hover:bg-accent2 disabled:opacity-50 sm:w-auto"
      >
        {starting ? "Starting your scan…" : "Scan my business"}
      </button>
      {!ready && b.name.trim() && <p className="mt-3 text-sm text-muted">Add a sentence about what you do to start.</p>}
    </form>
  );
}
