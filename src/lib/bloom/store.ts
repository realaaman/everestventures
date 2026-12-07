import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { teamOpen } from "./hours";

// Bloom conversations: stored server-side. A visitor proves ownership with a
// random token that only their browser holds; the database keeps its hash.

export type Status = "bot" | "waiting" | "live" | "closed";
export type Role = "visitor" | "bloom" | "staff";
export type Msg = { id: number; role: Role; text: string; created_at: string };
export type Conv = { id: string; email: string | null; status: Status; updated_at: string; created_at: string };

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const UUID = /^[0-9a-f-]{36}$/i;

export async function createConversation(): Promise<{ id: string; token: string }> {
  const token = randomBytes(24).toString("hex");
  const { data, error } = await supabaseAdmin().from("bloom_conversations").insert({ token_hash: sha(token) }).select("id").single();
  if (error || !data) throw new Error(`bloom create failed: ${error?.message}`);
  return { id: data.id as string, token };
}

/** The conversation, only when the token matches it. */
export async function ownConversation(id: string, token: string) {
  if (!UUID.test(id) || !token) return null;
  const { data } = await supabaseAdmin().from("bloom_conversations").select("id, token_hash, email, status, created_at, updated_at").eq("id", id).maybeSingle();
  if (!data || data.token_hash !== sha(token)) return null;
  return data as Conv & { token_hash: string };
}

export async function setEmail(id: string, email: string) {
  await supabaseAdmin().from("bloom_conversations").update({ email, updated_at: new Date().toISOString() }).eq("id", id);
}

export async function setStatus(id: string, status: Status) {
  await supabaseAdmin().from("bloom_conversations").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
}

export async function addMessage(conversationId: string, role: Role, text: string): Promise<Msg> {
  const { data, error } = await supabaseAdmin().from("bloom_messages").insert({ conversation_id: conversationId, role, text }).select("id, role, text, created_at").single();
  if (error || !data) throw new Error(`bloom message failed: ${error?.message}`);
  await supabaseAdmin().from("bloom_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
  return data as Msg;
}

/** Messages after an id, oldest first. */
export async function messagesAfter(conversationId: string, afterId = 0): Promise<Msg[]> {
  const { data } = await supabaseAdmin()
    .from("bloom_messages")
    .select("id, role, text, created_at")
    .eq("conversation_id", conversationId)
    .gt("id", afterId)
    .order("id", { ascending: true })
    .limit(200);
  return (data ?? []) as Msg[];
}

/** The last 20 messages, oldest first. */
export async function recentMessages(conversationId: string): Promise<Msg[]> {
  const { data } = await supabaseAdmin()
    .from("bloom_messages")
    .select("id, role, text, created_at")
    .eq("conversation_id", conversationId)
    .order("id", { ascending: false })
    .limit(20);
  return ((data ?? []) as Msg[]).reverse();
}

/** Team availability: the switch in the console, or business hours when the switch is set to automatic. */
export async function teamAvailability(): Promise<{ online: boolean; manual: boolean | null }> {
  const { data } = await supabaseAdmin().from("bloom_settings").select("value").eq("key", "availability").maybeSingle();
  const manual = typeof data?.value?.online === "boolean" ? (data.value.online as boolean) : null;
  return { online: manual ?? teamOpen(), manual };
}

export async function setAvailability(online: boolean | null) {
  await supabaseAdmin().from("bloom_settings").upsert({ key: "availability", value: { online }, updated_at: new Date().toISOString() });
}

/** The visitor's email for a conversation, if they gave one. */
export async function visitorEmail(conversationId: string): Promise<string | null> {
  const { data } = await supabaseAdmin().from("bloom_conversations").select("email").eq("id", conversationId).maybeSingle();
  return (data?.email as string | null) ?? null;
}

/** Open conversations for the team console, most recent first. */
export async function openConversations(): Promise<Conv[]> {
  const { data } = await supabaseAdmin()
    .from("bloom_conversations")
    .select("id, email, status, created_at, updated_at")
    .neq("status", "closed")
    .order("updated_at", { ascending: false })
    .limit(100);
  return (data ?? []) as Conv[];
}
