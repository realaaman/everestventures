import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

// Magic-link and Google sign-ins both land here with a one-time `code`.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  // Why it failed, kept short: Google or Supabase errors arrive as
  // ?error_description=…; a failed code exchange has its own message.
  let reason = searchParams.get("error_description") ?? searchParams.get("error") ?? "";
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    reason = error.message;
  }
  console.error("auth callback failed:", reason || "no code");
  const why = reason ? `&reason=${encodeURIComponent(reason.slice(0, 160))}` : "";
  return NextResponse.redirect(`${origin}/login?error=link${why}`);
}
