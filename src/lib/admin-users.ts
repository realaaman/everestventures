import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";

export type AdminUser = { id: string; email: string; createdAt: string; lastSignIn: string | null; orgId: string | null; credits: number; locations: { name: string; plan: string }[] };

/** Every account (newest first) with its org, credits and businesses. For the Visibloom team only. */
export async function listAccounts(max = 1000): Promise<AdminUser[]> {
  const db = supabaseAdmin();
  const users: { id: string; email?: string; created_at: string; last_sign_in_at?: string | null }[] = [];
  for (let page = 1; users.length < max; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 200) break;
  }
  const ids = users.map((u) => u.id);
  const { data: members } = await db.from("org_members").select("user_id, org_id, role").in("user_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const orgOf = new Map<string, string>();
  for (const m of members ?? []) if (m.role === "owner" || !orgOf.has(m.user_id)) orgOf.set(m.user_id as string, m.org_id as string);
  const orgIds = [...new Set(orgOf.values())];
  const [{ data: ledger }, { data: locs }] = await Promise.all([
    db.from("credit_ledger").select("org_id, delta").in("org_id", orgIds.length ? orgIds : ["00000000-0000-0000-0000-000000000000"]),
    db.from("locations").select("org_id, name, plan").in("org_id", orgIds.length ? orgIds : ["00000000-0000-0000-0000-000000000000"]),
  ]);
  const credits = new Map<string, number>();
  for (const l of ledger ?? []) credits.set(l.org_id as string, (credits.get(l.org_id as string) ?? 0) + (l.delta as number));
  return users
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((u) => {
      const org = orgOf.get(u.id) ?? null;
      return {
        id: u.id,
        email: u.email ?? "",
        createdAt: u.created_at,
        lastSignIn: u.last_sign_in_at ?? null,
        orgId: org,
        credits: org ? credits.get(org) ?? 0 : 0,
        locations: (locs ?? []).filter((l) => l.org_id === org).map((l) => ({ name: l.name as string, plan: l.plan as string })),
      };
    });
}

export async function orgForEmail(email: string) {
  const target = email.trim().toLowerCase();
  const u = (await listAccounts(5000)).find((x) => x.email.toLowerCase() === target);
  return u?.orgId ? { orgId: u.orgId, userId: u.id } : null;
}
