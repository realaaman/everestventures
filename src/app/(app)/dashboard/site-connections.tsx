"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { connectSite, disconnectSite, pushDraft, updateConnection } from "./integrations-actions";

export type Platform = "wordpress" | "woocommerce" | "shopify";
export type SiteLinks = {
  /** False until the site_connections table exists in the database. */
  ready: boolean;
  connections: { id: string; platform: Platform; siteUrl: string; label: string | null; postStatus: "publish" | "draft"; autoPush: boolean; lastError: string | null }[];
  pushed: { draftId: string; connectionId: string; url: string | null; status: string; publishedAt: string }[];
};

const NAME: Record<Platform, string> = { wordpress: "WordPress", woocommerce: "WooCommerce", shopify: "Shopify" };
const card = "rounded-[22px] border border-white/70 bg-white/80 p-6 shadow-sm";
const pill = "inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold disabled:opacity-60";
const input = "h-11 w-full rounded-xl border border-black/10 bg-white px-3 text-sm outline-none focus:border-accent";

const LOGO: Record<Platform, React.ReactNode> = {
  wordpress: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#21759B" />
      <text x="12" y="16.5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="Georgia, serif">W</text>
    </svg>
  ),
  woocommerce: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <rect x="1" y="4" width="22" height="14" rx="4" fill="#7F54B3" />
      <path d="M8 21l2-4h-4z" fill="#7F54B3" />
      <text x="12" y="14.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="Arial, sans-serif">Woo</text>
    </svg>
  ),
  shopify: (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path d="M5 7l2-3h10l2 3v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#7AB55C" />
      <path d="M9 9a3 3 0 0 0 6 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  ),
};

/** Connect the owner's WordPress, WooCommerce or Shopify site, so approved articles post straight to it. */
export function SiteConnections({ locationId, links, paid }: { locationId: string; links: SiteLinks; paid: boolean }) {
  const [adding, setAdding] = useState<Platform | null>(null);
  if (!links.ready) {
    return (
      <section className={card}>
        <h2 className="font-display text-xl font-bold">Publish to your website</h2>
        <p className="mt-2 text-sm text-muted">Posting to WordPress, WooCommerce and Shopify needs one database update before it can be switched on. Your Visibloom team is on it.</p>
      </section>
    );
  }
  const taken = new Set(links.connections.map((c) => c.platform));
  return (
    <section className={card}>
      <div className="max-w-2xl">
        <h2 className="font-display text-xl font-bold">Publish to your website</h2>
        <p className="mt-1 text-sm text-muted">Connect your WordPress, WooCommerce or Shopify site and approved articles post straight to your blog, with the FAQ markup AI and Google read. No copying and pasting.</p>
      </div>
      {links.connections.length > 0 && (
        <ul className="mt-5 grid gap-3">
          {links.connections.map((c) => (
            <ConnectionRow key={c.id} locationId={locationId} c={c} />
          ))}
        </ul>
      )}
      {!paid ? (
        <p className="mt-5 rounded-2xl bg-cream2 p-4 text-sm">
          Publishing to your website comes with every paid plan.{" "}
          <Link href="/dashboard?view=billing" className="font-semibold text-accent underline">
            Start your free trial
          </Link>
        </p>
      ) : adding ? (
        <ConnectForm locationId={locationId} platform={adding} onDone={() => setAdding(null)} />
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          {(["wordpress", "woocommerce", "shopify"] as Platform[])
            .filter((p) => !taken.has(p))
            .map((p) => (
              <button key={p} onClick={() => setAdding(p)} className={`${pill} gap-2 border border-black/10 bg-white hover:border-accent`}>
                {LOGO[p]} Connect {NAME[p]}
              </button>
            ))}
        </div>
      )}
    </section>
  );
}

function ConnectionRow({ locationId, c }: { locationId: string; c: SiteLinks["connections"][number] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const save = (patch: { autoPush?: boolean; postStatus?: "publish" | "draft" }) =>
    start(async () => {
      setMsg("");
      const r = await updateConnection(locationId, c.id, patch);
      if (!r.ok) setMsg(r.error);
      router.refresh();
    });
  return (
    <li className="rounded-2xl border border-black/5 bg-cream2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {LOGO[c.platform]}
          <div>
            <div className="font-semibold">
              {NAME[c.platform]} · {c.label || c.siteUrl}
            </div>
            <a href={c.siteUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-muted hover:text-accent">
              {c.siteUrl.replace(/^https?:\/\//, "")} ↗
            </a>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${c.lastError ? "bg-bad/10 text-bad" : "bg-good/10 text-good"}`}>{c.lastError ? "Needs attention" : "Connected"}</span>
      </div>
      {c.lastError && <p className="mt-2 text-sm text-bad">{c.lastError}</p>}
      <div className="mt-3 grid gap-2 text-sm">
        <label className="flex cursor-pointer items-start gap-2">
          <input type="checkbox" className="mt-1 size-4 accent-[#D4500F]" checked={c.autoPush} disabled={pending} onChange={(e) => save({ autoPush: e.target.checked })} />
          <span>Send each article here as soon as I approve it</span>
        </label>
        <label className="flex cursor-pointer items-start gap-2">
          <input type="checkbox" className="mt-1 size-4 accent-[#D4500F]" checked={c.postStatus === "draft"} disabled={pending} onChange={(e) => save({ postStatus: e.target.checked ? "draft" : "publish" })} />
          <span>Save as a draft on my site, so I can check it there before it goes live</span>
        </label>
      </div>
      <button
        onClick={() => {
          if (!confirm(`Disconnect ${NAME[c.platform]}? Articles already posted stay on your site.`)) return;
          start(async () => {
            const r = await disconnectSite(locationId, c.id);
            if (!r.ok) setMsg(r.error);
            router.refresh();
          });
        }}
        disabled={pending}
        className="mt-3 text-xs font-semibold text-muted underline hover:text-bad"
      >
        Disconnect
      </button>
      {msg && <p className="mt-2 text-sm text-bad">{msg}</p>}
    </li>
  );
}

function ConnectForm({ locationId, platform, onDone }: { locationId: string; platform: Platform; onDone: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<"token" | "client">("token");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const shopify = platform === "shopify";
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    start(async () => {
      const body = shopify ? (mode === "token" ? { platform, siteUrl: f.siteUrl, token: f.token } : { platform, siteUrl: f.siteUrl, clientId: f.clientId, clientSecret: f.clientSecret }) : { platform, siteUrl: f.siteUrl, username: f.username, password: f.password };
      const r = await connectSite(locationId, body);
      if (!r.ok) return setMsg(r.error);
      onDone();
      router.refresh();
    });
  };
  return (
    <form onSubmit={submit} className="mt-5 grid gap-4 rounded-2xl bg-cream2 p-5">
      <div className="flex items-center gap-2 font-semibold">
        {LOGO[platform]} Connect {NAME[platform]}
      </div>
      {shopify ? (
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>In Shopify, open Settings → Apps and sales channels → Develop apps (or the Shopify Dev Dashboard) and create an app.</li>
          <li>Give it the Admin API permissions <b>read_content</b> and <b>write_content</b>, then install it on your store.</li>
          <li>Paste its Admin API access token below, or its client ID and secret.</li>
        </ol>
      ) : (
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>Sign in to your WordPress admin{platform === "woocommerce" ? " (the same one your WooCommerce store uses)" : ""}.</li>
          <li>Go to Users → Profile, scroll to <b>Application Passwords</b>, type “Visibloom” and click Add New.</li>
          <li>Paste your username and the new password below. Your normal password is never needed.</li>
        </ol>
      )}
      <label className="grid gap-1 text-sm font-medium">
        {shopify ? "Store address" : "Website address"}
        <input className={input} placeholder={shopify ? "your-store.myshopify.com" : "https://yourbusiness.com"} value={f.siteUrl ?? ""} onChange={set("siteUrl")} required autoComplete="off" />
      </label>
      {shopify ? (
        <>
          <div className="flex gap-2 text-sm">
            <button type="button" onClick={() => setMode("token")} className={`${pill} ${mode === "token" ? "bg-black text-white" : "border border-black/10 bg-white"}`}>
              Access token
            </button>
            <button type="button" onClick={() => setMode("client")} className={`${pill} ${mode === "client" ? "bg-black text-white" : "border border-black/10 bg-white"}`}>
              Client ID &amp; secret
            </button>
          </div>
          {mode === "token" ? (
            <label className="grid gap-1 text-sm font-medium">
              Admin API access token
              <input className={input} type="password" placeholder="shpat_…" value={f.token ?? ""} onChange={set("token")} required autoComplete="off" />
            </label>
          ) : (
            <>
              <label className="grid gap-1 text-sm font-medium">
                Client ID
                <input className={input} value={f.clientId ?? ""} onChange={set("clientId")} required autoComplete="off" />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Client secret
                <input className={input} type="password" value={f.clientSecret ?? ""} onChange={set("clientSecret")} required autoComplete="off" />
              </label>
            </>
          )}
        </>
      ) : (
        <>
          <label className="grid gap-1 text-sm font-medium">
            WordPress username
            <input className={input} value={f.username ?? ""} onChange={set("username")} required autoComplete="off" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Application Password
            <input className={input} type="password" placeholder="xxxx xxxx xxxx xxxx xxxx xxxx" value={f.password ?? ""} onChange={set("password")} required autoComplete="new-password" />
          </label>
        </>
      )}
      <p className="text-xs text-muted">We check it works, then store it encrypted. It’s only used to post the articles you approve. You can disconnect at any time.</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={`${pill} bg-black text-white hover:bg-accent`}>
          {pending ? "Checking…" : "Connect"}
        </button>
        <button type="button" onClick={onDone} className={`${pill} border border-black/10 bg-white`}>
          Cancel
        </button>
      </div>
      {msg && <p className="text-sm text-bad">{msg}</p>}
    </form>
  );
}

/** "Post to WordPress" buttons on an approved article. */
export function PushButtons({ draftId, links }: { draftId: string; links: SiteLinks }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  if (!links.ready || !links.connections.length) return null;
  return (
    <>
      {links.connections.map((c) => {
        const done = links.pushed.find((p) => p.draftId === draftId && p.connectionId === c.id);
        return (
          <span key={c.id} className="inline-flex gap-2">
            <button
              disabled={pending}
              onClick={() => {
                setBusy(c.id);
                setMsg("");
                start(async () => {
                  const r = await pushDraft(draftId, c.id);
                  setBusy("");
                  if (!r.ok) setMsg(r.error);
                  router.refresh();
                });
              }}
              className={`${pill} gap-2 border border-black/10 bg-white hover:border-accent`}
            >
              {LOGO[c.platform]}
              {busy === c.id ? "Sending…" : done ? `Update on ${NAME[c.platform]}` : `Post to ${NAME[c.platform]}`}
            </button>
            {done?.url && (
              <a href={done.url} target="_blank" rel="noopener noreferrer" className={`${pill} border border-black/10 bg-white hover:border-accent`}>
                {done.status === "draft" ? "Draft on your site ↗" : "View post ↗"}
              </a>
            )}
          </span>
        );
      })}
      {msg && <p className="w-full text-sm text-bad">{msg}</p>}
    </>
  );
}
