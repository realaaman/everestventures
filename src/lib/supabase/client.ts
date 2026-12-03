"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

export function supabaseBrowser() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
