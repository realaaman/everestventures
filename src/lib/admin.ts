import "server-only";
import { supabaseServer } from "@/lib/supabase/server";

// The Visibloom team ("master dashboard"): emails listed in ADMIN_EMAILS.
export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "").split(/[,;\s]+/).map((s) => s.replace(/^["'<]+|[">']+$/g, "").trim().toLowerCase()).filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

/** The signed-in admin, or null. Uses the verified session, never anything the browser sends. */
export async function currentAdmin() {
  const { data } = await (await supabaseServer()).auth.getClaims();
  const c = data?.claims;
  if (!c?.sub) return null;
  const email = (c.email as string | undefined) ?? null;
  return isAdminEmail(email) ? { id: c.sub as string, email: email! } : null;
}
