import { connection } from "next/server";
import { indexNowKey } from "@/lib/sites/automation";

// IndexNow proves we may submit this host's URLs by serving the key on the host.
export async function GET() {
  await connection();
  return new Response(indexNowKey(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
