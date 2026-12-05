"use client";

import { useCallback, useEffect, useState } from "react";
import { card } from "./executive";

// Growth tools for one business: keyword research, content gaps, authority
// opportunities and Google profile optimization, with the month's allowances.

type Allow = { tier: string; trial: boolean; articles: number; prompts: number; authority: number; keywordSearches: number; keywordRows: number; contentGap: boolean; whiteLabel: boolean };
type Brand = { name: string; logo: string | null; color: string; website: string | null };
type ReportLink = { business: string; city: string | null; token: string; score: number | null; date: string | null };
type Use = { articles: number; authority: number; keywordSearches: number; prompts: number };
type Kw = { keyword: string; volume: number | null; cpc: number | null; competition: string | null; difficulty: number | null; intent: string | null };
type KwResult = { seed: string; source: "search-data" | "ai"; rows: Kw[] };
type Gap = { keyword: string; volume: number | null; difficulty: number | null; competitors: { domain: string; position: number | null }[]; yourPosition: number | null };
type GapResult = { source: "search-data" | "ai"; you: string; competitors: string[]; gaps: Gap[]; topics?: { topic: string; why: string; competitors: string[] }[] };
type Opp = { domain: string; url: string; title: string; kind: string; foundFor: string[]; why: string; how: string };
type Research = { domain: string; summary: string; accepts: string[]; contact: { emails: string[]; pages: string[] }; submitUrl: string | null; pitchAngles: string[]; notes: string };
type Outreach = { subject: string; body: string; followUp: string };
type Check = { id: string; label: string; ok: boolean | null; detail: string };
type Gbp = {
  audit: { name: string; score: number; rating: number | null; count: number; mapsUrl: string | null; checks: Check[] };
  plan: { description: string; services: { name: string; description: string }[]; posts: { title: string; body: string; button: string }[]; questions: { q: string; a: string }[]; categories: string[]; photos: string[]; attributes: string[] };
};
type Run = { id: string; kind: string; input: Record<string, unknown>; result: unknown; created_at: string };

const TABS = [
  ["keywords", "Keyword research"],
  ["gaps", "Content gaps"],
  ["authority", "Authority & backlinks"],
  ["gbp", "Google profile"],
  ["reports", "Client reports"],
] as const;
type Tab = (typeof TABS)[number][0];

const btn = "inline-flex h-10 items-center justify-center rounded-full px-5 text-sm font-semibold transition disabled:opacity-50";
const inp = "h-11 w-full rounded-xl border border-black/10 bg-white px-3.5 text-[15px] outline-none focus:border-accent";

async function call<T>(body: Record<string, unknown>): Promise<{ result?: T; error?: string; upgrade?: boolean }> {
  return fetch("/api/growth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then((r) => r.json())
    .catch(() => ({ error: "Network error. Please try again." }));
}

const writeArticle = (topic: string) => {
  sessionStorage.setItem("vb-topic", topic);
  window.location.assign(new URL("/dashboard?view=pages", window.location.origin).href);
};

export function GrowthView({ locationId, business }: { locationId: string; business: string }) {
  const [tab, setTab] = useState<Tab>("keywords");
  const [a, setA] = useState<Allow | null>(null);
  const [u, setU] = useState<Use | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [ready, setReady] = useState(true);
  const [brand, setBrand] = useState<Brand | null>(null);
  const [reports, setReports] = useState<ReportLink[]>([]);
  const [err, setErr] = useState<{ text: string; upgrade?: boolean } | null>(null);

  const load = useCallback(() => {
    fetch(`/api/growth?locationId=${locationId}`)
      .then((r) => r.json())
      .then((d: { allowance?: Allow; usage?: Use; runs?: Run[]; ready?: boolean; error?: string; branding?: Brand | null; reports?: ReportLink[] }) => {
        if (d.error) return setErr({ text: d.error });
        setA(d.allowance ?? null);
        setU(d.usage ?? null);
        setRuns(d.runs ?? []);
        setReady(d.ready !== false);
        setBrand(d.branding ?? null);
        setReports(d.reports ?? []);
      })
      .catch(() => setErr({ text: "Couldn’t load your growth tools." }));
  }, [locationId]);
  useEffect(load, [load]);

  const latest = <T,>(kind: string, pick?: (r: Run) => boolean) => runs.find((r) => r.kind === kind && (!pick || pick(r)))?.result as T | undefined;
  const onError = (e: { error?: string; upgrade?: boolean }) => setErr(e.error ? { text: e.error, upgrade: e.upgrade } : null);

  return (
    <div className="grid gap-6">
      <div className={`${card} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">This month{a?.trial ? " · free trial" : ""}</p>
            <h2 className="mt-1 font-display text-xl font-bold">Growth tools for {business}</h2>
          </div>
          <a href="/dashboard?view=billing" className="text-sm font-semibold text-accent hover:underline">
            Add more →
          </a>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Meter label="SEO articles" used={u?.articles} of={a?.articles} />
          <Meter label="Tracked AI prompts" used={u?.prompts} of={a?.prompts} />
          <Meter label="Authority credits" used={u?.authority} of={a?.authority} />
          <Meter label="Keyword searches" used={u?.keywordSearches} of={a?.keywordSearches} />
        </div>
        {(a?.tier === "growth" || a?.tier === "agency") && (
          <p className="mt-4 rounded-xl bg-accent/[.06] px-4 py-3 text-sm">
            Your plan includes a monthly strategy consultation.{" "}
            <a href="/book" target="_blank" className="font-semibold text-accent underline">
              Book this month’s call
            </a>
          </p>
        )}
        {!ready && <p className="mt-4 rounded-xl bg-warn/10 px-4 py-3 text-sm text-warn">The growth tools need their database tables. Ask the Visibloom team to run the latest SQL migration.</p>}
      </div>

      <div className="flex flex-wrap gap-1 rounded-full bg-white/70 p-1 text-sm font-semibold shadow-sm">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => (setTab(id), setErr(null))} className={`h-10 rounded-full px-4 ${tab === id ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>

      {err && (
        <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">
          {err.text}{" "}
          {err.upgrade && (
            <a href="/dashboard?view=billing" className="font-semibold underline">
              See plans and add-ons
            </a>
          )}
        </p>
      )}

      {tab === "keywords" && <Keywords locationId={locationId} initial={latest<KwResult>("keywords")} onDone={load} onError={onError} />}
      {tab === "gaps" && <Gaps locationId={locationId} initial={latest<GapResult>("content_gap")} allowed={a?.contentGap ?? true} onDone={load} onError={onError} />}
      {tab === "authority" && <Authority locationId={locationId} initial={latest<Opp[]>("authority", (r) => r.input?.step === "discover")} onDone={load} onError={onError} />}
      {tab === "reports" && <Reports locationId={locationId} allowed={a?.whiteLabel ?? false} brand={brand} reports={reports} onDone={load} onError={onError} />}
      {tab === "gbp" && <Profile locationId={locationId} initial={latest<Gbp>("gbp")} onDone={load} onError={onError} />}
    </div>
  );
}

function Meter({ label, used, of }: { label: string; used?: number; of?: number }) {
  const pct = of ? Math.min(100, Math.round(((used ?? 0) / of) * 100)) : 0;
  return (
    <div className="rounded-2xl bg-cream2 p-4">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 font-display text-xl font-bold tabular-nums">
        {used ?? "–"}
        <span className="text-sm font-medium text-muted"> / {of ?? "–"}</span>
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/5">
        <div className={`h-full rounded-full ${pct >= 90 ? "bg-bad" : "bg-accent"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

type Props<T> = { locationId: string; initial?: T; onDone: () => void; onError: (e: { error?: string; upgrade?: boolean }) => void };

function useRun<T>(p: Props<T>) {
  const [data, setData] = useState<T | undefined>(p.initial);
  const [busy, setBusy] = useState(false);
  const run = async (body: Record<string, unknown>) => {
    setBusy(true);
    p.onError({});
    const r = await call<T>({ locationId: p.locationId, ...body });
    setBusy(false);
    if (r.error) return p.onError(r);
    setData(r.result);
    p.onDone();
    return r.result;
  };
  return { data, busy, run };
}

const fmt = (n: number | null) => (n === null ? "–" : n.toLocaleString("en-US"));

function Keywords(p: Props<KwResult>) {
  const { data, busy, run } = useRun(p);
  const [seed, setSeed] = useState(p.initial?.seed ?? "");
  const csv = () => {
    if (!data) return;
    const rows = [["Keyword", "Monthly searches", "CPC", "Competition", "Difficulty", "Intent"], ...data.rows.map((r) => [r.keyword, r.volume ?? "", r.cpc ?? "", r.competition ?? "", r.difficulty ?? "", r.intent ?? ""])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `keywords-${(data.seed || "research").replace(/\W+/g, "-")}.csv`;
    a.click();
  };
  return (
    <div className={`${card} p-6`}>
      <h3 className="font-display text-lg font-bold">Keyword research</h3>
      <p className="mt-1 text-sm text-muted">What people search on Google for what you do, with monthly searches and how hard each one is to rank for.</p>
      <form onSubmit={(e) => (e.preventDefault(), run({ action: "keywords", seed }))} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="A service or topic, e.g. teeth whitening" className={inp} maxLength={100} />
        <button disabled={busy} className={`${btn} h-11 shrink-0 bg-accent text-white hover:bg-accent2`}>
          {busy ? "Searching…" : "Find keywords"}
        </button>
      </form>
      {data && (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>
              {data.rows.length} keywords for “{data.seed}”{data.source === "ai" ? " · AI suggestions (search volumes aren’t available right now)" : ""}
            </span>
            <button onClick={csv} className="font-semibold text-accent hover:underline">
              Download CSV
            </button>
          </div>
          <div className="mt-3 max-h-[520px] overflow-auto rounded-2xl border border-line">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="sticky top-0 bg-cream2 text-xs text-muted uppercase">
                <tr>
                  <th className="px-3 py-2.5">Keyword</th>
                  <th className="px-3 py-2.5 text-right">Searches / mo</th>
                  <th className="px-3 py-2.5 text-right">Difficulty</th>
                  <th className="px-3 py-2.5">Intent</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.keyword} className="border-t border-line">
                    <td className="px-3 py-2 font-medium">{r.keyword}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmt(r.volume)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.difficulty === null ? "–" : <Diff n={r.difficulty} />}</td>
                    <td className="px-3 py-2 text-muted capitalize">{r.intent ?? "–"}</td>
                    <td className="px-3 py-2 text-right">
                      <button onClick={() => writeArticle(r.keyword)} className="text-xs font-semibold whitespace-nowrap text-accent hover:underline">
                        Write article
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

const Diff = ({ n }: { n: number }) => <span className={n < 30 ? "text-good" : n < 60 ? "text-warn" : "text-bad"}>{Math.round(n)}</span>;

function Gaps(p: Props<GapResult> & { allowed: boolean }) {
  const { data, busy, run } = useRun(p);
  const [rivals, setRivals] = useState<string[]>(p.initial?.competitors ?? ["", "", ""]);
  if (!p.allowed)
    return (
      <div className={`${card} p-6`}>
        <h3 className="font-display text-lg font-bold">Content gap analysis</h3>
        <p className="mt-2 text-sm text-muted">See the searches and topics your competitors win that you don’t. Included in Pro and Growth.</p>
        <a href="/dashboard?view=billing" className={`${btn} mt-4 bg-accent text-white`}>
          See plans
        </a>
      </div>
    );
  return (
    <div className={`${card} p-6`}>
      <h3 className="font-display text-lg font-bold">Content gap analysis</h3>
      <p className="mt-1 text-sm text-muted">Searches your competitors rank for on Google and you don’t. Each one is an article worth writing. Leave the boxes empty to use the competitors you track.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <input key={i} value={rivals[i] ?? ""} onChange={(e) => setRivals(rivals.map((r, j) => (j === i ? e.target.value : r)))} placeholder={`competitor${i + 1}.com`} className={inp} />
        ))}
      </div>
      <button onClick={() => run({ action: "content_gap", competitors: rivals.filter(Boolean) })} disabled={busy} className={`${btn} mt-3 bg-accent text-white hover:bg-accent2`}>
        {busy ? "Comparing… (about a minute)" : "Find content gaps"}
      </button>
      {data && (
        <div className="mt-5">
          <p className="text-sm text-muted">
            {data.you} compared with {data.competitors.join(", ")}
            {data.source === "ai" ? " · compared from the pages on each site (search rankings aren’t available right now)" : ""}
          </p>
          {data.gaps.length > 0 && (
            <div className="mt-3 max-h-[520px] overflow-auto rounded-2xl border border-line">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="sticky top-0 bg-cream2 text-xs text-muted uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Search</th>
                    <th className="px-3 py-2.5 text-right">Searches / mo</th>
                    <th className="px-3 py-2.5">Who ranks</th>
                    <th className="px-3 py-2.5 text-right">You</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {data.gaps.map((g) => (
                    <tr key={g.keyword} className="border-t border-line">
                      <td className="px-3 py-2 font-medium">{g.keyword}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmt(g.volume)}</td>
                      <td className="px-3 py-2 text-xs text-muted">{g.competitors.map((c) => `${c.domain} #${c.position ?? "?"}`).join(", ")}</td>
                      <td className="px-3 py-2 text-right text-muted tabular-nums">{g.yourPosition ? `#${g.yourPosition}` : "Not ranking"}</td>
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => writeArticle(g.keyword)} className="text-xs font-semibold whitespace-nowrap text-accent hover:underline">
                          Write article
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data.topics && (
            <ul className="mt-3 grid gap-2">
              {data.topics.map((t) => (
                <li key={t.topic} className="flex items-start justify-between gap-3 rounded-2xl bg-cream2 p-4">
                  <div>
                    <b className="text-sm">{t.topic}</b>
                    <p className="text-sm text-muted">{t.why}</p>
                    <p className="mt-1 text-xs text-faint">Covered by {t.competitors.join(", ")}</p>
                  </div>
                  <button onClick={() => writeArticle(t.topic)} className="shrink-0 text-xs font-semibold text-accent hover:underline">
                    Write article
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!data.gaps.length && !data.topics?.length && <p className="mt-3 text-sm text-muted">No clear gaps found. Your site already covers what these competitors rank for.</p>}
        </div>
      )}
    </div>
  );
}

function Authority(p: Props<Opp[]>) {
  const { data, busy, run } = useRun(p);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className={`${card} p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">Authority & backlink opportunities</h3>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Websites where businesses like yours get listed, mentioned or linked: directories, local news, “best of” lists, associations and blogs. We find them, research how to get on them and draft the outreach email. You send it.
          </p>
        </div>
        <button onClick={() => run({ action: "discover" })} disabled={busy} className={`${btn} shrink-0 bg-accent text-white hover:bg-accent2`}>
          {busy ? "Searching… (about a minute)" : "Find opportunities · 5 authority credits"}
        </button>
      </div>
      <p className="mt-3 rounded-xl bg-cream2 px-4 py-2.5 text-xs text-muted">Authority credits pay for discovery (5), researching a site (1) and drafting an outreach email (1). They don’t buy or guarantee links: each site decides what it publishes.</p>
      {data && (
        <ul className="mt-5 grid gap-3">
          {data.length === 0 && <li className="text-sm text-muted">No good opportunities found this time. Try again next month or ask us for help.</li>}
          {data.map((o) => (
            <li key={o.domain} className="rounded-2xl border border-line p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-bold text-accent">{o.kind}</span>
                  <a href={o.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 block font-semibold hover:text-accent">
                    {o.domain} ↗
                  </a>
                  <p className="text-sm text-muted">{o.why}</p>
                  <p className="mt-1 text-sm">
                    <b>Next step:</b> {o.how}
                  </p>
                </div>
                <button onClick={() => setOpen(open === o.domain ? null : o.domain)} className={`${btn} h-9 border border-black/10 hover:border-accent`}>
                  {open === o.domain ? "Close" : "Research & outreach"}
                </button>
              </div>
              {open === o.domain && <Prepare locationId={p.locationId} domain={o.domain} onDone={p.onDone} onError={p.onError} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Prepare({ locationId, domain, onDone, onError }: { locationId: string; domain: string; onDone: () => void; onError: Props<unknown>["onError"] }) {
  const r = useRun<Research>({ locationId, onDone, onError });
  const o = useRun<Outreach>({ locationId, onDone, onError });
  const [angle, setAngle] = useState("");
  return (
    <div className="mt-4 grid gap-4 border-t border-line pt-4">
      {!r.data ? (
        <button onClick={() => r.run({ action: "research", domain })} disabled={r.busy} className={`${btn} w-fit bg-ink text-white`}>
          {r.busy ? "Reading the site…" : "Research this site · 1 authority credit"}
        </button>
      ) : (
        <div className="grid gap-2 text-sm">
          <p>{r.data.summary}</p>
          {r.data.accepts.length > 0 && <p><b>Accepts:</b> {r.data.accepts.join(", ")}</p>}
          {r.data.submitUrl && (
            <p>
              <b>Submit at:</b>{" "}
              <a href={r.data.submitUrl} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                {r.data.submitUrl}
              </a>
            </p>
          )}
          {(r.data.contact.emails.length > 0 || r.data.contact.pages.length > 0) && (
            <p>
              <b>Contact:</b> {[...r.data.contact.emails, ...r.data.contact.pages].join(" · ")}
            </p>
          )}
          {r.data.notes && <p className="text-muted">{r.data.notes}</p>}
          <div className="mt-1 flex flex-wrap gap-2">
            {r.data.pitchAngles.map((a) => (
              <button key={a} onClick={() => setAngle(a)} className={`rounded-full border px-3 py-1.5 text-left text-xs ${angle === a ? "border-accent bg-accent/10" : "border-black/10"}`}>
                {a}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grid gap-2">
        <input value={angle} onChange={(e) => setAngle(e.target.value)} placeholder="Your angle, e.g. a tip for their readers about choosing a dentist" className={inp} maxLength={400} />
        <button onClick={() => o.run({ action: "outreach", domain, angle })} disabled={o.busy || angle.trim().length < 5} className={`${btn} w-fit border border-black/10 hover:border-accent`}>
          {o.busy ? "Writing…" : "Draft outreach email · 1 authority credit"}
        </button>
      </div>
      {o.data && (
        <div className="grid gap-2 rounded-2xl bg-cream2 p-4 text-sm">
          <Copyable label="Subject" text={o.data.subject} />
          <Copyable label="Email" text={o.data.body} />
          <Copyable label="Follow-up (a week later)" text={o.data.followUp} />
        </div>
      )}
    </div>
  );
}

function Copyable({ label, text }: { label: string; text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between">
        <b className="text-xs text-muted uppercase">{label}</b>
        <button onClick={() => navigator.clipboard.writeText(text).then(() => (setDone(true), setTimeout(() => setDone(false), 1500)))} className="text-xs font-semibold text-accent">
          {done ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-1 whitespace-pre-wrap">{text}</p>
    </div>
  );
}

function Profile(p: Props<Gbp>) {
  const { data, busy, run } = useRun(p);
  return (
    <div className={`${card} p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">Google Business Profile optimization</h3>
          <p className="mt-1 max-w-2xl text-sm text-muted">We check your Google listing and write what’s missing: description, services, posts, Q&A and photo ideas. Copy each into your profile on Google.</p>
        </div>
        <button onClick={() => run({ action: "gbp" })} disabled={busy} className={`${btn} shrink-0 bg-accent text-white hover:bg-accent2`}>
          {busy ? "Checking… (about 40 seconds)" : data ? "Check again" : "Check my profile"}
        </button>
      </div>
      {data && (
        <div className="mt-5 grid gap-5">
          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-cream2 p-4">
            <span className="font-display text-4xl font-bold">
              {data.audit.score}
              <span className="text-base text-muted">/100</span>
            </span>
            <div className="text-sm">
              <b>{data.audit.name}</b>
              <p className="text-muted">
                {data.audit.rating ? `${data.audit.rating.toFixed(1)}★ · ` : ""}
                {data.audit.count} reviews
              </p>
            </div>
            {data.audit.mapsUrl && (
              <a href={data.audit.mapsUrl} target="_blank" rel="noopener noreferrer" className="ml-auto text-sm font-semibold text-accent hover:underline">
                Open on Google ↗
              </a>
            )}
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.audit.checks.map((c) => (
              <li key={c.id} className="flex gap-2 rounded-xl border border-line p-3 text-sm">
                <span className={c.ok === true ? "text-good" : c.ok === null ? "text-warn" : "text-bad"}>{c.ok === true ? "✓" : c.ok === null ? "!" : "✕"}</span>
                <span>
                  <b>{c.label}</b>
                  <span className="block text-muted">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <Section title="Profile description">
            <Copyable label={`${data.plan.description.length} of 750 characters`} text={data.plan.description} />
          </Section>
          <Section title="Services">
            <div className="grid gap-3">{data.plan.services.map((s) => <Copyable key={s.name} label={s.name} text={s.description} />)}</div>
          </Section>
          <Section title="Google posts">
            <div className="grid gap-3 md:grid-cols-2">
              {data.plan.posts.map((x) => (
                <div key={x.title} className="rounded-2xl bg-cream2 p-4">
                  <Copyable label={x.title} text={x.body} />
                  <p className="mt-2 text-xs text-muted">Button: {x.button}</p>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Questions & answers">
            <div className="grid gap-3">{data.plan.questions.map((x) => <Copyable key={x.q} label={x.q} text={x.a} />)}</div>
          </Section>
          <div className="grid gap-4 md:grid-cols-3">
            <Section title="Categories to check">
              <List items={data.plan.categories} />
            </Section>
            <Section title="Photos to add">
              <List items={data.plan.photos} />
            </Section>
            <Section title="Attributes to set (if true)">
              <List items={data.plan.attributes} />
            </Section>
          </div>
          <p className="text-sm text-muted">
            Want more reviews? Make your review link and QR code with the{" "}
            <a href="/review-request-generator" target="_blank" className="font-semibold text-accent underline">
              review link & QR code generator
            </a>
            , and reply to reviews from the AI Visibility tab.
          </p>
        </div>
      )}
    </div>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h4 className="mb-2 font-display font-bold">{title}</h4>
    {children}
  </section>
);
const List = ({ items }: { items: string[] }) => (items.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-sm text-muted">Nothing to add.</p>);

function Reports({ locationId, allowed, brand, reports, onDone, onError }: { locationId: string; allowed: boolean; brand: Brand | null; reports: ReportLink[]; onDone: () => void; onError: Props<unknown>["onError"] }) {
  const [f, setF] = useState({ name: brand?.name ?? "", logo: brand?.logo ?? "", color: brand?.color ?? "#15130F", website: brand?.website ?? "" });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState("");
  if (!allowed)
    return (
      <div className={`${card} p-6`}>
        <h3 className="font-display text-lg font-bold">White-label client reports</h3>
        <p className="mt-2 text-sm text-muted">Send clients AI visibility reports with your agency’s name, logo and colours, and no Visibloom branding. Included in Growth.</p>
        <a href="/dashboard?view=billing" className={`${btn} mt-4 bg-accent text-white`}>
          See plans
        </a>
      </div>
    );
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    const r = await fetch("/api/growth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locationId, action: "branding", branding: f }) })
      .then((x) => x.json())
      .catch(() => ({ error: "Network error." }));
    setBusy(false);
    if (r.error) return onError(r);
    onError({});
    setSaved(true);
    onDone();
  };
  const link = (t: string) => `${window.location.origin}/client-report/${t}`;
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={save} className={`${card} grid content-start gap-3 p-6`}>
        <h3 className="font-display text-lg font-bold">Your report branding</h3>
        <p className="text-sm text-muted">Client reports show your name, logo and colour instead of Visibloom’s.</p>
        <label className="grid gap-1 text-sm font-semibold">
          Agency name
          <input required value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} className={inp} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Logo link <span className="font-normal text-faint">(https://…, a PNG or SVG)</span>
          <input value={f.logo} onChange={(e) => setF({ ...f, logo: e.target.value })} className={inp} placeholder="https://youragency.com/logo.png" />
        </label>
        <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
          <label className="grid gap-1 text-sm font-semibold">
            Colour
            <input type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} className="h-11 w-full cursor-pointer rounded-xl border border-black/10 bg-white p-1" />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Website
            <input value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} className={inp} placeholder="youragency.com" />
          </label>
        </div>
        <button disabled={busy} className={`${btn} mt-1 w-fit bg-accent text-white hover:bg-accent2`}>
          {busy ? "Saving…" : saved ? "Saved" : "Save branding"}
        </button>
      </form>
      <div className={`${card} p-6`}>
        <h3 className="font-display text-lg font-bold">Client report links</h3>
        <p className="mt-1 text-sm text-muted">The latest report for each business, with your branding. Clients can save it as a PDF.</p>
        {!brand ? (
          <p className="mt-4 text-sm text-muted">Save your branding first.</p>
        ) : reports.length ? (
          <ul className="mt-4 divide-y divide-line">
            {reports.map((r) => (
              <li key={r.token} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <b className="block text-sm">{r.business}</b>
                  <span className="text-xs text-muted">
                    Score {r.score ?? "–"}
                    {r.date ? ` · ${new Date(r.date).toLocaleDateString()}` : ""}
                  </span>
                </span>
                <span className="flex shrink-0 gap-3 text-sm font-semibold">
                  <a href={`/client-report/${r.token}`} target="_blank" className="text-accent hover:underline">
                    Open
                  </a>
                  <button onClick={() => navigator.clipboard.writeText(link(r.token)).then(() => setCopied(r.token))} className="text-accent">
                    {copied === r.token ? "Copied" : "Copy link"}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted">No finished reports yet. They appear here after each business’s next scan.</p>
        )}
      </div>
    </div>
  );
}
