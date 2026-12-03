import { loadSite } from "../load";

export async function GET(_: Request, { params }: { params: Promise<{ site: string }> }) {
  const live = await loadSite((await params).site);
  if (!live) return new Response("Not found", { status: 404 });
  const { site, url } = live;
  const urls = [
    { loc: `${url}/`, mod: site.updated_at, pri: "1.0" },
    ...site.content.pages.map((p) => ({ loc: `${url}/${p.slug}`, mod: p.updatedAt ?? p.createdAt, pri: "0.8" })),
  ];
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.mod.slice(0, 10)}</lastmod><priority>${u.pri}</priority></url>`)
    .join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600" } });
}
