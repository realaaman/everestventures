import { NextResponse, type NextRequest } from "next/server";
import { cleanContent, isAccent, isTemplate } from "@/lib/shopify-app/page-content";
import { renderPreview } from "@/lib/shopify-app/page-render";
import { getPage } from "@/lib/shopify-app/pages";
import { requireShop } from "@/lib/shopify-app/session";

type Ctx = { params: Promise<{ id: string }> };

// Preview HTML for the editor. POST lets the editor preview unsaved changes.
async function preview(req: NextRequest, { params }: Ctx, draft?: { content?: unknown; accent?: unknown; template?: unknown; editable?: unknown }) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const page = await getPage(auth.shop, (await params).id);
  if (!page) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  const html = renderPreview({
    product: page.product,
    content: draft?.content !== undefined ? cleanContent(draft.content) : page.content,
    accent: isAccent(draft?.accent) ? draft.accent : page.accent,
    template: isTemplate(draft?.template) ? draft.template : page.template,
    editable: draft?.editable === true,
  });
  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function GET(req: NextRequest, ctx: Ctx) {
  return preview(req, ctx);
}

export async function POST(req: NextRequest, ctx: Ctx) {
  return preview(req, ctx, (await req.json().catch(() => ({}))) as { content?: unknown; accent?: unknown; template?: unknown; editable?: unknown });
}
