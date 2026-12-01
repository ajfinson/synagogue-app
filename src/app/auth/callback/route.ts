import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";

// Google sends the admin back here; we swap the one-time code for a session cookie.
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/he/admin";
  // Only allow same-site relative paths (no open redirects).
  const next = /^\/(he|en)\/admin(\/|$)/.test(nextParam) ? nextParam : "/he/admin";

  if (code) {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
    console.error("exchangeCodeForSession", error.message);
  }
  return NextResponse.redirect(new URL(`${next}?error=signin`, url.origin));
}
