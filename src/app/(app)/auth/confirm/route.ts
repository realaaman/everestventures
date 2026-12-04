import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

// Links in our own sign-in emails land here. Works in any browser, even when
// the email is opened on a different device from the one that asked for it.
const TYPES = new Set(["email", "invite", "recovery", "email_change", "signup", "magiclink"]);

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") ?? "";
  const next = safeNext(searchParams.get("next"));
  if (token_hash && TYPES.has(type)) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type: type as EmailOtpType });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
