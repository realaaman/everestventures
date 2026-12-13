import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { cleanContent, fieldMax, getField, isFieldPath, isTemplate, setField } from "@/lib/shopify-app/page-content";
import { getPage } from "@/lib/shopify-app/pages";
import { requireShop } from "@/lib/shopify-app/session";
import { assertUnderLimit, recordUse } from "@/lib/shopify-app/usage";
import { editPage, rewriteField } from "@/lib/shopify-app/writers";

export const maxDuration = 90;

type Ctx = { params: Promise<{ id: string }> };

/**
 * Edit a page's copy with AI, without saving: the editor shows the result and the merchant saves (or undoes).
 * mode "field": rewrite one clicked piece of text. mode "page": apply a change to the whole page.
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const page = await getPage(auth.shop, (await params).id);
  if (!page) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { mode?: unknown; path?: unknown; instruction?: unknown; content?: unknown; template?: unknown };
  const instruction = typeof body.instruction === "string" ? body.instruction.trim().slice(0, 500) : "";
  if (!instruction) return NextResponse.json({ error: "Say what to change." }, { status: 400 });
  const content = body.content !== undefined ? cleanContent(body.content) : page.content;
  const template = isTemplate(body.template) ? body.template : page.template;
  try {
    await assertUnderLimit(auth.shop, "edit");
    if (body.mode === "field") {
      if (!isFieldPath(body.path)) return NextResponse.json({ error: "Click a piece of text first." }, { status: 400 });
      const text = await rewriteField(page.product, content, body.path, getField(content, body.path), instruction, fieldMax(body.path));
      await recordUse(auth.shop, "edit");
      return NextResponse.json({ content: setField(content, body.path, text), text });
    }
    const next = await editPage(page.product, content, instruction, template);
    await recordUse(auth.shop, "edit");
    return NextResponse.json({ content: next });
  } catch (e) {
    console.error("shopify page ai edit failed", e);
    return NextResponse.json({ error: e instanceof IntegrationError ? e.message : "The AI edit didn’t work. Try again." }, { status: e instanceof IntegrationError ? 422 : 500 });
  }
}
