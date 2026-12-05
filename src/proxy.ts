import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, siteUrl, supabaseAnonKey, supabaseUrl } from "@/lib/env";
import { hostEnv, siteKeyForHost } from "@/lib/sites/hosts";

// Keeps the Supabase session cookie fresh and bounces signed-out visitors
// away from app pages. This is an optimistic check only: every page and
// query still verifies the user on the server (and RLS enforces access).
export async function proxy(request: NextRequest) {
  // Businesses' websites: <slug>.<sites root> and their own connected domains.
  // The view counter answers on every host, businesses' sites included.
  if (request.nextUrl.pathname === "/api/t") return NextResponse.next();
  const key = siteKeyForHost(request.headers.get("host"), hostEnv());
  if (key === "root") return NextResponse.redirect(siteUrl());
  if (key) {
    const url = request.nextUrl.clone();
    url.pathname = `/s/${encodeURIComponent(key)}${request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname}`;
    const headers = new Headers(request.headers);
    headers.set("x-vb-site-host", "1");
    return NextResponse.rewrite(url, { request: { headers } });
  }
  if (!/^\/(dashboard|studio|login|auth|preview)(\/|$)/.test(request.nextUrl.pathname)) return NextResponse.next();

  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && request.nextUrl.pathname.startsWith("/dashboard")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Everything but static assets: any path on a business's domain is part of its site.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
