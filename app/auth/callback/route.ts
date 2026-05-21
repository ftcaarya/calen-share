import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Email-confirmation / OAuth callback. Exchanges the code for a session
// and redirects to the `next` param (or /dashboard).
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
