import { ImageResponse } from "next/og";
import { TOOL_PAGES, toolBySlug } from "@/lib/tools";
import { freeAudit } from "@/lib/tools/pages/free-audit";

// Share image (1200×630) for each free tool page: name, promise, brand.

// Share images for pages that aren't tools (hub, directories).
const EXTRA: Record<string, { h1: string[]; lead: string; tag?: string; pills?: string[] }> = {
  compare: { h1: ["Visibloom vs", "the alternatives"], lead: "Wellows, BrightLocal, Local Falcon, Otterly.AI, Peec AI and Birdeye compared on price, AI engines, website and reviews.", tag: "COMPARE", pills: ["Honest", "Sourced", "Updated 2026"] },
  "free-tools": { h1: ["Free AI visibility", "tools"], lead: "Trackers for ChatGPT, Perplexity, Gemini and Google AI, plus checkers and generators that make your website AI-ready." },
  "ai-bots": { h1: ["AI crawler", "directory"], lead: "Every major AI bot: who runs it, what it does, and whether to allow or block it in robots.txt." },
  "geo-glossary": { h1: ["GEO & AI search", "glossary"], lead: "Plain-English definitions of the terms behind AI visibility, from AI Overviews to llms.txt." },
};

export function generateStaticParams() {
  return [...[...TOOL_PAGES, freeAudit].map((t) => ({ slug: t.slug })), ...Object.keys(EXTRA).map((slug) => ({ slug }))];
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const t = EXTRA[slug] ?? toolBySlug(slug) ?? (slug === freeAudit.slug ? freeAudit : undefined);
  if (!t) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#EFEBE3", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 52, height: 52, borderRadius: 26, background: "#D4500F", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 30, fontWeight: 800 }}>V</div>
          <div style={{ fontSize: 34, fontWeight: 700, color: "#15130F" }}>Visibloom</div>
          <div style={{ marginLeft: 18, fontSize: 22, fontWeight: 700, letterSpacing: 4, color: "#D4500F" }}>{("tag" in t && t.tag) || "FREE TOOL"}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 84, fontWeight: 800, lineHeight: 1.02, color: "#15130F", letterSpacing: -2 }}>
            <span>{t.h1[0]}&nbsp;</span>
            <span style={{ color: "#D4500F" }}>{t.h1[1]}</span>
          </div>
          <div style={{ marginTop: 28, fontSize: 30, lineHeight: 1.35, color: "#6C695F", maxWidth: 980 }}>{t.lead.length > 150 ? `${t.lead.slice(0, 147)}…` : t.lead}</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {(("pills" in t && t.pills) || ["100% free", "No signup", "Results in minutes"]).map((x) => (
            <div key={x} style={{ display: "flex", background: "#fff", borderRadius: 999, padding: "12px 24px", fontSize: 24, fontWeight: 600, color: "#15130F" }}>
              {x}
            </div>
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
