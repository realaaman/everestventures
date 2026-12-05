import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { requester, researchThrottled } from "@/lib/scan/access";
import { cleanDomain } from "@/lib/scan/research";
import { isSafeHost } from "@/lib/geo/safe-url";

// Shared checks for the free tools' APIs: a per-network hourly cap and a
// public-website guard before we fetch anything a visitor typed in.

export async function body(req: NextRequest) {
  return (await req.json().catch(() => ({}))) as Record<string, unknown>;
}

export const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");

export async function throttle(req: NextRequest, perHour: number) {
  const r = await requester(req);
  return researchThrottled(r, perHour) ? NextResponse.json({ error: "You’ve used this tool a lot in the last hour. Please try again a little later." }, { status: 429 }) : null;
}

/** A public domain we may fetch, or an error response. */
export async function publicDomain(raw: unknown): Promise<{ domain: string } | { error: NextResponse }> {
  const domain = cleanDomain(text(raw, 300));
  if (!domain || !domain.includes(".")) return { error: NextResponse.json({ error: "Please enter a website, like yourbusiness.com." }, { status: 400 }) };
  if (!(await isSafeHost(domain))) return { error: NextResponse.json({ error: "We couldn’t find a public website at that address. Check the spelling and try again." }, { status: 400 }) };
  return { domain };
}
