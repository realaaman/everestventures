"use client";

import { CompetitorCard, InsightsCard, RecommendationsCard, ScoreRing } from "@/components/report/overview";
import { ENGINE_LABELS, type Business, type EngineId, type ScanReport } from "@/lib/scan/types";

type Brand = { name: string; logo: string | null; color: string; website: string | null };

export function ClientReport({ brand, business, report, engines, date }: { brand: Brand; business: Business; report: ScanReport; engines: EngineId[]; date: string }) {
  const when = new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const pct = report.answeredCount ? Math.round((report.namedCount / report.answeredCount) * 100) : 0;
  return (
    <div className="min-h-dvh bg-[#f7f6f3] print:bg-white" style={{ ["--brand" as string]: brand.color }}>
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-5">
          <a href={brand.website ?? undefined} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
            {brand.logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- the agency's own logo, any host
              <img src={brand.logo} alt={brand.name} className="h-9 max-w-[180px] object-contain" />
            ) : (
              <span className="font-display text-lg font-bold" style={{ color: brand.color }}>
                {brand.name}
              </span>
            )}
          </a>
          <button onClick={() => window.print()} className="h-9 rounded-full border border-black/10 px-4 text-sm font-semibold print:hidden">
            Save as PDF
          </button>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1100px] gap-6 px-5 py-8">
        <section className="rounded-[22px] bg-white p-7 shadow-sm">
          <p className="text-xs font-bold tracking-[.16em] uppercase" style={{ color: brand.color }}>
            AI visibility report · {when}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold">{business.name}</h1>
          <p className="text-muted">{[business.category, business.city].filter(Boolean).join(" · ")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-8">
            <ScoreRing score={report.score} size={140} />
            <div className="grid gap-1">
              <p className="text-lg">
                AI named {business.name} in <b>{report.namedCount}</b> of <b>{report.answeredCount}</b> answers ({pct}%).
              </p>
              <p className="text-sm text-muted">We asked the AI assistants customers use the questions they ask, and recorded who they recommend.</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {engines.map((e) => (
              <div key={e} className="rounded-2xl bg-[#f7f6f3] p-3">
                <p className="text-xs text-muted">{ENGINE_LABELS[e]}</p>
                <p className="font-display text-xl font-bold">{typeof report.engineScores[e] === "number" ? report.engineScores[e] : "–"}</p>
              </div>
            ))}
          </div>
        </section>

        <InsightsCard report={report} business={business} engines={engines} />

        <section className="rounded-[22px] bg-white p-6 shadow-sm">
          <h2 className="font-display text-xl font-bold">The questions we asked</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-muted uppercase">
                <tr>
                  <th className="py-2">Question</th>
                  {engines.map((e) => (
                    <th key={e} className="px-2 py-2 text-center">
                      {ENGINE_LABELS[e]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.prompts.map((p) => (
                  <tr key={p.text} className="border-t border-black/5">
                    <td className="py-2.5 pr-3">{p.text}</td>
                    {engines.map((e) => {
                      const c = p.byEngine[e];
                      return (
                        <td key={e} className="px-2 py-2.5 text-center">
                          {!c || !c.runs ? <span className="text-faint">–</span> : c.named ? <span className="font-semibold text-good">{c.bestPosition ? `#${c.bestPosition}` : "Named"}</span> : <span className="text-bad">Not named</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <CompetitorCard report={report} you={business.name} tracked={business.competitors ?? []} />
        <RecommendationsCard fixes={report.fixes ?? []} />

        <footer className="py-6 text-center text-sm text-muted">
          Prepared by {brand.website ? <a href={brand.website} className="font-semibold underline">{brand.name}</a> : <b>{brand.name}</b>}
        </footer>
      </main>
    </div>
  );
}
