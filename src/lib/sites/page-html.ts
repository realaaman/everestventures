import type { TopicPage } from "./types";

// An answer page as plain HTML, for the owner's own website: copied by hand,
// or pushed to WordPress or Shopify.

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function faqSchema(p: TopicPage) {
  if (!p.faqs.length) return "";
  return `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: p.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }).replace(/</g, "\\u003c")}</script>`;
}

/** The article body without its title: blog platforms show the title themselves. */
export function bodyHtml(p: TopicPage, { schema = true } = {}) {
  const parts = [
    `<p><strong>${esc(p.answer)}</strong></p>`,
    ...p.sections.map((s) => `<h2>${esc(s.heading)}</h2>\n${s.body.split(/\n\s*\n/).map((x) => `<p>${esc(x.trim())}</p>`).join("\n")}`),
    p.faqs.length ? `<h2>Frequently asked questions</h2>\n${p.faqs.map((f) => `<h3>${esc(f.q)}</h3>\n<p>${esc(f.a)}</p>`).join("\n")}` : "",
    schema ? faqSchema(p) : "",
  ];
  return parts.filter(Boolean).join("\n");
}

/** Clean HTML for the owner's own website, with FAQPage markup AI and search engines read. */
export function toHtml(p: TopicPage) {
  const faq = faqSchema(p);
  return `<article>
<h1>${esc(p.title)}</h1>
${bodyHtml(p, { schema: false })}
</article>${faq ? `\n${faq}` : ""}`;
}

export function toText(p: TopicPage) {
  return [p.title, "", p.answer, "", ...p.sections.flatMap((s) => [s.heading, s.body, ""]), ...(p.faqs.length ? ["Frequently asked questions", ...p.faqs.flatMap((f) => [f.q, f.a, ""])] : [])].join("\n").trim();
}
