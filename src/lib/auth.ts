import "server-only";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string | null };

/** Returns the verified signed-in user, or redirects to /login. */
export async function requireUser(next = "/dashboard"): Promise<CurrentUser> {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { id: claims.sub, email: (claims.email as string | undefined) ?? null };
}

/** Only allow same-site relative redirects after login. */
export function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}
