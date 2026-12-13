import { NextResponse, type NextRequest } from "next/server";
import { deletePage, getPage, updatePage } from "@/lib/shopify-app/pages";
import { requireShop } from "@/lib/shopify-app/session";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const page = await getPage(auth.shop, (await params).id);
  return page ? NextResponse.json({ page }) : NextResponse.json({ error: "Page not found." }, { status: 404 });
}

// Save edits, publish or unpublish.
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const { id } = await params;
  if (!(await getPage(auth.shop, id))) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { content?: unknown; accent?: unknown; status?: unknown; template?: unknown };
  const page = await updatePage(auth.shop, id, body);
  return page ? NextResponse.json({ page }) : NextResponse.json({ error: "Couldn’t save the page." }, { status: 500 });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  await deletePage(auth.shop, (await params).id);
  return NextResponse.json({ ok: true });
}
