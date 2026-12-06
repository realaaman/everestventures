"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toHtml, toText } from "@/lib/sites/page-html";
import type { TopicPage } from "@/lib/sites/types";
import { PushButtons, SiteConnections, type SiteLinks } from "./site-connections";
import { approveDraft, getPublishKit, rejectDraft, saveDraft, setAutopublish, startOwnerPage, writeOwnerPage } from "./pages-actions";
import type { KitItem } from "@/lib/sites/publish-kit";

export type PagesData = {
  /** False until the page_drafts table exists in the database. */
  ready: boolean;
  drafts: { id: string; source: "autopilot" | "owner"; status: "pending" | "published" | "approved" | "rejected"; page: TopicPage; created_at: string }[];
  autopublish: boolean;
  limit: number;
  used: number;
  /** A live Visibloom website: approved pages go straight onto it. */
  siteUrl: string | null;
  business: string;
  /** The owner's connected WordPress, WooCommerce and Shopify sites. */
  links: SiteLinks;
  paid: boolean;
};

const card = "rounded-[22px] border border-white/70 bg-white/80 p-6 shadow-sm";
const pill = "inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold disabled:opacity-60";

export function PagesView({ data, locationId }: { data: PagesData; locationId: string }) {
  const [tab, setTab] = useState<"pending" | "done">("pending");
  if (!data.ready) {
    return (
      <section className={card}>
        <h2 className="font-display text-xl font-bold">SEO pages are almost ready</h2>
        <p className="mt-2 text-sm text-muted">This feature needs one database update before it can save pages. Your Visibloom team is on it.</p>
      </section>
    );
  }
  const pending = data.drafts.filter((d) => d.status === "pending");
  const done = data.drafts.filter((d) => d.status === "published" || d.status === "approved");
  const own = !data.siteUrl;
  return (
    <>
      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl font-bold">{own ? "Pages for your website" : "New pages for your website"}</h2>
            <p className="mt-1 text-sm text-muted">
              {own
                ? "Each page answers one question your customers ask AI and Google, written from your facts and reviews. Check it, edit anything, approve it, then post it to your WordPress, WooCommerce or Shopify site, or copy it onto any website."
                : "Autopilot writes a page for each question your customers ask AI and Google. Nothing goes live until you approve it, so you stay in control of what’s on your site."}
            </p>
          </div>
          <div className="text-right">
            <div className="font-display text-2xl font-bold">
              {data.used}
              <span className="text-base text-muted">/{data.limit}</span>
            </div>
            <div className="text-xs text-muted">pages this month</div>
          </div>
        </div>
        {!own && <AutopublishToggle locationId={locationId} initial={data.autopublish} />}
      </section>

      <OwnerPage locationId={locationId} left={Math.max(0, data.limit - data.used)} />

      <SiteConnections locationId={locationId} links={data.links} paid={data.paid} />

      <section className={card}>
        <div className="flex gap-2">
          <button onClick={() => setTab("pending")} className={`${pill} ${tab === "pending" ? "bg-black text-white" : "border border-black/10 bg-white"}`}>
            Waiting for you ({pending.length})
          </button>
          <button onClick={() => setTab("done")} className={`${pill} ${tab === "done" ? "bg-black text-white" : "border border-black/10 bg-white"}`}>
            {own ? "Approved" : "Published"} ({done.length})
          </button>
        </div>
        <ul className="mt-5 grid gap-4">
          {(tab === "pending" ? pending : done).map((d) => (
            <Draft key={d.id} draft={d} siteUrl={data.siteUrl} links={data.links} />
          ))}
          {(tab === "pending" ? pending : done).length === 0 && (
            <li className="rounded-2xl bg-cream2 p-4 text-sm text-muted">
              {tab === "pending" ? "Nothing waiting. New pages arrive here as autopilot writes them, or write one yourself above." : "No pages yet."}
            </li>
          )}
        </ul>
      </section>
    </>
  );
}

function AutopublishToggle({ locationId, initial }: { locationId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl bg-cream2 p-4">
      <input
        type="checkbox"
        className="mt-1 size-4 accent-[#D4500F]"
        checked={on}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setOn(next);
          start(async () => {
            const r = await setAutopublish(locationId, next);
            if (!r.ok) setOn(!next);
          });
        }}
      />
      <span className="text-sm">
        <b>Publish autopilot pages without asking me</b>
        <span className="block text-muted">Off: every page waits here for your approval (recommended). On: pages go live as they’re written and show up under Published.</span>
      </span>
    </label>
  );
}

/** "Write a page about…": we ask the owner what we need to know, then write it. */
function OwnerPage({ locationId, left }: { locationId: string; left: number }) {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [qs, setQs] = useState<string[] | null>(null);
  // A topic handed over from the growth tools ("Write an article").
  useEffect(() => {
    const t = sessionStorage.getItem("vb-topic");
    if (!t) return;
    sessionStorage.removeItem("vb-topic");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the browser
    setTopic(t.slice(0, 160));
  }, []);
  const [answers, setAnswers] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const ask = () =>
    start(async () => {
      setError("");
      const r = await startOwnerPage(locationId, topic);
      if (!r.ok) return setError(r.error);
      setQs(r.questions);
      setAnswers(r.questions.map(() => ""));
    });
  const write = () =>
    start(async () => {
      setError("");
      const r = await writeOwnerPage(locationId, topic, (qs ?? []).map((q, i) => ({ q, a: answers[i] ?? "" })));
      if (!r.ok) return setError(r.error);
      setTopic("");
      setQs(null);
      router.refresh();
    });
  return (
    <section className={card}>
      <h2 className="font-display text-xl font-bold">Write a page about…</h2>
      <p className="mt-1 text-sm text-muted">Pick the topic. We’ll ask you a few questions so the page says exactly what you want, then write it for you to check.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={Boolean(qs) || pending}
          maxLength={160}
          placeholder="e.g. Same-day boiler repair in Austin"
          className="h-11 min-w-0 flex-1 rounded-full border border-black/10 bg-white px-4 text-sm outline-none focus:border-accent"
        />
        {!qs && (
          <button onClick={ask} disabled={pending || topic.trim().length < 4 || left === 0} className={`${pill} h-11 bg-black text-white hover:bg-accent`}>
            {pending ? "Thinking…" : "Next"}
          </button>
        )}
      </div>
      {left === 0 && <p className="mt-2 text-sm text-muted">You’ve used this month’s pages.</p>}
      {qs && (
        <div className="mt-5 grid gap-4">
          {qs.map((q, i) => (
            <label key={i} className="grid gap-1.5 text-sm">
              <span className="font-semibold">{q}</span>
              <textarea
                rows={2}
                value={answers[i] ?? ""}
                onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder="Skip if it doesn’t apply"
                className="rounded-xl border border-black/10 bg-white p-3 outline-none focus:border-accent"
              />
            </label>
          ))}
          <div className="flex flex-wrap gap-2">
            <button onClick={write} disabled={pending} className={`${pill} bg-black text-white hover:bg-accent`}>
              {pending ? "Writing your page… (about a minute)" : "Write my page"}
            </button>
            <button onClick={() => setQs(null)} disabled={pending} className={`${pill} border border-black/10 bg-white`}>
              Change topic
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-bad">{error}</p>}
    </section>
  );
}

function Draft({ draft, siteUrl, links }: { draft: PagesData["drafts"][number]; siteUrl: string | null; links: SiteLinks }) {
  const router = useRouter();
  const [open, setOpen] = useState(draft.status === "pending");
  const [editing, setEditing] = useState(false);
  const [page, setPage] = useState(draft.page);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setMsg("");
      const r = await fn();
      if (!r.ok) return setMsg(r.error ?? "Something went wrong.");
      router.refresh();
    });
  const copy = async (kind: "html" | "text") => {
    await navigator.clipboard.writeText(kind === "html" ? toHtml(page) : toText(page)).catch(() => {});
    setCopied(kind);
    setTimeout(() => setCopied(""), 1600);
  };
  const live = draft.status === "published" && siteUrl ? `${siteUrl.replace(/\/$/, "")}/${page.slug}` : null;
  return (
    <li className="rounded-2xl border border-black/5 bg-cream2 p-4">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start justify-between gap-3 text-left">
        <span>
          <span className="block font-semibold">{page.title}</span>
          <span className="mt-0.5 block text-xs text-muted">
            {draft.source === "owner" ? "You asked for this page" : "Written by autopilot"} · targets “{page.prompt}”
          </span>
        </span>
        <span className="text-muted">{open ? "–" : "+"}</span>
      </button>
      {open && (
        <div className="mt-4">
          {editing ? (
            <Editor page={page} onChange={setPage} />
          ) : (
            <article className="rounded-xl bg-white p-4 text-sm leading-relaxed">
              <p className="font-medium">{page.answer}</p>
              {page.sections.map((s, i) => (
                <div key={i} className="mt-3">
                  <h4 className="font-display font-bold">{s.heading}</h4>
                  {s.body.split(/\n\s*\n/).map((para, j) => (
                    <p key={j} className="mt-1 text-ink/80">
                      {para}
                    </p>
                  ))}
                </div>
              ))}
              {page.faqs.length > 0 && (
                <div className="mt-3">
                  <h4 className="font-display font-bold">FAQs</h4>
                  {page.faqs.map((f, i) => (
                    <p key={i} className="mt-1 text-ink/80">
                      <b>{f.q}</b> {f.a}
                    </p>
                  ))}
                </div>
              )}
            </article>
          )}
          {!editing && <PublishPanel draftId={draft.id} siteUrl={siteUrl} />}
          <div className="mt-3 flex flex-wrap gap-2">
            {draft.status === "pending" && !editing && (
              <>
                <button onClick={() => run(() => approveDraft(draft.id))} disabled={pending} className={`${pill} bg-black text-white hover:bg-accent`}>
                  {siteUrl ? "Approve & publish" : "Approve"}
                </button>
                <button onClick={() => setEditing(true)} disabled={pending} className={`${pill} border border-black/10 bg-white hover:border-accent`}>
                  Edit
                </button>
                <button onClick={() => run(() => rejectDraft(draft.id))} disabled={pending} className={`${pill} border border-black/10 bg-white text-bad`}>
                  Don’t use
                </button>
              </>
            )}
            {editing && (
              <>
                <button
                  onClick={() =>
                    run(async () => {
                      const r = await saveDraft(draft.id, page);
                      if (r.ok) setEditing(false);
                      return r;
                    })
                  }
                  disabled={pending}
                  className={`${pill} bg-black text-white hover:bg-accent`}
                >
                  Save changes
                </button>
                <button
                  onClick={() => {
                    setPage(draft.page);
                    setEditing(false);
                  }}
                  className={`${pill} border border-black/10 bg-white`}
                >
                  Cancel
                </button>
              </>
            )}
            {!siteUrl && !editing && (
              <>
                <button onClick={() => copy("html")} className={`${pill} border border-black/10 bg-white hover:border-accent`}>
                  {copied === "html" ? "Copied" : "Copy HTML"}
                </button>
                <button onClick={() => copy("text")} className={`${pill} border border-black/10 bg-white hover:border-accent`}>
                  {copied === "text" ? "Copied" : "Copy text"}
                </button>
              </>
            )}
            {draft.status !== "pending" && !editing && <PushButtons draftId={draft.id} links={links} />}
            {live && (
              <a href={live} target="_blank" rel="noopener noreferrer" className={`${pill} border border-black/10 bg-white hover:border-accent`}>
                View live ↗
              </a>
            )}
          </div>
          {!siteUrl && draft.status !== "pending" && (
            <p className="mt-2 text-xs text-muted">Paste the HTML into a new page on your website (it includes FAQ markup search engines and AI read). Use the title as the page title and its URL, e.g. /{page.slug}.</p>
          )}
          {msg && <p className="mt-2 text-sm text-bad">{msg}</p>}
        </div>
      )}
    </li>
  );
}

function Editor({ page, onChange }: { page: TopicPage; onChange: (p: TopicPage) => void }) {
  const field = "w-full rounded-xl border border-black/10 bg-white p-3 text-sm outline-none focus:border-accent";
  return (
    <div className="grid gap-3">
      <input className={field} value={page.title} onChange={(e) => onChange({ ...page, title: e.target.value })} aria-label="Title" />
      <textarea className={field} rows={3} value={page.answer} onChange={(e) => onChange({ ...page, answer: e.target.value })} aria-label="Short answer" />
      {page.sections.map((s, i) => (
        <div key={i} className="grid gap-1.5">
          <input className={`${field} font-semibold`} value={s.heading} onChange={(e) => onChange({ ...page, sections: page.sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)) })} aria-label="Heading" />
          <textarea className={field} rows={4} value={s.body} onChange={(e) => onChange({ ...page, sections: page.sections.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })} aria-label="Section text" />
        </div>
      ))}
      {page.faqs.map((f, i) => (
        <div key={i} className="grid gap-1.5">
          <input className={`${field} font-semibold`} value={f.q} onChange={(e) => onChange({ ...page, faqs: page.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} aria-label="FAQ question" />
          <textarea className={field} rows={2} value={f.a} onChange={(e) => onChange({ ...page, faqs: page.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} aria-label="FAQ answer" />
        </div>
      ))}
    </div>
  );
}

/** Where and how to publish this page: copy-ready text for each platform. The owner posts it themselves. */
function PublishPanel({ draftId, siteUrl }: { draftId: string; siteUrl: string | null }) {
  const [items, setItems] = useState<KitItem[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const load = async () => {
    setBusy(true);
    setErr("");
    const r = await getPublishKit(draftId, siteUrl);
    setBusy(false);
    if (r.ok) setItems(r.items);
    else setErr(r.error);
  };
  const copy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(key);
    setTimeout(() => setCopied(""), 1400);
  };
  return (
    <div className="mt-5 rounded-xl border border-black/5 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Where and how to publish this</p>
          <p className="text-xs text-muted">Copy each post and publish it from your own account. Check each community’s rules first.</p>
        </div>
        {!items && (
          <button onClick={load} disabled={busy} className="h-9 rounded-full bg-black px-4 text-xs font-semibold text-white hover:bg-accent disabled:opacity-60">
            {busy ? "Preparing…" : "Show posts"}
          </button>
        )}
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}
      {items && (
        <ul className="mt-4 grid gap-3">
          {items.map((it, i) => (
            <li key={it.platform} className="rounded-xl bg-cream2 p-4">
              <p className="font-semibold">{it.platform}</p>
              <p className="mt-1 text-sm text-ink/80">{it.where}</p>
              <p className="mt-3 whitespace-pre-wrap rounded-lg bg-white p-3 text-sm leading-relaxed">{it.text}</p>
              <p className="mt-2 text-xs text-muted">{it.disclosure}</p>
              <button onClick={() => copy(`${i}`, it.text)} className="mt-3 h-8 rounded-full border border-black/10 bg-white px-3 text-xs font-semibold hover:text-accent">
                {copied === `${i}` ? "Copied" : "Copy post"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
