import Link from "next/link";
import type { ReactNode } from "react";
import { BrandHeader } from "@/components/app/brand-header";
import { SiteFooter } from "@/components/app/site-footer";

/** Header and title band shared by the GEO report pages. */
export function GeoShell({ children, title, note, deckHref }: { children: ReactNode; title: string; note?: ReactNode; deckHref?: string }) {
  return (
    <div className="min-h-dvh bg-cream2">
      <BrandHeader
        right={
          <div className="flex items-center gap-2">
            {deckHref && (
              <Link href={deckHref} className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold hover:text-accent sm:inline-flex">
                Present as slides
              </Link>
            )}
            <Link href="/geo-rank-tracker#check" className="inline-flex h-10 items-center rounded-full bg-accent px-4 text-sm font-semibold text-white hover:bg-accent2">
              Run a free check
            </Link>
          </div>
        }
      />
      <div className="mx-auto max-w-[1180px] px-5 pt-8">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/free-tools" className="hover:text-accent">
            Free tools
          </Link>
          {" / "}
          <Link href="/geo-rank-tracker" className="hover:text-accent">
            GEO Rank Tracker
          </Link>
        </nav>
        <h1 className="mt-3 font-display text-[32px] leading-tight font-bold sm:text-[44px]">{title}</h1>
        {note}
      </div>
      {children}
      <SiteFooter />
    </div>
  );
}
