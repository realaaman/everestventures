import Link from "next/link";
import type { ReactNode } from "react";
import { BrandHeader } from "@/components/app/brand-header";
import { SiteFooter } from "@/components/app/site-footer";

// Shared shell for the reference directories (AI bots, GEO glossary).

export const SITE = "https://www.visibloom.ai";

export function ld(data: unknown) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function crumbsLd(items: [string, string][]) {
  return { "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` })) };
}

export function DirectoryShell({ crumbs, children }: { crumbs: [string, string?][]; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <BrandHeader
        right={
          <nav className="flex items-center gap-2 text-sm font-semibold">
            <Link href="/free-tools" className="hidden px-3 hover:text-accent sm:inline">
              Free tools
            </Link>
            <Link href="/login" className="inline-flex h-10 items-center rounded-full border border-black/10 bg-white px-4 hover:border-accent">
              Sign in
            </Link>
            <Link href="/signup" className="inline-flex h-10 items-center rounded-full bg-black px-4 text-white hover:bg-accent">
              Sign up
            </Link>
          </nav>
        }
      />
      <main className="mx-auto max-w-[1180px] px-5 py-12 lg:py-16">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          {crumbs.map(([name, href], i) => (
            <span key={name}>
              {i > 0 && " / "}
              {href ? (
                <Link href={href} className="hover:text-accent">
                  {name}
                </Link>
              ) : (
                <span aria-current="page">{name}</span>
              )}
            </span>
          ))}
        </nav>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export function FaqList({ faq }: { faq: [string, string][] }) {
  return (
    <div className="mt-6 divide-y divide-black/10 rounded-[24px] bg-white">
      {faq.map(([q, a]) => (
        <details key={q} className="group px-6 py-5">
          <summary className="cursor-pointer list-none font-display text-lg font-bold marker:hidden">
            {q}
            <span className="float-right text-accent transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 text-[15px] leading-relaxed text-ink/80">{a}</p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand({ title, lead, href, label }: { title: string; lead: string; href: string; label: string }) {
  return (
    <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-[24px] bg-black p-6 text-white sm:flex-row sm:items-center sm:p-8">
      <div>
        <p className="font-display text-xl font-bold">{title}</p>
        <p className="mt-1 text-sm text-white/70">{lead}</p>
      </div>
      <Link href={href} className="inline-flex h-11 shrink-0 items-center rounded-full bg-accent px-5 text-sm font-semibold hover:bg-accent2">
        {label}
      </Link>
    </div>
  );
}
