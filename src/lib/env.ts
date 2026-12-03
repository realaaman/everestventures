// Central place for env lookups, so missing keys fail loudly in one spot
// and pages can render a friendly "not configured yet" state in development.
export const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
// Supabase now calls the browser-safe key a "publishable" key (sb_publishable_…);
// older projects call it the "anon" key. Either works.
export const supabaseAnonKey =
  (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

// Guard against placeholder or mis-pasted values (smart quotes, "…", spaces),
// which would otherwise surface as a cryptic fetch error in the browser.
const looksValid = (v: string) => /^[\x21-\x7e]+$/.test(v) && !v.includes("…");
export const isSupabaseConfigured =
  looksValid(supabaseUrl) && /^https:\/\//.test(supabaseUrl) && /^(sb_publishable_|eyJ)[\w.-]+$/.test(supabaseAnonKey);

export function siteUrl() {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.NEXT_PUBLIC_SITE_URL || (prod ? `https://${prod}` : "http://localhost:3000")).replace(/\/$/, "");
}
