"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { confetti } from "@/components/app/motion";
import { CREDIT_COSTS } from "@/lib/billing/plans";
import { TEMPLATES, TEMPLATE_IDS } from "@/lib/sites/themes";
import { SITE_TIERS, type Tier } from "@/lib/sites/tiers";
import type { SiteContent, SiteRow, TemplateId } from "@/lib/sites/types";
import { card } from "./executive";

export type WebsiteData = {
  site: SiteRow | null;
  url: string | null;
  tier: Tier;
  toWin: string[];
  hasScan: boolean;
  domainsReady: boolean;
  sitesRoot: string | null;
};

type Tab = "design" | "content" | "seo" | "domain";
type DnsRecord = { type: string; name: string; value: string; why: string };

async function call<T>(url: string, method: string, body?: unknown): Promise<T & { error?: string; needCredits?: boolean; upgrade?: boolean }> {
  const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  return res.json().catch(() => ({ error: "Something went wrong. Please try again." }));
}

export function WebsiteView({ data, locationId, locationName }: { data: WebsiteData; locationId: string; locationName: string }) {
  const router = useRouter();
  const [site, setSite] = useState<SiteRow | null>(data.site);
  const [tab, setTab] = useState<Tab>("design");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string; billing?: boolean } | null>(null);
  const [v, setV] = useState(0); // bump to reload previews

  const fail = (r: { error?: string; needCredits?: boolean; upgrade?: boolean }) => setMsg({ tone: "bad", text: r.error ?? "Something went wrong.", billing: r.needCredits || r.upgrade });

  const build = async () => {
    setBusy("build");
    setMsg(null);
    const r = await call<{ site: SiteRow }>("/api/sites", "POST", { locationId });
    setBusy(null);
    if (r.error) return fail(r);
    setSite(r.site);
    setV((x) => x + 1);
    if (!data.site) confetti();
    setMsg({ tone: "good", text: data.site || site ? "Rewritten from your latest reviews and scan." : "Your website is ready. Pick a design, then publish." });
    router.refresh();
  };

  const patch = async (body: Record<string, unknown>, ok?: string) => {
    if (!site) return null;
    setBusy("save");
    setMsg(null);
    const r = await call<{ site: SiteRow; url: string }>(`/api/sites/${site.id}`, "PATCH", body);
    setBusy(null);
    if (r.error) {
      fail(r);
      return null;
    }
    setSite(r.site);
    setV((x) => x + 1);
    if (ok) setMsg({ tone: "good", text: ok });
    router.refresh();
    return r.site;
  };

  if (!data.hasScan) {
    return (
      <div className={`${card} p-8 text-center`}>
        <h2 className="font-display text-2xl font-bold">Scan {locationName} first</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">Your website is written from what the scan learns: your Google reviews, services and the questions customers ask AI.</p>
        <Link href="/scan" className="mt-5 inline-flex h-11 items-center rounded-full bg-accent px-5 font-semibold text-white">Run a scan</Link>
      </div>
    );
  }

  if (!site) return <BuildHero busy={busy === "build"} onBuild={build} msg={msg} name={locationName} />;

  const limits = SITE_TIERS[data.tier];
  const url = data.url ?? "";
  const previewSrc = `/preview/site/${site.id}?v=${v}`;

  return (
    <div className="space-y-5">
      {/* status bar */}
      <div className={`${card} flex flex-wrap items-center gap-4 p-5`}>
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${site.published ? "bg-good/10 text-good" : "bg-cream2 text-muted"}`}>
          <span className={`size-2 rounded-full ${site.published ? "bg-good" : "bg-faint"}`} /> {site.published ? "Live" : "Draft"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{site.published ? <a href={url} target="_blank" rel="noopener" className="hover:underline">{url.replace(/^https?:\/\//, "")}</a> : <span className="text-muted">{url.replace(/^https?:\/\//, "")}</span>}</p>
          <p className="text-xs text-muted">{TEMPLATES[site.template].name} · {TEMPLATES[site.template].palettes.find((p) => p.id === site.palette)?.name} · written {site.content.generatedBy === "ai" ? "by AI from your reviews" : "from your Google profile"}</p>
        </div>
        <Link href={`/studio/${site.id}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-white hover:bg-ink/85"><span className="text-accent" aria-hidden>✦</span> Open Website Studio</Link>
        <a href={previewSrc} target="_blank" rel="noopener" className="h-10 rounded-full border border-line bg-white px-4 text-sm font-semibold leading-10 hover:border-accent/40">Open preview</a>
        <button onClick={build} disabled={!!busy} className="h-10 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-accent/40 disabled:opacity-60" title={`Rewrite all copy from your latest reviews (${CREDIT_COSTS.siteRewrite} credits)`}>
          {busy === "build" ? "Rewriting…" : `Rewrite with AI · ${CREDIT_COSTS.siteRewrite} cr`}
        </button>
        {limits.publish ? (
          <button onClick={() => patch({ published: !site.published }, site.published ? "Your site is offline." : "Your site is live.").then((s) => s?.published && confetti())} disabled={!!busy} className={`h-10 rounded-full px-5 text-sm font-bold text-white disabled:opacity-60 ${site.published ? "bg-ink" : "bg-accent hover:bg-accent2"}`}>
            {site.published ? "Unpublish" : "Publish"}
          </button>
        ) : (
          <Link href={`/dashboard?view=billing&loc=${locationId}`} className="h-10 rounded-full bg-accent px-5 text-sm font-bold leading-10 text-white">Upgrade to publish</Link>
        )}
      </div>

      {msg && (
        <p className={`rounded-2xl px-4 py-3 text-sm font-medium ${msg.tone === "good" ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>
          {msg.text} {msg.billing && <Link href="/dashboard?view=billing" className="underline">Go to billing</Link>}
        </p>
      )}

      <div className="flex gap-1 overflow-x-auto rounded-full border border-line bg-white p-1 text-sm font-semibold sm:w-fit">
        {(
          [
            ["design", "Design"],
            ["content", "Content"],
            ["seo", "SEO autopilot"],
            ["domain", "Domain"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`h-9 shrink-0 rounded-full px-4 ${tab === id ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "design" && <DesignTab site={site} busy={!!busy} onPick={(template, palette) => patch({ template, palette }, `Design changed to ${TEMPLATES[template].name}.`)} previewSrc={previewSrc} />}
      {tab === "content" && <ContentTab key={site.updated_at} site={site} busy={busy === "save"} onSave={(content) => patch({ content }, "Saved.")} />}
      {tab === "seo" && <SeoTab site={site} data={data} url={url} onSite={(s) => (setSite(s), setV((x) => x + 1), router.refresh())} onMsg={setMsg} />}
      {tab === "domain" && <DomainTab site={site} data={data} onSite={(s) => (setSite(s), router.refresh())} onSlug={(slug) => patch({ slug }, "Address updated.")} locationId={locationId} />}
    </div>
  );
}

/* --------------------------------------------------------------- build */

function BuildHero({ busy, onBuild, msg, name }: { busy: boolean; onBuild: () => void; msg: { tone: string; text: string } | null; name: string }) {
  const steps = ["Reading your Google reviews", "Finding what customers praise", "Writing your pages", "Adding schema so AI can quote you", "Designing your site"];
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 6000);
    return () => clearInterval(t);
  }, [busy, steps.length]);
  return (
    <div className="overflow-hidden rounded-[26px] bg-[#16110D] text-white">
      <div className="grid gap-8 p-8 sm:p-10 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <p className="text-xs font-bold tracking-[.16em] text-accent uppercase">Review-built website</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-[40px]">A website for {name}, written from what customers already say.</h2>
          <p className="mt-4 max-w-lg text-white/70">Real Google reviews, quoted word for word. Services, FAQ and areas in plain language. Schema, sitemap and llms.txt so ChatGPT, Gemini and Perplexity can read and quote it. Four designs to choose from.</p>
          <button onClick={onBuild} disabled={busy} className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-bold text-white shadow-[0_12px_30px_-12px_rgba(242,100,30,.9)] hover:bg-accent2 disabled:opacity-70">
            {busy ? "Building…" : "Build my website · free"}
          </button>
          {msg && <p className={`mt-4 text-sm ${msg.tone === "bad" ? "text-[#FF9C8A]" : "text-[#8FE3B8]"}`}>{msg.text}</p>}
        </div>
        <ul className="space-y-3 self-center">
          {steps.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition ${busy && i <= step ? "bg-white/10 text-white" : "bg-white/[.04] text-white/50"}`}>
              <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${busy && i < step ? "bg-good text-white" : busy && i === step ? "animate-pulse bg-accent text-white" : "bg-white/10"}`}>{busy && i < step ? "✓" : i + 1}</span>
              {s}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- design */

function Thumb({ src, label }: { src: string; label: string }) {
  // A real render of the site, scaled down: 1280px wide into the card.
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line bg-cream2">
      <iframe src={src} title={label} loading="lazy" tabIndex={-1} className="pointer-events-none absolute top-0 left-0 h-[800px] w-[1280px] origin-top-left scale-[.2] sm:scale-[.215] xl:scale-[.2]" />
    </div>
  );
}

function DesignTab({ site, busy, onPick, previewSrc }: { site: SiteRow; busy: boolean; onPick: (t: TemplateId, p: string) => void; previewSrc: string }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TEMPLATE_IDS.map((t) => {
          const T = TEMPLATES[t];
          const active = site.template === t;
          return (
            <div key={t} className={`${card} p-3 ${active ? "ring-2 ring-accent" : ""}`}>
              <Thumb src={`/preview/site/${site.id}?t=${t}&p=${active ? site.palette : "a"}`} label={T.name} />
              <div className="mt-3 flex items-start justify-between gap-2 px-1">
                <div>
                  <p className="font-display text-lg font-bold">{T.name}</p>
                  <p className="text-xs text-muted">{T.bestFor}</p>
                </div>
                {active && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-bold text-accent">In use</span>}
              </div>
              <div className="mt-3 flex items-center gap-2 px-1 pb-1">
                {T.palettes.map((p) => (
                  <button
                    key={p.id}
                    disabled={busy}
                    onClick={() => onPick(t, p.id)}
                    title={`${T.name} · ${p.name}`}
                    className={`grid size-8 place-items-center rounded-full border-2 transition hover:scale-110 ${active && site.palette === p.id ? "border-ink" : "border-transparent"}`}
                  >
                    <span className="block size-6 rounded-full" style={{ background: `linear-gradient(135deg, ${p.vars.bg} 0 50%, ${p.vars.accent} 50% 100%)`, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.12)" }} />
                  </button>
                ))}
                <span className="ml-auto text-xs text-muted">{active ? TEMPLATES[t].palettes.find((p) => p.id === site.palette)?.name : "Tap a color"}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`${card} p-3 sm:p-4`}>
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="font-semibold">Live preview</p>
          <div className="flex rounded-full bg-cream2 p-1 text-xs font-semibold">
            {(["desktop", "mobile"] as const).map((d) => (
              <button key={d} onClick={() => setDevice(d)} className={`rounded-full px-3 py-1.5 capitalize ${device === d ? "bg-white shadow-sm" : "text-muted"}`}>{d}</button>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line bg-cream2">
          <iframe key={previewSrc + device} src={previewSrc} title="Your website" className={`mx-auto block h-[760px] bg-white transition-all ${device === "mobile" ? "my-4 w-[390px] rounded-[28px] border-8 border-ink" : "w-full"}`} />
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- content */

const input = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function ContentTab({ site, busy, onSave }: { site: SiteRow; busy: boolean; onSave: (c: Partial<SiteContent>) => void }) {
  const [c, setC] = useState<SiteContent>(site.content);
  const set = <K extends keyof SiteContent>(k: K, v: SiteContent[K]) => setC((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(c) !== JSON.stringify(site.content);
  const hidden = site.content.reviews.filter((r) => !c.reviews.some((x) => x.quote === r.quote));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <section className={`${card} space-y-4 p-6`}>
          <h3 className="font-display text-lg font-bold">Hero</h3>
          <Field label="Small line above the headline"><input className={input} value={c.tagline} maxLength={120} onChange={(e) => set("tagline", e.target.value)} /></Field>
          <Field label="Headline"><input className={input} value={c.headline} maxLength={120} onChange={(e) => set("headline", e.target.value)} /></Field>
          <Field label="Intro"><textarea className={input} rows={3} value={c.subheadline} maxLength={400} onChange={(e) => set("subheadline", e.target.value)} /></Field>
          <Field label="Button label"><input className={input} value={c.cta} maxLength={40} onChange={(e) => set("cta", e.target.value)} /></Field>
        </section>

        <section className={`${card} space-y-4 p-6`}>
          <h3 className="font-display text-lg font-bold">About</h3>
          {c.about.map((p, i) => (
            <textarea key={i} className={input} rows={3} value={p} onChange={(e) => set("about", c.about.map((x, j) => (j === i ? e.target.value : x)))} />
          ))}
        </section>

        <ListEditor
          title="Services"
          items={c.services.map((s) => [s.name, s.description])}
          labels={["Service", "One-line description"]}
          onChange={(rows) => set("services", rows.map(([name, description]) => ({ name, description })))}
          max={12}
        />
        <ListEditor
          title="Why customers choose you"
          items={c.highlights.map((h) => [h.title, h.body])}
          labels={["Title", "What customers say"]}
          onChange={(rows) => set("highlights", rows.map(([title, body]) => ({ title, body })))}
          max={4}
        />
        <ListEditor title="FAQ" items={c.faqs.map((f) => [f.q, f.a])} labels={["Question", "Answer"]} onChange={(rows) => set("faqs", rows.map(([q, a]) => ({ q, a })))} max={12} long />

        <section className={`${card} space-y-3 p-6`}>
          <div>
            <h3 className="font-display text-lg font-bold">Reviews on the site</h3>
            <p className="text-sm text-muted">Quoted word for word from Google, so they can be hidden or reordered but never edited.</p>
          </div>
          {c.reviews.map((r, i) => (
            <div key={r.quote} className="flex gap-3 rounded-2xl border border-line p-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm">&ldquo;{r.quote}&rdquo;</p>
                <p className="mt-1 text-xs text-muted">{r.author ?? "Google reviewer"} · {"★".repeat(r.rating)}</p>
              </div>
              <div className="flex shrink-0 flex-col gap-1 text-xs font-semibold">
                <button disabled={i === 0} onClick={() => set("reviews", swap(c.reviews, i, i - 1))} className="rounded-lg px-2 py-1 hover:bg-cream2 disabled:opacity-30">↑</button>
                <button onClick={() => set("reviews", c.reviews.filter((_, j) => j !== i))} className="rounded-lg px-2 py-1 text-bad hover:bg-bad/10">Hide</button>
              </div>
            </div>
          ))}
          {hidden.map((r) => (
            <button key={r.quote} onClick={() => set("reviews", [...c.reviews, r])} className="block w-full truncate rounded-xl bg-cream2 px-3 py-2 text-left text-xs text-muted hover:text-ink">
              + Show again: &ldquo;{r.quote}&rdquo;
            </button>
          ))}
        </section>
      </div>

      <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <section className={`${card} space-y-4 p-6`}>
          <h3 className="font-display text-lg font-bold">Search & AI</h3>
          <Field label="Page title" hint={`${c.seo.title.length}/60`}><input className={input} value={c.seo.title} maxLength={70} onChange={(e) => set("seo", { ...c.seo, title: e.target.value })} /></Field>
          <Field label="Description" hint={`${c.seo.description.length}/155`}><textarea className={input} rows={3} value={c.seo.description} maxLength={170} onChange={(e) => set("seo", { ...c.seo, description: e.target.value })} /></Field>
          <Field label="Areas you serve" hint="Comma separated"><input className={input} value={c.areas.join(", ")} onChange={(e) => set("areas", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} /></Field>
          <label className="flex items-center gap-3 text-sm font-semibold">
            <input type="checkbox" checked={c.showPhotos} onChange={(e) => set("showPhotos", e.target.checked)} className="size-4 accent-[#F2641E]" /> Show photos from Google
          </label>
        </section>
        <button disabled={!dirty || busy} onClick={() => onSave(c)} className="h-12 w-full rounded-full bg-accent font-bold text-white shadow-[0_12px_30px_-14px_rgba(242,100,30,.9)] hover:bg-accent2 disabled:opacity-50">
          {busy ? "Saving…" : dirty ? "Save changes" : "All changes saved"}
        </button>
        {dirty && <button onClick={() => setC(site.content)} className="w-full text-sm font-semibold text-muted hover:text-ink">Discard changes</button>}
      </div>
    </div>
  );
}

const swap = <T,>(a: T[], i: number, j: number) => {
  const b = [...a];
  [b[i], b[j]] = [b[j], b[i]];
  return b;
};

function ListEditor({ title, items, labels, onChange, max, long }: { title: string; items: [string, string][]; labels: [string, string]; onChange: (rows: [string, string][]) => void; max: number; long?: boolean }) {
  return (
    <section className={`${card} space-y-3 p-6`}>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">{title}</h3>
        {items.length < max && (
          <button onClick={() => onChange([...items, ["", ""]])} className="rounded-full bg-cream2 px-3 py-1.5 text-xs font-bold hover:bg-accent/10 hover:text-accent">+ Add</button>
        )}
      </div>
      {items.map(([a, b], i) => (
        <div key={i} className="grid gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1fr_auto]">
          <div className="space-y-2">
            <input className={input} placeholder={labels[0]} value={a} onChange={(e) => onChange(items.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))} />
            <textarea className={input} rows={long ? 3 : 2} placeholder={labels[1]} value={b} onChange={(e) => onChange(items.map((r, j) => (j === i ? [r[0], e.target.value] : r)))} />
          </div>
          <div className="flex gap-1 text-xs font-semibold sm:flex-col">
            <button disabled={i === 0} onClick={() => onChange(swap(items, i, i - 1))} className="rounded-lg px-2 py-1 hover:bg-cream2 disabled:opacity-30">↑</button>
            <button onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-lg px-2 py-1 text-bad hover:bg-bad/10">Remove</button>
          </div>
        </div>
      ))}
    </section>
  );
}

/* --------------------------------------------------------------- SEO autopilot */

function SeoTab({ site, data, url, onSite, onMsg }: { site: SiteRow; data: WebsiteData; url: string; onSite: (s: SiteRow) => void; onMsg: (m: { tone: "good" | "bad"; text: string; billing?: boolean } | null) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const limits = SITE_TIERS[data.tier];
  const [now] = useState(Date.now);
  const monthPages = site.content.pages.filter((p) => now - new Date(p.createdAt).getTime() < 30 * 86_400_000).length;
  const left = Math.max(0, limits.pagesPerMonth - monthPages);
  const base = site.published ? url : `/preview/site/${site.id}`;

  const write = async (prompt: string) => {
    setBusy(prompt);
    onMsg(null);
    const r = await call<{ site: SiteRow; page: { title: string } }>(`/api/sites/${site.id}/pages`, "POST", { prompt });
    setBusy(null);
    if (r.error) return onMsg({ tone: "bad", text: r.error, billing: r.needCredits || r.upgrade });
    onSite(r.site);
    setQuestion("");
    onMsg({ tone: "good", text: `Published “${r.page.title}”.` });
  };
  const remove = async (slug: string) => {
    const r = await call<{ site: SiteRow }>(`/api/sites/${site.id}/pages?slug=${encodeURIComponent(slug)}`, "DELETE");
    if (r.site) onSite(r.site);
  };
  const runNow = async () => {
    setBusy("run");
    onMsg(null);
    const r = await call<{ actions: string[]; site: SiteRow }>(`/api/sites/${site.id}/automate`, "POST");
    setBusy(null);
    if (r.error) return onMsg({ tone: "bad", text: r.error, billing: r.upgrade });
    onSite(r.site);
    onMsg({ tone: "good", text: r.actions.length ? `Done: ${r.actions.join(" · ")}` : "Nothing needed changing." });
  };

  const checks: [string, boolean, string?][] = [
    ["LocalBusiness schema with reviews, hours & services", true],
    ["FAQPage schema", site.content.faqs.length > 0],
    ["sitemap.xml", true, `${base}/sitemap.xml`],
    ["llms.txt for AI assistants", true, `${base}/llms.txt`],
    ["robots.txt welcomes AI crawlers", true, `${base}/robots.txt`],
    ["Instant indexing (IndexNow)", limits.indexNow],
    ["Answer pages for questions you're missing", site.content.pages.length > 0],
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        <section className={`${card} p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold">AI answer pages</h3>
              <p className="text-sm text-muted">One page per question customers ask AI, where you aren&rsquo;t being named yet. Facts and reviews only.</p>
            </div>
            <span className="rounded-full bg-cream2 px-3 py-1 text-xs font-bold">{limits.pagesPerMonth ? `${left} of ${limits.pagesPerMonth} left this month` : "Pro & Growth"}</span>
          </div>

          {data.toWin.length > 0 && (
            <div className="mt-5 space-y-2">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">Questions where AI doesn&rsquo;t name you</p>
              {data.toWin.slice(0, 6).map((p) => (
                <div key={p} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">&ldquo;{p}&rdquo;</span>
                  <button onClick={() => write(p)} disabled={!!busy || !limits.publish} className="shrink-0 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40">
                    {busy === p ? "Writing…" : left > 0 ? "Write page" : `Write · ${CREDIT_COSTS.answerPage} cr`}
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={(e) => (e.preventDefault(), question.trim() && write(question.trim()))} className="mt-4 flex gap-2">
            <input className={input} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Or type any question, e.g. “Who does same-day crowns in Austin?”" maxLength={200} disabled={!limits.publish} />
            <button disabled={!!busy || !question.trim() || !limits.publish} className="shrink-0 rounded-xl bg-accent px-4 text-sm font-bold text-white disabled:opacity-40">{busy === question.trim() ? "Writing…" : "Write"}</button>
          </form>

          {site.content.pages.length > 0 && (
            <ul className="mt-5 divide-y divide-line border-t border-line">
              {site.content.pages.map((p) => (
                <li key={p.slug} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <a href={`${base}/${p.slug}`} target="_blank" rel="noopener" className="block truncate text-sm font-semibold hover:underline">{p.title}</a>
                    <p className="text-xs text-muted">/{p.slug} · {new Date(p.createdAt).toLocaleDateString()}</p>
                  </div>
                  <button onClick={() => remove(p.slug)} className="text-xs font-semibold text-muted hover:text-bad">Remove</button>
                </li>
              ))}
            </ul>
          )}
          {!limits.publish && <UpgradeNote />}
        </section>

        <section className={`${card} p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold">Autopilot activity</h3>
              <p className="text-sm text-muted">{site.automated_at ? `Last run ${new Date(site.automated_at).toLocaleString()}. Runs every day.` : limits.publish ? "Runs every day once your site is live." : "Starts with Pro or Growth."}</p>
            </div>
            {limits.publish && (
              <button onClick={runNow} disabled={!!busy} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold hover:border-accent/40 disabled:opacity-60">{busy === "run" ? "Running…" : "Run now"}</button>
            )}
          </div>
          {site.automation.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-cream2 p-4 text-sm text-muted">Nothing yet. Each run shows up here: review syncs, new pages and re-crawl requests.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {site.automation.slice(0, 10).map((r) => (
                <li key={r.at} className="rounded-2xl border border-line p-3.5">
                  <p className="text-xs font-bold text-muted">{new Date(r.at).toLocaleString()}</p>
                  <ul className="mt-1.5 space-y-1 text-sm">{r.actions.map((a, i) => <li key={i}>• {a}</li>)}</ul>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="space-y-5">
        <section className={`${card} p-6`}>
          <h3 className="font-display text-lg font-bold">AI-readiness</h3>
          <ul className="mt-3 space-y-2.5 text-sm">
            {checks.map(([label, ok, href]) => (
              <li key={label} className="flex items-start gap-2.5">
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${ok ? "bg-good/15 text-good" : "bg-cream2 text-faint"}`}>{ok ? "✓" : "–"}</span>
                {href && site.published ? <a href={href} target="_blank" rel="noopener" className="hover:underline">{label}</a> : <span className={ok ? "" : "text-muted"}>{label}</span>}
              </li>
            ))}
          </ul>
        </section>
        <PlanLadder tier={data.tier} />
      </div>
    </div>
  );
}

function PlanLadder({ tier }: { tier: Tier }) {
  return (
    <section className={`${card} p-6`}>
      <h3 className="font-display text-lg font-bold">What your plan automates</h3>
      <div className="mt-4 space-y-4">
        {(["starter", "pro", "growth", "agency"] as const).map((t) => (
          <div key={t} className={`rounded-2xl border p-4 ${tier === t ? "border-accent bg-accent/[.04]" : "border-line"}`}>
            <p className="flex items-center justify-between font-bold capitalize">
              {t} {tier === t && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] text-white">Your plan</span>}
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted">{SITE_TIERS[t].features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
          </div>
        ))}
        {tier === "free" && <UpgradeNote />}
      </div>
    </section>
  );
}

function UpgradeNote() {
  return (
    <p className="mt-4 rounded-2xl bg-accent/[.07] p-4 text-sm">
      <b>Free includes your report and a website preview.</b> Pro puts the site live on your own domain and switches on the SEO autopilot.{" "}
      <Link href="/dashboard?view=billing" className="font-bold text-accent underline">See plans</Link>
    </p>
  );
}

/* --------------------------------------------------------------- domain */

function DomainTab({ site, data, onSite, onSlug, locationId }: { site: SiteRow; data: WebsiteData; onSite: (s: SiteRow) => void; onSlug: (slug: string) => void; locationId: string }) {
  const [domain, setDomain] = useState(site.custom_domain ?? "");
  const [slug, setSlug] = useState(site.slug);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [records, setRecords] = useState<DnsRecord[] | null>(null);
  const [status, setStatus] = useState(site.domain_status);
  const limits = SITE_TIERS[data.tier];

  const check = async () => {
    setBusy("check");
    const r = await call<{ state: { status: string; records: DnsRecord[]; message?: string } | null }>(`/api/sites/${site.id}/domain`, "GET");
    setBusy(null);
    if (r.error) return setErr(r.error);
    if (r.state) {
      setRecords(r.state.records);
      setStatus(r.state.status);
      setErr(r.state.message ?? null);
    }
  };
  useEffect(() => {
    if (!site.custom_domain || site.domain_status === "active" || !data.domainsReady) return;
    let stop = false;
    (async () => {
      const r = await call<{ state: { status: string; records: DnsRecord[] } | null }>(`/api/sites/${site.id}/domain`, "GET");
      if (!stop && r.state) {
        setRecords(r.state.records);
        setStatus(r.state.status);
      }
    })();
    return () => {
      stop = true;
    };
  }, [site.id, site.custom_domain, site.domain_status, data.domainsReady]);

  const connect = async () => {
    setBusy("connect");
    setErr(null);
    const r = await call<{ site: SiteRow; state: { status: string; records: DnsRecord[] } }>(`/api/sites/${site.id}/domain`, "POST", { domain });
    setBusy(null);
    if (r.error) return setErr(r.error);
    onSite(r.site);
    setRecords(r.state.records);
    setStatus(r.state.status);
  };
  const disconnect = async () => {
    setBusy("remove");
    const r = await call<{ site: SiteRow }>(`/api/sites/${site.id}/domain`, "DELETE");
    setBusy(null);
    if (r.site) {
      onSite(r.site);
      setRecords(null);
      setStatus(null);
      setDomain("");
    }
  };
  const free = data.sitesRoot ? `${slug}.${data.sitesRoot}` : `${typeof window === "undefined" ? "" : window.location.host}/s/${slug}`;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={`${card} p-6`}>
        <h3 className="font-display text-lg font-bold">Free address</h3>
        <p className="text-sm text-muted">Always works, even with your own domain connected.</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-xl border border-line bg-white focus-within:ring-2 focus-within:ring-accent/20">
            {!data.sitesRoot && <span className="pl-3.5 text-sm text-muted">…/s/</span>}
            <input className="min-w-0 flex-1 px-3 py-2.5 text-[15px] outline-none" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} maxLength={40} />
            {data.sitesRoot && <span className="pr-3.5 text-sm text-muted">.{data.sitesRoot}</span>}
          </div>
          <button onClick={() => onSlug(slug)} disabled={slug === site.slug} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">Save</button>
        </div>
        <p className="mt-2 truncate text-xs text-muted">{free}</p>
      </section>

      <section className={`${card} p-6`}>
        <h3 className="font-display text-lg font-bold">Your own domain</h3>
        <p className="text-sm text-muted">Use a domain you own, like <b>yourbusiness.com</b>. We handle the SSL certificate.</p>
        {!limits.customDomain ? (
          <p className="mt-4 rounded-2xl bg-accent/[.07] p-4 text-sm">Custom domains come with Pro and Growth. <Link href={`/dashboard?view=billing&loc=${locationId}`} className="font-bold text-accent underline">Upgrade</Link></p>
        ) : !data.domainsReady ? (
          <p className="mt-4 rounded-2xl bg-cream2 p-4 text-sm text-muted">Custom domains switch on once the Vercel connection is set up (VERCEL_API_TOKEN and VERCEL_PROJECT_ID).</p>
        ) : (
          <>
            <div className="mt-4 flex gap-2">
              <input className={input} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="yourbusiness.com" disabled={!!site.custom_domain} />
              {site.custom_domain ? (
                <button onClick={disconnect} disabled={!!busy} className="shrink-0 rounded-xl border border-line px-4 text-sm font-bold text-bad">{busy === "remove" ? "…" : "Remove"}</button>
              ) : (
                <button onClick={connect} disabled={!!busy || !domain.trim()} className="shrink-0 rounded-xl bg-accent px-4 text-sm font-bold text-white disabled:opacity-40">{busy === "connect" ? "Connecting…" : "Connect"}</button>
              )}
            </div>
            {site.custom_domain && (
              <div className="mt-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span className={`size-2.5 rounded-full ${status === "active" ? "bg-good" : "animate-pulse bg-warn"}`} />
                  {status === "active" ? `Live at ${site.custom_domain}` : "Waiting for DNS"}
                  {status !== "active" && <button onClick={check} className="ml-auto text-xs font-bold text-accent">{busy === "check" ? "Checking…" : "Check again"}</button>}
                </p>
                {status !== "active" && records && records.length > 0 && (
                  <>
                    <p className="mt-3 text-sm text-muted">Add these records where you bought the domain (GoDaddy, Namecheap, Cloudflare…). Changes usually show up within an hour.</p>
                    <div className="mt-3 overflow-x-auto rounded-xl border border-line">
                      <table className="w-full min-w-[420px] text-sm">
                        <thead className="bg-cream2 text-left text-xs text-muted"><tr><th className="px-3 py-2">Type</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Value</th></tr></thead>
                        <tbody>
                          {records.map((r, i) => (
                            <tr key={i} className="border-t border-line">
                              <td className="px-3 py-2 font-bold">{r.type}</td>
                              <td className="px-3 py-2 font-mono">{r.name}</td>
                              <td className="px-3 py-2"><button onClick={() => navigator.clipboard.writeText(r.value)} className="font-mono break-all hover:text-accent" title="Copy">{r.value}</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
        {err && <p className="mt-3 text-sm text-bad">{err}</p>}
      </section>
    </div>
  );
}
