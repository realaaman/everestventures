import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { json, siteAccess } from "@/lib/sites/access";

export const maxDuration = 60;
type Params = { params: Promise<{ id: string }> };

const BUCKET = "site-media";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };
const MAX = 8 * 1024 * 1024;

// A photo the client uploads for their site (logo, hero, gallery, blocks).
// Stored publicly: it's going on a public website.
export async function POST(req: NextRequest, { params }: Params) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a photo to upload." }, 400);
  const ext = TYPES[file.type];
  if (!ext) return json({ error: "Use a JPG, PNG, WebP or GIF photo." }, 400);
  if (file.size > MAX) return json({ error: "That photo is over 8 MB. Try a smaller one." }, 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  // Check it really is an image (the browser's type label can lie).
  const head = [...bytes.slice(0, 12)];
  const isImg =
    (head[0] === 0xff && head[1] === 0xd8) || // jpg
    (head[0] === 0x89 && head[1] === 0x50) || // png
    (head[0] === 0x47 && head[1] === 0x49) || // gif
    (head[8] === 0x57 && head[9] === 0x45) || // webp (RIFF....WEBP)
    (head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70); // avif (ftyp)
  if (!isImg) return json({ error: "That file doesn't look like a photo." }, 400);

  const path = `${acc.site.org_id}/${acc.site.id}/${crypto.randomUUID().slice(0, 12)}.${ext}`;
  const store = supabaseAdmin().storage;
  const put = () => store.from(BUCKET).upload(path, bytes, { contentType: file.type, cacheControl: "31536000", upsert: false });
  let { error } = await put();
  if (error && /not found/i.test(error.message)) {
    await store.createBucket(BUCKET, { public: true, fileSizeLimit: MAX, allowedMimeTypes: Object.keys(TYPES) });
    ({ error } = await put());
  }
  if (error) {
    console.error("media upload failed", error);
    return json({ error: "Couldn't upload that photo. Please try again." }, 500);
  }
  return json({ url: store.from(BUCKET).getPublicUrl(path).data.publicUrl });
}
