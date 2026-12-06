import Link from "next/link";
import { LogoMark, Spark } from "@/components/app/logo";
import { TOOL_PAGES } from "@/lib/tools";

// The public site footer for app-rendered pages (the homepage has its own copy in
// landing/markup.html). The footer shows the first 7 free tools; /free-tools lists them all.

export function SiteFooter() {
  const tools = [{ href: "/free-ai-audit", label: "Free AI visibility audit" }, ...TOOL_PAGES.map((t) => ({ href: `/${t.slug}`, label: t.label }))];
  const cols: [string, { href: string; label: string }[]][] = [
    [
      "Product",
      [
        { href: "/#how", label: "How it works" },
        { href: "/#features", label: "Features" },
        { href: "/plans", label: "Pricing" },
        { href: "/scan", label: "Free scan" },
        { href: "/report/sample", label: "Sample report" },
        { href: "/ai-bots", label: "AI crawler directory" },
        { href: "/geo-glossary", label: "GEO glossary" },
        { href: "/compare", label: "Compare Visibloom" },
      ],
    ],
    ["Free tools", [...tools.slice(0, 7), { href: "/free-tools", label: "All free tools →" }]],
    [
      "For agencies",
      [
        { href: "/plans", label: "White label" },
        { href: "/plans", label: "Agency plan" },
        { href: "/dashboard", label: "Agency dashboard" },
      ],
    ],
    [
      "Company",
      [
        { href: "/#faq", label: "Help" },
        { href: "/privacy", label: "Privacy" },
        { href: "/terms", label: "Terms" },
        { href: "/refund-policy", label: "Refund policy" },
        { href: "/login", label: "Sign in" },
        { href: "/signup", label: "Create free account" },
      ],
    ],
  ];
  return (
    <footer className="bg-[#141210] text-[#C9C5BC] [print-color-adjust:exact]">
      <div className="mx-auto grid max-w-[1180px] gap-8 px-5 pt-14 pb-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.3fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#FBF7F0]">
            <LogoMark className="size-7" />
            <span className="relative">
              Visibloom
              <Spark className="absolute -top-1 -right-3 size-2.5" />
            </span>
          </Link>
          <p className="mt-4 max-w-[300px] text-sm text-[#8A877E]">The AI visibility platform for local business. Be the one AI recommends.</p>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h4 className="mb-3.5 text-[13px] font-semibold tracking-[.08em] text-white uppercase">{title}</h4>
            {links.map((l) => (
              <Link key={l.label} href={l.href} className="mb-2.5 block text-sm hover:text-white">
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1180px] flex-wrap justify-between gap-3 border-t border-white/10 px-5 py-5 text-[13px] text-[#8A877E]">
        <span>© 2026 Visibloom. All rights reserved.</span>
        <span>Made for local businesses that want to be found.</span>
      </div>
    </footer>
  );
}
