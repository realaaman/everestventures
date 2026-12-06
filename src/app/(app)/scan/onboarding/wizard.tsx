"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { EngineLogo } from "@/components/app/engine-logo";
import { ENGINE_LABELS, ENGINE_SHORT, type EngineId } from "@/lib/scan/types";
import "./onboard.css";
import { BackLink, Card, EngineRow, Eyebrow, Favicon, PrimaryButton, Shell, StepHead, Working, field } from "./shell";

// Onboarding: find the business → we read its website → the owner confirms
// what it sells and where its customers are → we research the market and find
// competitors → topics people ask AI about → the exact questions → the scan.
// The owner can change everything along the way.

const MAX_QUESTIONS = 12;
const MAX_TOPICS = 8;
const MAX_RIVALS = 10;
const ALL_ENGINES: EngineId[] = ["chatgpt", "google_aio", "google_ai_mode", "gemini", "perplexity", "claude"];

type Match = { placeId: string; name: string; address: string; category?: string };
type SiteBusiness = { name: string; category: string; city: string; region: string; reachable: boolean };
type About = {
  placeId?: string;
  website?: string;
  name: string;
  address?: string;
  description: string;
  audience: string;
  services: string[];
  city: string;
  region: string;
  /** The city was read off their website, not typed: the scan may drop it for online businesses. */
  cityFromSite?: boolean;
  /** What they sell, confirmed by the owner. */
  category?: string;
  reach?: "local" | "online" | null;
  market?: string;
};
/** What we read off their website, for the owner to confirm. */
type Facts = {
  name: string;
  website?: string;
  address?: string;
  category: string;
  description: string;
  audience: string;
  services: string[];
  reach: "local" | "online" | null;
  city: string;
  region: string;
  market: string;
  evidence: { quote: string; page: string }[];
  pagesRead: number;
  read: boolean;
  siteError?: string;
};
type Rival = { name: string; website?: string; why?: string; source: "ai" | "you" };
type Q = { id: string; text: string; intent: string; weight: number; basis: string; on: boolean; mine?: boolean };
type Topic = { id: string; name: string; why: string; demand: number; on: boolean; questions: Q[]; mine?: boolean; loading?: boolean };
type Analysis = {
  draft: string;
  business: { name: string; category: string; website?: string; city: string; services: string[]; rating?: number; reviewCount?: number };
  competitors?: Rival[];
  summary?: string;
  sources?: { url: string; title?: string }[];
  by?: string[];
  engines: EngineId[];
  cost: number;
  creditsPerQuestion?: number;
  existing?: boolean;
  questions?: { text: string }[];
};
type Phase = "about" | "reading" | "confirm" | "analyzing" | "rivals" | "writing" | "topics" | "questions" | "next";
type Problem = { message: string; billing?: boolean };

let nextId = 0;
const uid = () => `x${++nextId}`;
const hostOf = (u?: string) => (u ? u.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] : "");

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? "Something went wrong. Please try again."), { billing: res.status === 402 });
  return data as T;
}

export function Onboarding() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("about");
  const [about, setAbout] = useState<About | null>(null);
  const [seed, setSeed] = useState<Seed | null>(null);
  const [pages, setPages] = useState<{ path: string; title: string }[]>([]);
  const [facts, setFacts] = useState<Facts | null>(null);
  const [thinking, setThinking] = useState(false);
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [rivals, setRivals] = useState<Rival[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [finished, setFinished] = useState(false);
  const [starting, setStarting] = useState(false);
  const [engines, setEngines] = useState<EngineId[]>(ALL_ENGINES.slice(0, 5));

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((h: { engines?: EngineId[] }) => h.engines?.length && setEngines(h.engines))
      .catch(() => {});
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase]);

  const fail = (e: unknown, back: Phase) => {
    setProblem({ message: e instanceof Error ? e.message : "Something went wrong.", billing: Boolean((e as { billing?: boolean })?.billing) });
    setPhase(back);
  };

  /** Read their website (streamed page by page), then show the facts to confirm. */
  async function readSite(sd: Seed) {
    setSeed(sd);
    setProblem(null);
    setPages([]);
    setFacts(null);
    setThinking(false);
    setPhase("reading");
    const started = Date.now();
    try {
      const res = await fetch("/api/onboarding/facts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sd) });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw Object.assign(new Error(data.error ?? "We couldn’t read your business. Please try again."), { billing: res.status === 402 });
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let got: Facts | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as { type: string; path?: string; title?: string; facts?: Facts; error?: string };
          if (ev.type === "page" && ev.path) {
            const p = { path: ev.path, title: ev.title ?? "" };
            setPages((all) => (all.some((x) => x.path === p.path) ? all : [...all, p]));
            setThinking(false);
          } else if (ev.type === "facts" && ev.facts) got = ev.facts;
          else if (ev.type === "error") throw new Error(ev.error);
        }
        // Once pages stop arriving, the AI is reading them.
        clearTimeout(quiet.current);
        quiet.current = setTimeout(() => setThinking(true), 1800);
      }
      clearTimeout(quiet.current);
      setThinking(true);
      if (!got) throw new Error("We couldn’t read your business. Please try again.");
      // Let the reading animation land before the facts appear.
      await new Promise((r) => setTimeout(r, Math.max(0, 2600 - (Date.now() - started))));
      const f = got;
      setFacts(f);
      setAbout({
        placeId: sd.placeId,
        website: f.website ?? sd.website,
        name: f.name || sd.name,
        address: f.address ?? sd.address,
        category: f.category,
        description: f.description,
        audience: f.audience,
        services: f.services,
        reach: f.reach,
        city: f.city || sd.city || "",
        region: f.region || sd.region || "",
        market: f.market,
      });
      setPhase("confirm");
    } catch (e) {
      fail(e, "about");
    }
  }

  async function analyze(a: About) {
    setAbout(a);
    setProblem(null);
    setFinished(false);
    setPhase("analyzing");
    try {
      const data = await post<Analysis>("/api/onboarding/analyze", a);
      if (data.engines.length) setEngines(data.engines);
      setAnalysis(data);
      setRivals(data.competitors ?? []);
      setFinished(true);
      await new Promise((r) => setTimeout(r, 700));
      setPhase(data.existing ? "next" : "rivals");
    } catch (e) {
      fail(e, "confirm");
    }
  }

  async function writeTopics() {
    if (!analysis) return;
    setProblem(null);
    setFinished(false);
    setPhase("writing");
    try {
      const data = await post<{ topics: Omit<Topic, "id" | "on">[] }>("/api/onboarding/topics", { draft: analysis.draft, competitors: rivals });
      setTopics(preselect(data.topics));
      setFinished(true);
      await new Promise((r) => setTimeout(r, 600));
      setPhase("topics");
    } catch (e) {
      fail(e, "rivals");
    }
  }

  async function addTopic(name: string) {
    if (!analysis) return;
    const id = uid();
    setTopics((t) => [...t, { id, name, why: "", demand: 0.7, on: true, questions: [], mine: true, loading: true }]);
    try {
      const data = await post<{ topics: Omit<Topic, "id" | "on">[] }>("/api/onboarding/topics", { draft: analysis.draft, topic: name });
      const qs = data.topics[0]?.questions ?? [];
      setTopics((all) => {
        let room = MAX_QUESTIONS - countOn(all);
        return all.map((t) =>
          t.id === id ? { ...t, why: data.topics[0]?.why ?? "", loading: false, questions: qs.map((q) => ({ ...q, id: uid(), on: room-- > 0 })) } : t,
        );
      });
    } catch {
      setTopics((all) => all.map((t) => (t.id === id ? { ...t, loading: false } : t)));
    }
  }

  async function startScan() {
    if (!analysis) return;
    setStarting(true);
    setProblem(null);
    try {
      const chosen = analysis.existing
        ? []
        : topics.filter((t) => t.on).flatMap((t) => t.questions.filter((q) => q.on).map((q) => ({ text: q.text, intent: q.intent, weight: q.weight, basis: q.mine ? "Added by you" : q.basis, topic: t.name })));
      const data = await post<{ token: string }>("/api/scans", { draft: analysis.draft, competitors: rivals, questions: chosen, summary: analysis.summary });
      router.push(`/scan/${data.token}`);
    } catch (e) {
      setProblem({ message: e instanceof Error ? e.message : "Couldn’t start the scan.", billing: Boolean((e as { billing?: boolean })?.billing) });
      setStarting(false);
    }
  }

  const name = analysis?.business.name ?? about?.name ?? "your business";
  const banner = problem && <ProblemNote problem={problem} />;

  switch (phase) {
    case "about":
      return <AboutStep engines={engines} onPick={readSite} banner={banner} />;
    case "reading":
      return (
        <Shell step={0} stage="reading" aside={<ReadingAside seed={seed!} pages={pages} />}>
          <ReadingStep seed={seed!} pages={pages} thinking={thinking} />
        </Shell>
      );
    case "confirm":
      return (
        <Shell step={0} stage="confirm" aside={<AboutAside form={about} engines={engines} />}>
          <ConfirmStep form={about!} setForm={setAbout} facts={facts} onBack={() => setPhase("about")} onDone={analyze} banner={banner} />
        </Shell>
      );
    case "analyzing":
      return (
        <Shell step={1} stage="analyzing" aside={<AnalyzingAside about={about!} engines={engines} done={finished} />}>
          <Working
            title={`Researching ${name}’s market`}
            sub="Two AIs search the live web for how your customers really ask, and who they end up choosing, starting from the facts you just confirmed. About a minute."
            stages={["Checking your website for AI", "Starting from your confirmed facts", "Searching Reddit, Quora and forums for real customer questions", "Finding who AI recommends in your market", "Lining up your competitors"]}
            expectedMs={75_000}
            done={finished}
          />
        </Shell>
      );
    case "rivals":
      return (
        <Shell step={1} stage="rivals" aside={<RivalsAside rivals={rivals} you={name} />}>
          <BackLink onClick={() => setPhase("confirm")} />
          <RivalsStep rivals={rivals} setRivals={setRivals} onNext={writeTopics} summary={analysis?.summary} banner={banner} />
        </Shell>
      );
    case "writing":
      return (
        <Shell step={2} stage="writing" aside={<WritingAside />}>
          <Working
            title="Mapping what your customers ask AI"
            sub="We group the research into topics, then write questions in your customers’ own words: urgent ones, price-worried ones, comparison shoppers."
            stages={["Reading the research", "Finding the topics that bring customers", "Writing questions the way people talk to ChatGPT", "Ranking by how often people ask"]}
            expectedMs={30_000}
            done={finished}
            factOffset={3}
          />
        </Shell>
      );
    case "topics":
      return (
        <Shell step={2} stage="topics" aside={<TopicsAside topics={topics} />}>
          <BackLink onClick={() => setPhase("rivals")} />
          <TopicsStep topics={topics} setTopics={setTopics} onAdd={addTopic} onNext={() => setPhase("questions")} research={analysis} />
        </Shell>
      );
    case "questions":
      return (
        <Shell step={3} stage="questions" aside={<QuestionsAside topics={topics} rivals={rivals} you={name} engines={engines} />}>
          <BackLink onClick={() => setPhase("topics")} />
          <QuestionsStep topics={topics} setTopics={setTopics} onNext={() => setPhase("next")} />
        </Shell>
      );
    case "next":
      return (
        <Shell step={4} stage="next" aside={<NextAside analysis={analysis!} rivals={rivals} />}>
          {!analysis?.existing && <BackLink onClick={() => setPhase("questions")} />}
          <NextStep analysis={analysis!} questions={analysis?.existing ? (analysis.questions?.length ?? 0) : countOn(topics)} engines={engines} rivals={rivals.length} starting={starting} onStart={startScan} banner={banner} />
        </Shell>
      );
  }
}

function countOn(topics: Topic[]) {
  return topics.filter((t) => t.on).reduce((n, t) => n + t.questions.filter((q) => q.on).length, 0);
}

/** Every topic's strongest question first, then by demand, up to 10 switched on. */
function preselect(raw: Omit<Topic, "id" | "on">[]): Topic[] {
  const topics: Topic[] = raw.map((t) => ({ ...t, id: uid(), on: true, questions: [...t.questions].sort((a, z) => z.weight - a.weight).map((q) => ({ ...q, id: uid(), on: false })) }));
  let left = 10;
  for (let round = 0; left > 0 && topics.some((t) => t.questions[round]); round++) {
    const layer = topics.flatMap((t) => (t.questions[round] ? [{ q: t.questions[round], s: t.questions[round].weight * t.demand }] : [])).sort((a, z) => z.s - a.s);
    for (const { q } of layer) if (left-- > 0) q.on = true;
  }
  return topics;
}

function ProblemNote({ problem }: { problem: Problem }) {
  return (
    <div className="mt-6 rounded-2xl border border-bad/25 bg-bad/5 p-4 text-sm text-bad" role="alert">
      {problem.message}{" "}
      {problem.billing && (
        <Link href="/plans" className="font-semibold underline">
          See plans
        </Link>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Step 1

type Seed = { placeId?: string; website?: string; name: string; address?: string; city?: string; region?: string };

function AboutStep({ engines, onPick, banner }: { engines: EngineId[]; onPick: (s: Seed) => void; banner: React.ReactNode }) {
  const q0 = useSearchParams().get("q") ?? "";
  const [q, setQ] = useState(q0);
  const [matches, setMatches] = useState<Match[]>([]);
  const [website, setWebsite] = useState<string | undefined>();
  const [siteBiz, setSiteBiz] = useState<SiteBusiness | null>(null);
  const [searching, setSearching] = useState(false);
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
        setError(null);
      } catch (e) {
        if (id === seq.current) setError(e instanceof Error ? e.message : "Search failed");
      } finally {
        if (id === seq.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const shown = q.trim().length < 2 ? [] : matches;

  return (
    <Shell step={0} stage="about" aside={<AboutAside engines={engines} />}>
      <StepHead
        step={0}
        title={<>Let&rsquo;s see if AI recommends you</>}
        sub="Find your business. We’ll read your website, check the facts with you, then research exactly what your customers ask ChatGPT, Gemini and Perplexity."
      />
      <label htmlFor="biz" className="mt-9 block text-sm font-semibold">
        Business name, Google Maps link or website
      </label>
      <div className="relative mt-2">
        <input
          id="biz"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Austin Dental Studio, or yourbusiness.com"
          autoComplete="off"
          className={`${field} h-14 pr-12`}
        />
        {searching && <span className="absolute top-1/2 right-4 size-5 -translate-y-1/2 animate-spin rounded-full border-2 border-line border-t-accent" aria-label="Searching" />}
      </div>
      <ul className="mt-4 space-y-2" aria-live="polite">
        {shown.map((m, i) => (
          <li key={m.placeId} className="ob-rise" style={{ "--d": `${i * 70}ms` } as React.CSSProperties}>
            <button
              onClick={() => onPick({ placeId: m.placeId, website, name: m.name, address: m.address })}
              className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-card p-4 text-left transition hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_14px_30px_-22px_rgba(212,80,15,.7)] focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cream2 font-display font-bold text-accent transition group-hover:rotate-[-8deg] group-hover:scale-110">{m.name.slice(0, 1)}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{m.name}</span>
                <span className="block truncate text-sm text-muted">
                  {m.category ? `${m.category} · ` : ""}
                  {m.address}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-accent transition group-hover:translate-x-1">Select →</span>
            </button>
          </li>
        ))}
      </ul>
      {website && siteBiz && q.trim().length >= 2 && (
        <button
          onClick={() => onPick({ website, name: siteBiz.name, city: siteBiz.city, region: siteBiz.region })}
          className="ob-rise group mt-3 flex w-full items-center gap-4 rounded-2xl border border-dashed border-ink/20 bg-card/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-accent"
        >
          <Favicon domain={hostOf(website)} name={siteBiz.name || hostOf(website)} className="size-10" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{shown.length ? "Not on Google? Use your website" : `Use ${hostOf(website)}`}</span>
            <span className="block text-sm text-muted">Great for online and nationwide businesses</span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-accent transition group-hover:translate-x-1">Select →</span>
        </button>
      )}
      {!searching && q.trim().length >= 2 && !shown.length && !website && !error && (
        <p className="mt-4 text-sm text-muted">No match yet. Try your name and city (&ldquo;Joe&rsquo;s Pizza Austin&rdquo;), or paste your website.</p>
      )}
      {q.trim().length >= 2 && !/^https?:\/\/|\.[a-z]{2,}(\/|$)/i.test(q.trim()) && (
        <button
          onClick={() => onPick({ name: q.trim() })}
          className="ob-rise group mt-3 flex w-full items-center gap-4 rounded-2xl border border-dashed border-ink/20 bg-card/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-accent"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cream2 font-display font-bold text-accent">+</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">
              {shown.length ? "Not in the list? " : ""}Continue with &ldquo;{q.trim()}&rdquo;
            </span>
            <span className="block text-sm text-muted">New, or not on Google yet? Add your details yourself on the next step.</span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-accent transition group-hover:translate-x-1">Continue →</span>
        </button>
      )}
      {error && <p className="mt-4 rounded-xl bg-bad/10 p-3 text-sm text-bad">{error}</p>}
      {banner}
    </Shell>
  );
}

// ---------------------------------------------------------------- Step 1b: reading their website

type PageRead = { path: string; title: string };

function ReadingStep({ seed, pages, thinking }: { seed: Seed; pages: PageRead[]; thinking: boolean }) {
  const host = hostOf(seed.website);
  const last = pages.slice(-6);
  return (
    <>
      <StepHead step={0} title={host ? <>Reading {host}</> : <>Looking up {seed.name}</>} sub="We read your own website first, so everything we ask AI starts from what you actually sell, not a guess." />
      <div className="ob-browser mt-8" aria-hidden>
        <div className="bar">
          <b />
          <b />
          <b />
          <span className="url">{host ? `${host}${pages.at(-1)?.path ?? "/"}` : seed.name}</span>
        </div>
        <div className="body">
          <div className="ob-line" style={{ width: "46%", height: 16 }} />
          <div className="ob-line" style={{ width: "92%" }} />
          <div className="ob-line" style={{ width: "84%" }} />
          <div className="ob-line" style={{ width: "70%" }} />
          <div className="mt-4 flex gap-3">
            <div className="ob-line" style={{ width: "30%", height: 48 }} />
            <div className="ob-line" style={{ width: "30%", height: 48 }} />
            <div className="ob-line" style={{ width: "30%", height: 48 }} />
          </div>
          <span className="ob-hl" style={{ left: 18, top: 16, width: "46%", height: 18 } as React.CSSProperties} />
          <span className="ob-hl" style={{ left: 18, top: 100, width: "29%", height: 50, "--d": "700ms" } as React.CSSProperties} />
          <span className="ob-scan" />
        </div>
      </div>
      <div className="mt-7 flex items-center justify-between text-sm">
        <span className="font-semibold">{thinking ? "Working out what you sell…" : pages.length ? "Pages read" : "Opening your site…"}</span>
        <span className="rounded-full bg-accent/10 px-3 py-1 font-bold text-accent tabular-nums">{pages.length} {pages.length === 1 ? "page" : "pages"}</span>
      </div>
      <ul className="ob-feed mt-3 space-y-2" aria-live="polite">
        {last.map((p) => (
          <li key={p.path} className="flex items-center gap-3 rounded-xl border border-line bg-card px-3 py-2.5 text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-good text-[11px] text-white">✓</span>
            <span className="shrink-0 font-mono text-[12.5px] text-accent">{p.path}</span>
            <span className="truncate text-muted">{p.title}</span>
          </li>
        ))}
        {thinking && (
          <li className="flex items-center gap-3 rounded-xl border border-accent/40 bg-accent/5 px-3 py-2.5 text-sm font-semibold">
            <span className="size-6 shrink-0 animate-spin rounded-full border-[3px] border-accent/25 border-t-accent" aria-hidden />
            Summarizing what you sell, who buys it, and where
          </li>
        )}
      </ul>
    </>
  );
}

/** Pages fly in from the edges and dock around their site, while the radar sweeps. */
function ReadingAside({ seed, pages }: { seed: Seed; pages: PageRead[] }) {
  const spots = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i * 137.5 * Math.PI) / 180;
        const r = 30 + (i % 3) * 7;
        return { x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r, fx: `${Math.cos(a) * 260}px`, fy: `${Math.sin(a) * 260}px` };
      }),
    [],
  );
  return (
    <div>
      <div className="ob-radar" aria-hidden>
        <span className="rg" style={{ "--i": "0%" } as React.CSSProperties} />
        <span className="rg" style={{ "--i": "16%" } as React.CSSProperties} />
        <span className="rg" style={{ "--i": "32%" } as React.CSSProperties} />
        <span className="sweep" />
        <span className="pulse" />
        <span className="pulse" />
        <div className="core">
          <Favicon domain={hostOf(seed.website)} name={seed.name || hostOf(seed.website) || "?"} className="size-12" />
        </div>
        {pages.slice(0, 12).map((p, i) => (
          <span key={p.path} className="ob-chip" style={{ "--x": `${spots[i].x}%`, "--y": `${spots[i].y}%`, "--fx": spots[i].fx, "--fy": spots[i].fy } as React.CSSProperties}>
            {p.path.length > 18 ? `${p.path.slice(0, 17)}…` : p.path}
          </span>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        <b className="text-ink">VisibloomBot</b> reads your site the way AI crawlers do: plain pages, no tricks, respecting your robots.txt.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- Step 1c: confirm the facts

/** A fixed scatter (pseudo-random but the same every render). */
const BITS = Array.from({ length: 26 }, (_, i) => {
  const j = ((i * 9301 + 49297) % 233280) / 233280;
  const a = (i / 26) * Math.PI * 2 + j * 0.3;
  const d = 70 + j * 110;
  return { dx: `${Math.round(Math.cos(a) * d)}px`, dy: `${Math.round(Math.sin(a) * d - 40)}px`, r: `${Math.round(j * 540)}deg`, c: ["#D4500F", "#FF7A2E", "#2E9E6B", "#7C5CFF", "#FFB27A"][i % 5] };
});

function Burst({ at }: { at: { x: number; y: number } | null }) {
  const bits = BITS;
  if (!at) return null;
  return (
    <div className="ob-burst" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} style={{ "--x": `${at.x}px`, "--y": `${at.y}px`, "--dx": b.dx, "--dy": b.dy, "--r": b.r, "--c": b.c } as React.CSSProperties} />
      ))}
    </div>
  );
}

function ConfirmStep({ form, setForm, facts, onBack, onDone, banner }: { form: About; setForm: (a: About) => void; facts: Facts | null; onBack: () => void; onDone: (a: About) => void; banner: React.ReactNode }) {
  const [service, setService] = useState("");
  const [nudge, setNudge] = useState(false);
  const [burst, setBurst] = useState<{ x: number; y: number } | null>(null);
  const read = Boolean(facts?.read);
  const ready =
    form.name.trim().length > 0 && (form.category ?? "").trim().length >= 2 && form.description.trim().length >= 15 && Boolean(form.reach) && (form.reach === "online" || form.city.trim().length > 0);
  const label = "mb-1.5 block text-sm font-semibold text-ink";
  const opt = <span className="font-normal text-muted">(optional)</span>;
  const tag = (found: boolean) => <span className={`tag ${found ? "" : "you"}`}>{found ? "From your site" : "Your answer"}</span>;
  const addService = () => {
    const s = service.trim();
    if (s && form.services.length < 8 && !form.services.includes(s)) setForm({ ...form, services: [...form.services, s] });
    setService("");
  };
  const tilt = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
    e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 10}deg`);
  };
  const untilt = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.setProperty("--ry", "0deg");
    e.currentTarget.style.setProperty("--rx", "0deg");
  };
  const reachCard = (value: "local" | "online", icon: React.ReactNode, title: string, body: string) => (
    <button
      type="button"
      aria-pressed={form.reach === value}
      onClick={() => setForm({ ...form, reach: value, market: value === "online" ? form.market || "Worldwide" : form.market })}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      className="ob-reach"
    >
      {form.reach === value && <span className="tick">✓</span>}
      <span className="ico">{icon}</span>
      <span className="font-display text-[17px] font-bold">{title}</span>
      <span className="text-[13.5px] leading-snug text-muted">{body}</span>
    </button>
  );
  const d = (n: number) => ({ "--d": `${n * 110}ms` }) as React.CSSProperties;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) {
          setNudge(true);
          setTimeout(() => setNudge(false), 650);
          return;
        }
        const btn = (e.nativeEvent as SubmitEvent).submitter?.getBoundingClientRect();
        setBurst(btn ? { x: btn.left + btn.width / 2, y: btn.top + btn.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 });
        setTimeout(() => onDone({ ...form, services: service.trim() ? [...form.services, service.trim()] : form.services }), 520);
      }}
    >
      <Burst at={burst} />
      <BackLink onClick={onBack} />
      <StepHead
        step={0}
        title={read ? <>Did we get you right?</> : <>Tell us about your business</>}
        sub={
          read
            ? `We read ${facts?.pagesRead ?? 0} pages of your website. Check these facts and fix anything that’s off: every question we put to AI is written from them.`
            : facts?.siteError
              ? `We couldn’t read your website (${facts.siteError.replace(/\.$/, "")}), so tell us in your words. Every question we put to AI is written from this.`
              : "Every question we put to AI is written from these facts, so the more specific, the sharper your report."
        }
      />

      {!!facts?.evidence.length && (
        <div className="ob-ticker ob-rise mt-6" style={{ "--t": `${12 + facts.evidence.length * 6}s` } as React.CSSProperties}>
          <div>
            {[...facts.evidence, ...facts.evidence].map((e, i) => (
              <span key={i} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-[13px]">
                <span className="font-mono text-[11.5px] text-accent">{e.page}</span>
                <span className="text-ink/80">&ldquo;{e.quote}&rdquo;</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-7 space-y-5">
        <div className="ob-fact" style={d(0)}>
          {tag(read && Boolean(facts?.category) && form.category === facts?.category)}
          <label className="block">
            <span className={label}>What you sell, in a few words</span>
            <input
              className={`${field} h-13 py-3 font-display text-[18px] font-semibold`}
              value={form.category ?? ""}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="e.g. US address for non-residents, emergency plumber"
              maxLength={60}
              required
            />
          </label>
        </div>

        <div className="ob-fact" style={d(1)}>
          {tag(read && form.description === facts?.description)}
          <label className="block">
            <span className={label}>What you do, and for whom</span>
            <textarea
              className={`${field} min-h-[104px] resize-y py-3 leading-relaxed`}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. We give non-US residents a real US residential address with a utility bill in their name, so they can open US bank accounts and register for services."
              maxLength={600}
            />
          </label>
        </div>

        <div className="ob-fact" style={d(2)}>
          {tag(read && form.audience === facts?.audience)}
          <label className="block">
            <span className={label}>Who your customers are</span>
            <input
              className={`${field} h-13 py-3`}
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
              placeholder="e.g. Founders abroad starting a US company, digital nomads, new immigrants"
              maxLength={300}
            />
          </label>
        </div>

        <div className={`ob-fact ${nudge && !form.reach ? "ob-need" : ""}`} style={d(3)}>
          {form.reach && tag(read && form.reach === facts?.reach)}
          <span className={label}>Where are your customers?</span>
          {!form.reach && <p className="-mt-0.5 mb-3 text-[13.5px] text-muted">{read ? "We couldn’t tell for sure from your website. Pick one:" : "Pick one. This changes every question we ask."}</p>}
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {reachCard(
              "local",
              <svg viewBox="0 0 24 24" className="ob-pin size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>,
              "In my city or area",
              "Customers visit you, or you go to them: a clinic, a restaurant, a plumber.",
            )}
            {reachCard("online", <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18" />
                <ellipse className="ob-globe origin-center" cx="12" cy="12" rx="4" ry="9" />
              </svg>, "Online, anywhere", "Customers find and buy from you online, wherever they are.")}
          </div>
          {form.reach === "local" && (
            <div className="ob-rise mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={label}>City or area</span>
                <input className={`${field} h-12 py-2.5`} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value, cityFromSite: false })} placeholder="e.g. Austin" maxLength={80} required />
              </label>
              <label className="block">
                <span className={label}>State or country {opt}</span>
                <input className={`${field} h-12 py-2.5`} value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="e.g. TX" maxLength={40} />
              </label>
            </div>
          )}
          {form.reach === "online" && (
            <label className="ob-rise mt-4 block">
              <span className={label}>Where your customers are</span>
              <input className={`${field} h-12 py-2.5`} value={form.market ?? ""} onChange={(e) => setForm({ ...form, market: e.target.value })} placeholder="e.g. Worldwide, United States, UK and Europe" maxLength={60} />
            </label>
          )}
        </div>

        <div className="ob-fact" style={d(4)}>
          {tag(read && form.services.length > 0 && form.services.every((s) => facts?.services.includes(s)))}
          <span className={label}>Your main services {opt}</span>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white p-2 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
            {form.services.map((s, i) => (
              <span key={s} className="ob-pop inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-sm font-medium" style={{ "--d": `${500 + i * 60}ms` } as React.CSSProperties}>
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => setForm({ ...form, services: form.services.filter((x) => x !== s) })} className="text-muted hover:text-bad">
                  ×
                </button>
              </span>
            ))}
            <input
              value={service}
              onChange={(e) => setService(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addService();
                }
              }}
              onBlur={addService}
              placeholder={form.services.length ? "Add another…" : "Type a service and press Enter"}
              className="h-9 min-w-[160px] flex-1 bg-transparent px-2 text-[15px] outline-none placeholder:text-faint"
              maxLength={80}
            />
          </div>
        </div>

        <div className="ob-fact" style={d(5)}>
          <label className="block">
            <span className={label}>Business name</span>
            <input className={`${field} h-12 py-2.5`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} />
          </label>
        </div>
        {!read && (
          <div className="ob-fact" style={d(6)}>
            <label className="block">
              <span className={label}>Website {opt}</span>
              <input
                className={`${field} h-12 py-2.5`}
                value={form.website ?? ""}
                onChange={(e) => setForm({ ...form, website: e.target.value || undefined })}
                placeholder="yourbusiness.com"
                inputMode="url"
                maxLength={200}
              />
            </label>
          </div>
        )}
      </div>
      {banner}
      <PrimaryButton type="submit" aria-disabled={!ready} className={`mt-8 ${ready ? "" : "opacity-60"}`}>
        {read ? "Yes, that’s us. Research my market →" : "Research my market →"}
      </PrimaryButton>
      {!ready && (
        <p className="mt-3 text-center text-sm text-muted">
          {!(form.category ?? "").trim()
            ? "Say what you sell to continue."
            : form.description.trim().length < 15
              ? "Add a sentence about what you do to continue."
              : !form.reach
                ? "Pick where your customers are to continue."
                : "Add the city you serve to continue."}
        </p>
      )}
    </form>
  );
}

function AboutAside({ form, engines }: { form?: About | null; engines: EngineId[] }) {
  return (
    <div className="space-y-5">
      <Card>
        <Eyebrow icon={<span aria-hidden>✦</span>}>What AI will be asked about</Eyebrow>
        <div className="mt-5 flex items-center gap-3">
          <Favicon domain={hostOf(form?.website)} name={form?.name || "?"} className="size-11" />
          <div className="min-w-0 flex-1">
            {form?.name ? <p className="truncate font-display text-lg font-bold">{form.name}</p> : <span className="block h-4 w-40 rounded-full bg-ink/[.07]" />}
            {form ? <p className="truncate text-sm text-muted">{form.address ?? hostOf(form.website)}</p> : <span className="mt-2 block h-3 w-28 rounded-full bg-ink/[.05]" />}
          </div>
        </div>
        {(form?.category || form?.reach) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {form.category && <span key={form.category} className="ob-pop rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">{form.category}</span>}
            {form.reach && (
              <span key={form.reach} className="ob-pop rounded-full bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
                {form.reach === "online" ? `Online · ${form.market || "Worldwide"}` : `Local · ${[form.city, form.region].filter(Boolean).join(", ") || "your area"}`}
              </span>
            )}
          </div>
        )}
        <div className="mt-4 min-h-[60px] rounded-2xl bg-cream2 p-4 text-sm leading-relaxed text-ink/80">
          {form?.description ? form.description : <span className="text-faint">Your description shapes every question we research…</span>}
        </div>
        {!!form?.services.length && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {form.services.map((s) => (
              <span key={s} className="rounded-full border border-line px-2.5 py-1 text-xs">{s}</span>
            ))}
          </div>
        )}
      </Card>
      <Card>
        <Eyebrow>AIs we&rsquo;ll check</Eyebrow>
        <ul className="mt-3 divide-y divide-line">
          {engines.map((e) => (
            <EngineRow key={e} engine={e} />
          ))}
        </ul>
      </Card>
    </div>
  );
}

function AnalyzingAside({ about, engines, done }: { about: About; engines: EngineId[]; done: boolean }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-accent/10 text-accent">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold">{about.name || hostOf(about.website)}</p>
          <p className="truncate text-sm text-muted">{hostOf(about.website) || about.address}</p>
        </div>
      </div>
      <p className="mt-6 text-xs font-bold tracking-[.12em] text-muted uppercase">Researching with</p>
      <ul className="mt-1 divide-y divide-line">
        {(["claude", "perplexity"] as EngineId[]).map((e, i) => (
          <EngineRow key={e} engine={e} state={done ? "done" : tick > i * 2 ? "work" : "wait"} />
        ))}
      </ul>
      <p className="mt-5 text-xs font-bold tracking-[.12em] text-muted uppercase">Then we&rsquo;ll ask</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {engines.map((e) => (
          <span key={e} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
            <EngineLogo engine={e} className="size-4" />
            {ENGINE_SHORT[e]}
          </span>
        ))}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Step 2

function RivalsStep({ rivals, setRivals, onNext, summary, banner }: { rivals: Rival[]; setRivals: (r: Rival[]) => void; onNext: () => void; summary?: string; banner: React.ReactNode }) {
  const [adding, setAdding] = useState("");
  const add = () => {
    const v = adding.trim();
    if (!v || rivals.length >= MAX_RIVALS) return;
    const isSite = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(v) && !/\s/.test(v);
    const r: Rival = isSite ? { name: hostOf(v), website: hostOf(v).toLowerCase(), source: "you" } : { name: v, source: "you" };
    if (!rivals.some((x) => x.name.toLowerCase() === r.name.toLowerCase())) setRivals([...rivals, r]);
    setAdding("");
  };
  return (
    <div>
      <StepHead
        step={1}
        title="Your competitors"
        sub={
          rivals.length
            ? "These are the businesses people and AI turn to instead of you. Remove any that aren’t real rivals, and add the ones we missed."
            : "We couldn’t pin down your competitors from the web. Add the businesses you lose customers to."
        }
      />
      {summary && <p className="mt-5 rounded-2xl border-l-4 border-accent bg-card p-4 text-[15px] leading-relaxed text-ink/80">{summary}</p>}
      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
        {rivals.map((r) => (
          <li key={r.name} className="group flex items-center gap-3 px-4 py-3.5">
            <Favicon domain={r.website} name={r.name} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 truncate font-semibold">
                {r.name}
                {r.source === "you" && <span className="rounded-full bg-lilac px-2 py-0.5 text-[11px] font-semibold">Added by you</span>}
              </p>
              <p className="truncate text-sm text-muted">{[r.website, r.why].filter(Boolean).join(" · ") || "Website unknown"}</p>
            </div>
            {r.website && (
              <a href={`https://${r.website}`} target="_blank" rel="noopener noreferrer nofollow" className="hidden text-sm text-muted hover:text-accent sm:inline" aria-label={`Open ${r.website}`}>
                ↗
              </a>
            )}
            <button onClick={() => setRivals(rivals.filter((x) => x !== r))} className="grid size-8 place-items-center rounded-full text-lg text-muted hover:bg-bad/10 hover:text-bad" aria-label={`Remove ${r.name}`}>
              ×
            </button>
          </li>
        ))}
        {rivals.length < MAX_RIVALS && (
          <li className="flex items-center gap-2 bg-cream2/60 p-3">
            <input
              value={adding}
              onChange={(e) => setAdding(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
              placeholder="Add a competitor: website or name"
              className="h-11 flex-1 rounded-xl border border-line bg-white px-3.5 text-[15px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
              maxLength={100}
            />
            <button onClick={add} disabled={!adding.trim()} className="h-11 rounded-xl bg-black px-5 text-sm font-semibold text-[#FBF7F0] disabled:opacity-40">
              Add
            </button>
          </li>
        )}
      </ul>
      <p className="mt-2 text-xs text-muted">
        Tracking {rivals.length} of {MAX_RIVALS}. You can change this any time from your dashboard.
      </p>
      {banner}
      <PrimaryButton onClick={onNext} className="mt-7">
        Continue with {rivals.length ? `${rivals.length} competitor${rivals.length === 1 ? "" : "s"}` : "no competitors"} →
      </PrimaryButton>
    </div>
  );
}

function RivalsAside({ rivals, you }: { rivals: Rival[]; you: string }) {
  const shown = rivals.slice(0, 4);
  return (
    <div className="space-y-5">
      <Card>
        <Eyebrow icon={<span aria-hidden>⚑</span>}>Why competitors matter</Eyebrow>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          When someone asks AI for a recommendation, it picks a few names and leaves out everyone else. Tracking your competitors shows you <b className="text-ink">who AI picks instead of you</b>, and what they have that you don&rsquo;t.
        </p>
      </Card>
      <Card>
        <Eyebrow>Who AI names, at a glance</Eyebrow>
        <ul className="mt-5 space-y-3.5">
          {[...shown.slice(0, 2), null, ...shown.slice(2)].map((r, i) => (
            <li key={i} className="grid grid-cols-[120px_1fr] items-center gap-3 text-sm">
              <span className={`truncate text-right ${r ? "text-muted" : "font-bold text-accent"}`}>{r ? r.name : you}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-ink/[.06]">
                <span className={`block h-full rounded-full ${r ? "bg-ink/25" : "bg-accent"}`} style={{ width: r ? `${78 - i * 12}%` : "44%" }} />
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs text-faint">Illustration. Your real share of AI answers appears in your report.</p>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Step 3

function WritingAside() {
  return (
    <Card>
      <Eyebrow icon={<span aria-hidden>◆</span>}>Writing your topics</Eyebrow>
      <ul className="mt-6 space-y-4">
        {[60, 82, 48, 70, 56].map((w, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="size-2.5 rounded-full bg-accent" />
            <span className="shimmer h-3.5 rounded-full" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
          </li>
        ))}
      </ul>
      <p className="mt-6 flex items-center gap-2 border-t border-line pt-4 text-sm text-muted">
        <span className="size-4 animate-spin rounded-full border-2 border-accent/25 border-t-accent" aria-hidden />
        Topics will be ready for your review in a moment
      </p>
    </Card>
  );
}

function TopicsStep({ topics, setTopics, onAdd, onNext, research }: { topics: Topic[]; setTopics: (f: (t: Topic[]) => Topic[]) => void; onAdd: (name: string) => void; onNext: () => void; research: Analysis | null }) {
  const [adding, setAdding] = useState("");
  const on = topics.filter((t) => t.on).length;
  const add = () => {
    const v = adding.trim();
    if (!v || topics.length >= MAX_TOPICS + 4 || on >= MAX_TOPICS) return;
    onAdd(v.slice(0, 60));
    setAdding("");
  };
  return (
    <div>
      <StepHead
        step={2}
        title="Review your topics"
        sub={`These are the things your customers ask AI about, found in our research. Keep up to ${MAX_TOPICS}, switch off any that don’t fit, or add your own.`}
      />
      <ul className="mt-7 space-y-2.5">
        {topics.map((t) => (
          <li key={t.id}>
            <label className={`flex cursor-pointer items-start gap-4 rounded-2xl border p-4 transition ${t.on ? "border-accent/40 bg-card shadow-[0_14px_30px_-26px_rgba(212,80,15,.9)]" : "border-line bg-card/50 opacity-70"}`}>
              <input
                type="checkbox"
                checked={t.on}
                disabled={!t.on && on >= MAX_TOPICS}
                onChange={() => setTopics((all) => all.map((x) => (x.id === t.id ? { ...x, on: !x.on } : x)))}
                className="mt-1 size-5 shrink-0 accent-[#D4500F]"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{t.name}</span>
                  {t.mine && <span className="rounded-full bg-lilac px-2 py-0.5 text-[11px] font-semibold">Yours</span>}
                </span>
                {t.loading ? (
                  <span className="mt-2 flex items-center gap-2 text-sm text-muted">
                    <span className="size-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" aria-hidden /> Writing questions for this topic…
                  </span>
                ) : (
                  t.why && <span className="mt-1 block text-sm leading-relaxed text-muted">{t.why}</span>
                )}
              </span>
              <span className="hidden shrink-0 flex-col items-end gap-1.5 sm:flex">
                <Demand value={t.demand} />
                <span className="text-xs text-faint">{t.questions.length} questions</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-2">
        <input
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          placeholder="Add a topic, e.g. Same-day appointments"
          className="h-12 flex-1 rounded-2xl border border-line bg-white px-4 text-[15px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
          maxLength={60}
          disabled={on >= MAX_TOPICS}
        />
        <button onClick={add} disabled={!adding.trim() || on >= MAX_TOPICS} className="h-12 rounded-2xl bg-black px-5 text-sm font-semibold text-[#FBF7F0] disabled:opacity-40">
          + Add topic
        </button>
      </div>
      {!!research?.sources?.length && <Sources by={research.by ?? []} sources={research.sources} />}
      <PrimaryButton onClick={onNext} disabled={!on || topics.some((t) => t.loading)} className="mt-7">
        Continue with {on} topic{on === 1 ? "" : "s"} →
      </PrimaryButton>
    </div>
  );
}

function Demand({ value }: { value: number }) {
  const bars = Math.max(1, Math.round(value * 4));
  return (
    <span className="flex items-end gap-0.5" title="How often customers ask about this" aria-label={`Demand ${bars} of 4`}>
      {[1, 2, 3, 4].map((b) => (
        <span key={b} className={`w-1.5 rounded-sm ${b <= bars ? "bg-accent" : "bg-ink/10"}`} style={{ height: 5 + b * 3 }} />
      ))}
    </span>
  );
}

function Sources({ by, sources }: { by: string[]; sources: { url: string; title?: string }[] }) {
  return (
    <details className="mt-6 rounded-2xl border border-line bg-card/70 p-4 text-sm">
      <summary className="cursor-pointer font-semibold">
        Where this came from: {sources.length} sources{by.length ? `, researched by ${by.join(" and ")}` : ""}
      </summary>
      <ul className="mt-3 flex flex-wrap gap-2">
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-[260px] items-center gap-1.5 truncate rounded-full border border-line bg-white px-3 py-1 text-xs hover:border-accent" title={s.title ?? s.url}>
              <Favicon domain={hostOf(s.url)} name={hostOf(s.url)} className="size-4" />
              <span className="truncate">{s.title || hostOf(s.url)}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function TopicsAside({ topics }: { topics: Topic[] }) {
  const t = topics.find((x) => x.on && x.questions.length) ?? topics[0];
  return (
    <div className="space-y-5">
      <Card>
        <Eyebrow icon={<span aria-hidden>◆</span>}>What are topics?</Eyebrow>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          Topics are the broad things your customers care about. Each one becomes <b className="text-ink">real questions</b> we put to every AI, so you see where you&rsquo;re recommended and where you&rsquo;re invisible.
        </p>
      </Card>
      {t && (
        <Card>
          <Eyebrow>How a topic becomes questions</Eyebrow>
          <p className="mt-5 flex items-center gap-2 font-semibold">
            <span className="grid size-7 place-items-center rounded-lg bg-accent/10 text-sm text-accent">◆</span>
            {t.name}
          </p>
          <ul className="mt-3 ml-3.5 space-y-2.5 border-l-2 border-line pl-5">
            {t.questions.slice(0, 3).map((q) => (
              <li key={q.id} className="text-sm leading-snug text-ink/80">
                &ldquo;{q.text}&rdquo;
              </li>
            ))}
            {t.questions.length > 3 && <li className="text-xs text-faint italic">+ {t.questions.length - 3} more</li>}
          </ul>
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Step 4

function QuestionsStep({ topics, setTopics, onNext }: { topics: Topic[]; setTopics: (f: (t: Topic[]) => Topic[]) => void; onNext: () => void }) {
  const live = topics.filter((t) => t.on);
  const [open, setOpen] = useState<string | null>(live[0]?.id ?? null);
  const total = countOn(topics);
  const full = total >= MAX_QUESTIONS;
  const update = (tid: string, f: (qs: Q[]) => Q[]) => setTopics((all) => all.map((t) => (t.id === tid ? { ...t, questions: f(t.questions) } : t)));

  return (
    <div>
      <StepHead step={3} title="Review your questions" sub="These are the exact questions we’ll ask every AI, twice each. Edit them, switch them on or off, or write your own in your customers’ words." />
      <div className="sticky top-3 z-10 mt-6 flex items-center justify-between rounded-2xl border border-line bg-card/95 px-4 py-3 backdrop-blur">
        <span className="text-sm font-semibold">
          <span className={full ? "text-accent" : ""}>{total}</span> of {MAX_QUESTIONS} questions selected
        </span>
        <span className="h-2 w-32 overflow-hidden rounded-full bg-ink/[.07]">
          <span className="block h-full rounded-full bg-accent transition-all" style={{ width: `${(total / MAX_QUESTIONS) * 100}%` }} />
        </span>
      </div>
      <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-card">
        {live.map((t) => {
          const n = t.questions.filter((q) => q.on).length;
          const isOpen = open === t.id;
          return (
            <section key={t.id} className="border-b border-line last:border-b-0">
              <button onClick={() => setOpen(isOpen ? null : t.id)} className="flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-cream2/60" aria-expanded={isOpen}>
                <span className={`text-muted transition ${isOpen ? "rotate-90" : ""}`} aria-hidden>
                  ›
                </span>
                <span className="flex-1 font-semibold">{t.name}</span>
                <span className="text-sm text-muted">
                  {n} of {t.questions.length}
                </span>
              </button>
              {isOpen && (
                <div className="pb-2">
                  {t.questions.map((q) => (
                    <QuestionRow
                      key={q.id}
                      q={q}
                      canTurnOn={!full}
                      onToggle={() => update(t.id, (qs) => qs.map((x) => (x.id === q.id ? { ...x, on: !x.on } : x)))}
                      onEdit={(text) => update(t.id, (qs) => qs.map((x) => (x.id === q.id ? { ...x, text, mine: true } : x)))}
                      onRemove={() => update(t.id, (qs) => qs.filter((x) => x.id !== q.id))}
                    />
                  ))}
                  <AddQuestion disabled={full} onAdd={(text) => update(t.id, (qs) => [...qs, { id: uid(), text, intent: "recommend", weight: 0.7, basis: "Added by you", on: true, mine: true }])} />
                </div>
              )}
            </section>
          );
        })}
      </div>
      {full && <p className="mt-3 text-sm text-muted">That&rsquo;s the most one scan asks. Switch one off to add another.</p>}
      <PrimaryButton onClick={onNext} disabled={total < 3} className="mt-7">
        Continue with {total} questions →
      </PrimaryButton>
      {total < 3 && <p className="mt-3 text-center text-sm text-muted">Pick at least 3 questions.</p>}
    </div>
  );
}

function QuestionRow({ q, canTurnOn, onToggle, onEdit, onRemove }: { q: Q; canTurnOn: boolean; onToggle: () => void; onEdit: (t: string) => void; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(q.text);
  if (editing) {
    return (
      <div className="mx-3 my-2 rounded-xl border border-accent/40 bg-cream2 p-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={260} autoFocus className="w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none" />
        <div className="mt-2 flex justify-end gap-2">
          <button onClick={() => (setText(q.text), setEditing(false))} className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted hover:text-ink">
            Cancel
          </button>
          <button
            onClick={() => {
              if (text.trim().length >= 8) onEdit(text.trim());
              setEditing(false);
            }}
            className="rounded-full bg-black px-4 py-1.5 text-sm font-semibold text-[#FBF7F0]"
          >
            Save
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className={`group flex items-start gap-3 px-4 py-2.5 ${q.on ? "" : "opacity-55"}`}>
      <input type="checkbox" checked={q.on} disabled={!q.on && !canTurnOn} onChange={onToggle} className="mt-1 size-[18px] shrink-0 accent-[#D4500F]" aria-label="Ask this question" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug">{q.text}</p>
        <p className="mt-1 text-xs text-faint">{q.mine ? "Written by you" : q.basis}</p>
      </div>
      <div className="flex shrink-0 gap-1 opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        <button onClick={() => setEditing(true)} className="rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-cream hover:text-ink">
          Edit
        </button>
        <button onClick={onRemove} className="rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-bad/10 hover:text-bad" aria-label="Delete question">
          Delete
        </button>
      </div>
    </div>
  );
}

function AddQuestion({ disabled, onAdd }: { disabled: boolean; onAdd: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} disabled={disabled} className="mx-4 my-2 text-sm font-semibold text-accent hover:underline disabled:text-faint disabled:no-underline">
        + Add your own question
      </button>
    );
  }
  const save = () => {
    if (text.trim().length >= 8) onAdd(text.trim());
    setText("");
    setOpen(false);
  };
  return (
    <div className="mx-3 my-2 flex gap-2">
      <input
        value={text}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), save())}
        placeholder="Ask it the way a customer would…"
        maxLength={260}
        className="h-11 flex-1 rounded-xl border border-line bg-white px-3.5 text-[15px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
      />
      <button onClick={save} className="h-11 rounded-xl bg-black px-4 text-sm font-semibold text-[#FBF7F0]">
        Add
      </button>
      <button onClick={() => setOpen(false)} className="h-11 rounded-xl border border-line px-3 text-sm font-semibold">
        Cancel
      </button>
    </div>
  );
}

function QuestionsAside({ topics, rivals, you, engines }: { topics: Topic[]; rivals: Rival[]; you: string; engines: EngineId[] }) {
  const q = topics.find((t) => t.on)?.questions.find((x) => x.on);
  return (
    <Card className="p-0">
      <div className="p-6">
        <Eyebrow icon={<span aria-hidden>❝</span>}>What are questions?</Eyebrow>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          The <b className="text-ink">exact words</b> a customer types into AI. For each one we record which businesses AI recommends, in what order, and which websites it trusts.
        </p>
      </div>
      <div className="border-t border-line p-6">
        <p className="text-sm font-semibold">How it works</p>
        <div className="mt-3 rounded-2xl bg-cream2 p-4">
          <p className="text-xs text-muted">A customer asks AI:</p>
          <p className="mt-1 font-semibold leading-snug">&ldquo;{q?.text ?? "Who’s the best in town for this?"}&rdquo;</p>
        </div>
        <p className="my-2 text-center text-muted" aria-hidden>↓</p>
        <div className="rounded-2xl bg-cream2 p-4">
          <p className="text-xs text-muted">AI recommends:</p>
          <ol className="mt-2 space-y-2 text-sm">
            {[rivals[0]?.name, rivals[1]?.name].map((n, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="w-5 text-faint">#{i + 1}</span>
                {n ? <span className="text-ink/70">{n}</span> : <span className="h-3 w-28 rounded-full bg-ink/10" />}
              </li>
            ))}
            <li className="-mx-2 flex items-center gap-3 rounded-xl bg-accent/10 px-2 py-1.5 font-semibold text-accent">
              <span className="w-5">#?</span>
              {you}
              <span className="ml-auto text-xs">That&rsquo;s you</span>
            </li>
          </ol>
        </div>
      </div>
      <div className="border-t border-line p-6">
        <p className="text-sm text-muted">This happens on {engines.length} AI platforms, for every question:</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {engines.map((e) => (
            <span key={e} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
              <EngineLogo engine={e} className="size-4" />
              {ENGINE_LABELS[e]}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Step 5

function NextStep({ analysis, questions, engines, rivals, starting, onStart, banner }: { analysis: Analysis; questions: number; engines: EngineId[]; rivals: number; starting: boolean; onStart: () => void; banner: React.ReactNode }) {
  const steps = [
    { when: "Right now", title: `${questions} questions go live on ${engines.length} AIs`, body: `We ask ${engines.map((e) => ENGINE_SHORT[e]).join(", ")} every question twice, and log every business they name and every source they cite.`, tone: "bg-accent" },
    { when: "In about 2 minutes", title: "Your AI Visibility Score", body: `Where you rank against ${rivals ? `your ${rivals} competitors` : "your competitors"}, which questions you win and lose, and which websites AI trusts in your market.`, tone: "bg-good" },
    { when: "Then", title: "Your fix list, done for you", body: "The exact changes that get you recommended: website fixes, a review-built site AI can quote, and the pages to get listed on. Pro does them for you, and re-checks every week.", tone: "bg-[#7b5cd6]" },
  ];
  return (
    <div>
      <p className="text-xs font-bold tracking-[.14em] text-accent uppercase">{analysis.existing ? "Welcome back" : "What happens next"}</p>
      <h1 className="mt-3 font-display text-[clamp(30px,4vw,44px)] leading-[1.04] font-bold tracking-[-.02em] text-balance">
        {analysis.existing ? `Re-scan ${analysis.business.name}` : "Your score in about two minutes"}
      </h1>
      <p className="mt-3 text-[17px] text-muted">
        {analysis.existing ? "You already track this business, so we’ll ask the same questions as last time. That keeps your scores comparable." : "Here’s what starts the moment you press the button."}
      </p>
      <ol className="relative mt-8 space-y-7 before:absolute before:top-3 before:bottom-3 before:left-[11px] before:w-0.5 before:bg-line">
        {steps.map((s) => (
          <li key={s.title} className="relative pl-10">
            <span className={`absolute top-0.5 left-0 grid size-6 place-items-center rounded-full ${s.tone} text-xs text-white ring-4 ring-cream2`}>✓</span>
            <p className="text-xs font-bold tracking-[.12em] text-muted uppercase">{s.when}</p>
            <p className="mt-1 font-display text-lg font-bold">{s.title}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.body}</p>
          </li>
        ))}
      </ol>
      {banner}
      <PrimaryButton onClick={onStart} busy={starting} disabled={starting} className="mt-9">
        {starting ? "Starting your scan…" : "Get my AI Visibility Score →"}
      </PrimaryButton>
      <Link
        href={`/plans?${new URLSearchParams({ q: String(Math.max(questions, 3)), e: engines.join(",") })}`}
        className="mt-3 flex h-12 w-full items-center justify-center rounded-full border border-line bg-card text-[15px] font-semibold hover:border-ink/30"
      >
        Track this automatically: start a 7-day free trial
      </Link>
      <p className="mt-3 text-center text-sm text-muted">
        {analysis.cost > 0 || (analysis.creditsPerQuestion ?? 0) > 0 ? "Included in your plan." : "Your first scan is free. No card needed."}
      </p>
    </div>
  );
}

function NextAside({ analysis, rivals }: { analysis: Analysis; rivals: Rival[] }) {
  const rows = useMemo(() => {
    const list = rivals.slice(0, 4).map((r) => ({ name: r.website ?? r.name, domain: r.website, you: false }));
    const you = { name: hostOf(analysis.business.website) || analysis.business.name, domain: hostOf(analysis.business.website), you: true };
    list.splice(Math.min(2, list.length), 0, you);
    return list;
  }, [rivals, analysis]);
  return (
    <div>
      <div className="rounded-[22px] border border-line bg-[#e9e4da] p-2.5 shadow-[0_40px_90px_-50px_rgba(21,19,15,.6)]">
        <div className="flex items-center gap-2 px-2 pt-1 pb-2.5">
          <span className="size-2.5 rounded-full bg-[#e5675b]" />
          <span className="size-2.5 rounded-full bg-[#e9b949]" />
          <span className="size-2.5 rounded-full bg-[#5fbf6b]" />
          <span className="ml-2 flex-1 truncate rounded-full bg-white/80 px-3 py-1 text-center text-xs text-muted">visibloom · your report</span>
        </div>
        <div className="rounded-2xl bg-card p-6">
          <p className="text-center font-display text-xl font-bold text-balance">AI already has favorites in your market</p>
          <p className="mt-1 text-center text-sm text-muted">Your scan shows where you rank among them.</p>
          <ul className="mt-5 space-y-2">
            {rows.map((r, i) => (
              <li key={i} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${r.you ? "border border-accent/40 bg-accent/[.06]" : ""}`}>
                <span className="w-6 text-xs text-faint blur-[3px] select-none">#{i + 1}</span>
                <Favicon domain={r.domain} name={r.name} className="size-7" />
                <span className={`min-w-0 flex-1 truncate text-sm ${r.you ? "font-bold" : ""}`}>{r.name}</span>
                {r.you ? (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <span className="rounded-md bg-accent/15 px-1.5 py-0.5">YOU</span> 🔒 Locked
                  </span>
                ) : (
                  <span className="shimmer h-2.5 rounded-full" style={{ width: `${88 - i * 14}px` }} />
                )}
              </li>
            ))}
          </ul>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-5">
            <div>
              <p className="text-[11px] font-bold tracking-[.12em] text-muted uppercase">You&rsquo;ll see</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                <li>✦ Your score, 0–100</li>
                <li>✦ Who AI names instead</li>
                <li>✦ The sites AI trusts</li>
              </ul>
            </div>
            <div className="rounded-xl bg-accent/[.07] p-3">
              <p className="text-[11px] font-bold tracking-[.12em] text-accent uppercase">With Pro</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                <li>✦ Weekly tracking</li>
                <li>✦ Fixes done for you</li>
                <li>✦ Review-built website</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto h-6 w-24 bg-[#ddd6c9]" />
      <div className="mx-auto h-2 w-48 rounded-full bg-[#d3cbbd]" />
    </div>
  );
}
