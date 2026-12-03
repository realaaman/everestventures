"use server";

import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

const STATUSES = ["todo", "in_progress", "done", "dismissed"] as const;
export type FixStatus = (typeof STATUSES)[number];

/** Move a fix along (to do → in progress → done). Row-level security limits it to the user's own org. */
export async function setFixStatus(fixId: string, status: FixStatus) {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(fixId) || !STATUSES.includes(status)) return { ok: false };
  const supabase = await supabaseServer();
  const { error, count } = await supabase
    .from("fixes")
    .update({ status, done_at: status === "done" ? new Date().toISOString() : null }, { count: "exact" })
    .eq("id", fixId);
  return { ok: !error && (count ?? 0) > 0 };
}
