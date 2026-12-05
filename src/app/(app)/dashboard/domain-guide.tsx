"use client";

import Link from "next/link";
import { useState } from "react";

type Rec = { type: string; name: string; value: string };

// Where each registrar keeps its DNS settings, in the owner's words.
const HOSTS: { id: string; name: string; steps: string[] }[] = [
  {
    id: "godaddy",
    name: "GoDaddy",
    steps: ["Sign in at godaddy.com and open My Products.", "Next to your domain, click DNS (or Manage DNS).", "Click Add New Record for each record below. If a record with the same Type and Name already exists, edit it instead.", "Save."],
  },
  {
    id: "namecheap",
    name: "Namecheap",
    steps: ["Sign in at namecheap.com and open Domain List.", "Click Manage next to your domain, then the Advanced DNS tab.", "Click Add New Record for each record below. Use @ for the root domain.", "Click the green tick to save each one."],
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    steps: ["Sign in at dash.cloudflare.com and pick your domain.", "Open DNS, then Records, and click Add record.", "Add each record below and set Proxy status to DNS only (grey cloud). This matters: an orange cloud stops the SSL certificate from being issued.", "Save."],
  },
  {
    id: "hostinger",
    name: "Hostinger",
    steps: ["Sign in at hostinger.com and open Domains.", "Click Manage next to your domain, then DNS / Nameservers.", "Delete any old A record for @ (and CNAME for www) that points elsewhere, then add each record below.", "Save."],
  },
  {
    id: "squarespace",
    name: "Squarespace (ex Google Domains)",
    steps: ["Sign in at account.squarespace.com/domains and pick your domain.", "Open DNS, then DNS Settings.", "Under Custom records, click Add record for each record below.", "Save."],
  },
  {
    id: "other",
    name: "Somewhere else",
    steps: ["Sign in where you bought the domain and look for DNS, DNS records or Zone editor.", "Add each record below exactly as shown. @ means the root domain.", "If your provider already has an A record for @ or a CNAME for www, replace it.", "Save. Most changes show up within an hour; some take up to 48 hours."],
  },
];

export function DomainGuide({ domain, records }: { domain: string; records: Rec[] }) {
  const [host, setHost] = useState("godaddy");
  const [copied, setCopied] = useState(false);
  const h = HOSTS.find((x) => x.id === host) ?? HOSTS[0];
  const forWebPerson = [
    `Please connect ${domain} to our Visibloom website by adding these DNS records:`,
    ...records.map((r) => `- Type ${r.type}, Name ${r.name}, Value ${r.value}`),
    "If an A record for @ or a CNAME for www already exists, replace it. If the DNS is on Cloudflare, set the records to DNS only (grey cloud).",
  ].join("\n");

  return (
    <div className="mt-4 rounded-2xl bg-cream2 p-4">
      <p className="text-sm font-semibold">Step by step: where did you buy your domain?</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {HOSTS.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setHost(x.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${host === x.id ? "bg-ink text-white" : "border border-line bg-white text-muted hover:text-ink"}`}
          >
            {x.name}
          </button>
        ))}
      </div>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-[#3E3B34]">
        {h.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
        <li>Come back here and click Check again. We set up the secure (https) certificate automatically once the records are found.</li>
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(forWebPerson);
            setCopied(true);
          }}
          className="rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold hover:border-ink/30"
        >
          {copied ? "✓ Copied" : "Copy instructions for my web person"}
        </button>
        <Link href="/book" className="text-xs font-semibold text-accent underline">
          Stuck? Book a call and we&rsquo;ll do it with you
        </Link>
      </div>
    </div>
  );
}
